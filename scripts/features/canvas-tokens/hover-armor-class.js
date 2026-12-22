/**
 * Feature: Armor Class on Hover
 * Description: Hovering a token shows its Armor Class in a label next to the token, styled like Foundry's ruler
 *              labels and the hover label of Nik's DnD5e Cover (or Simple Cover 5e). When that label is on the same
 *              side, both labels sit next to each other, centered on the token together. Its cover icon moves into
 *              the AC label, after the number.
 *
 * @introduced v14.133.0
 * @updated v14.169.2 (4px from the token instead of 16px, Simple Cover's label beside it moves along)
 * @updated v14.172.1 (Nik's DnD5e Cover's hover label, which keeps Simple Cover's markup and setting key)
 * @updated v14.172.2 (cover icons of a replaced label no longer pile up in the AC label)
 * @updated v14.173.0 (AC with cover shown as "base+bonus", e.g. "17+2")
 * @updated v14.176.2 (also follows effects and items that change the AC while the token is hovered)
 */
import { debug, getSetting, isFeatureActive } from "../../context.js";

/*
 * The label is a `.waypoint-label` in `#hud #measurement`, the element Foundry uses for ruler labels and Simple Cover 5e
 * (2.x, `scripts/canvas/hover.mjs`) uses for its hover label (`.waypoint-label.hover-distance-label`). Both are
 * positioned the same way: `--position-x` / `--position-y` in canvas pixels (the HUD follows the canvas transform),
 * `--transformX: -50%` to center horizontally, `--transformY` for the side (above -100%, on -50%, below 0%) and
 * `--ui-scale` (Foundry: `transform: scale(var(--ui-scale)) translate(…)`). Above and below, the label sits TOKEN_GAP
 * (4px × UI scale) from the token's edge, just outside its border. Simple Cover's own label sits 16px away.
 *
 * Simple Cover's label appears only while one owned token is controlled and another is hovered, it is rendered
 * asynchronously, and it is replaced on every hover. A MutationObserver on `#measurement` re-runs the layout whenever a
 * label comes or goes. When Simple Cover's label is on the same side ("hoverLabelPosition" equal to ours), the AC label
 * takes its vertical position (so Simple Cover's Y offset applies to both), with both moved closer to the token by the
 * difference between the two gaps, and the pair is centered on Simple Cover's X position (which includes its X offset):
 * AC on the left, Simple Cover's label on the right, 8px apart. Simple Cover's original `--position-x` and
 * `--position-y` are kept in `data-nd5t-origin-x` and `data-nd5t-origin-y`.
 *
 * Cover icon: Simple Cover appends the cover status icon (`span.img`) to its label. Cover raises the AC, so the icon is
 * moved into the AC label, after the number ("AC 15 🛡"), whatever side Simple Cover's label is on. A label left with
 * only the icon (Simple Cover's "Cover icons only" mode) is hidden (`.hidden`, flagged `data-nd5t-hidden`). When the AC
 * label goes (hover out, refresh), the icon goes back and the label is shown again, so Simple Cover's own cleanup and a
 * refreshed AC label find everything where they left it.
 *
 * Nik's DnD5e Cover (a rewrite of Simple Cover 5e) builds the same label with the same classes, the same 16px gap and
 * the same "hoverLabelPosition" setting, so everything below applies to it; it is preferred when both are active.
 * "Simple Cover" below means whichever of the two is active.
 *
 * Cover bonus: AC raised by cover is shown as "base+bonus" ("17+2"). Nik's DnD5e Cover marks its label with the cover
 * level it worked out against the selected token (`data-ndc-cover`); that level wins over a cover condition on the
 * actor, since it is the cover the icon shows. Otherwise the condition's bonus (dnd5e's `ac.cover`) is split off.
 * Total Cover adds nothing (the target can't be attacked directly), and an AC override is shown as is.
 *
 * Timing: Simple Cover appends and positions its label in one synchronous run after its template promise resolves.
 * The observer's callback is a microtask after that run, so the layout happens before the next paint: the icon never
 * shows in Simple Cover's label first.
 *
 * Who sees it (`hoverArmorClassVisibility`): the GM always; players their own tokens, and other tokens depending on
 * the setting ("system" follows D&D 5e's Attack Roll Visibility: players see other creatures' AC only when it is set
 * to show everything, the same rule dnd5e uses for showing AC on attack rolls).
 */

/** Modules with the hover label, preferred first. */
const SC_IDS = ["niks-dnd5e-cover", "simplecover5e"];
const SC_LABEL = ".waypoint-label.hover-distance-label";
/** Space between the AC label and Simple Cover's label. */
const GAP = 8;
/** Space between the token's edge and the label, above and below. */
const TOKEN_GAP = 4;
/** The same space in Simple Cover's own layout. */
const SC_TOKEN_GAP = 16;

/**
 * @type {{token: Token|null, label: HTMLElement|null, ac: object|null, coverHost: HTMLElement|null,
 *   coverIcons: HTMLElement[]}}
 */
const _state = { token: null, label: null, ac: null, coverHost: null, coverIcons: [] };

let _observer = null;
let _layoutQueued = false;

/**
 * Register the hooks. Called once during the "ready" phase from main.js.
 */
export function initHoverArmorClass() {
    Hooks.on("hoverToken", _onHoverToken);
    Hooks.on("preDeleteToken", doc => {
        if (doc.object === _state.token) _remove();
    });
    Hooks.on("canvasTearDown", () => {
        _remove();
        _observer?.disconnect();
        _observer = null;
    });
    // AC changed while the token is hovered (e.g. Shield, a shield put away). Several documents often change at once,
    // and the actor is prepared again after the hook
    const refresh = foundry.utils.debounce(() => {
        const { token, ac } = _state;
        if (token && !foundry.utils.equals(ac, _getArmorClass(token))) _show(token);
    }, 50);
    const isHovered = actor => Boolean(actor) && (_state.token?.actor === actor);
    Hooks.on("updateActor", actor => {
        if (isHovered(actor)) refresh();
    });
    for (const action of ["create", "update", "delete"]) {
        Hooks.on(`${action}ActiveEffect`, effect => {
            const { parent } = effect;
            if (isHovered((parent instanceof Item) ? parent.actor : parent)) refresh();
        });
        Hooks.on(`${action}Item`, item => {
            if (isHovered(item.actor)) refresh();
        });
    }
    debug("Armor Class on Hover | Initialized");
}

/**
 * Whether the current user may see a token's AC.
 * @param {Token} token
 * @returns {boolean}
 */
function _canSee(token) {
    if (game.user.isGM) return true;
    const actor = token.actor;
    if (!actor) return false;
    const mode = getSetting("hoverArmorClassVisibility");
    if (mode === "gm") return false;
    if (actor.isOwner) return true;
    if (mode === "all") return true;
    if (mode === "system") return game.settings.get("dnd5e", "attackRollVisibility") === "all";
    return false;
}

/**
 * The AC to show, or null: the AC without cover and the cover bonus from a cover condition on the actor.
 * @param {Token} token
 * @returns {{base: number, cover: number, fixed: boolean}|null}
 */
function _getArmorClass(token) {
    const ac = token.actor?.system?.attributes?.ac;
    const value = ac?.value;
    if (!Number.isFinite(value)) return null;
    // An override ignores cover (dnd5e)
    if (Number.isFinite(ac.override)) return { base: value, cover: 0, fixed: true };
    const cover = Number.isFinite(ac.cover) ? Math.max(ac.cover, 0) : 0;
    return { base: Math.max(value - cover, 0), cover, fixed: false };
}

/** Cover levels of Nik's DnD5e Cover and the dnd5e conditions that give their AC bonus. */
const COVER_STATUSES = { none: null, half: "coverHalf", threeQuarters: "coverThreeQuarters", total: null };

/**
 * Write the AC into the label: "17", or "17+2" with cover. The cover level of the cover module's label wins.
 * @param {HTMLElement} label
 * @param {HTMLElement|null} sc  The cover module's label.
 */
function _updateValue(label, sc) {
    const value = label.querySelector(".total-measurement");
    const ac = _state.ac;
    if (!value || !ac) return;
    let bonus = ac.cover;
    const level = sc?.dataset.ndcCover;
    if (!ac.fixed && Object.hasOwn(COVER_STATUSES, level)) {
        const id = COVER_STATUSES[level];
        bonus = id ? (Number(CONFIG.DND5E.statusEffects[id]?.coverBonus) || 0) : 0;
    }
    const lang = game.i18n.lang;
    const text = bonus ? `${ac.base.toLocaleString(lang)}+${bonus.toLocaleString(lang)}` : ac.base.toLocaleString(lang);
    if (value.textContent !== text) value.textContent = text;
}

/**
 * Hook hoverToken.
 * @param {Token} token
 * @param {boolean} hovered
 */
function _onHoverToken(token, hovered) {
    if (!hovered) {
        if (token === _state.token) _remove();
        return;
    }
    _show(token);
}

/**
 * Show (or refresh) the label for a token.
 * @param {Token} token
 */
function _show(token) {
    _remove();
    if (!isFeatureActive("enableHoverArmorClass", "clientEnableHoverArmorClass")) return;
    if (!token?.hover || !token.visible || !_canSee(token)) return;
    const ac = _getArmorClass(token);
    if (ac === null) return;
    const hud = document.querySelector("#hud #measurement");
    if (!hud) return;

    const label = document.createElement("div");
    label.classList.add("waypoint-label", "nd5t-hover-ac-label");
    // A text tag rather than a shield icon: Simple Cover's half-cover status icon is a half shield
    const icon = document.createElement("span");
    icon.className = "nd5t-ac-tag";
    icon.textContent = game.i18n.localize("DND5E.AC");
    const value = document.createElement("span");
    value.classList.add("total-measurement");
    label.append(icon, value);
    hud.append(label);

    _state.token = token;
    _state.label = label;
    _state.ac = ac;
    _observe(hud);
    _layout();
}

/**
 * Remove the label and put Simple Cover's label back where it placed it.
 */
function _remove() {
    _returnCoverIcons();
    _state.label?.remove();
    _state.label = null;
    _state.token = null;
    _state.ac = null;
    _restoreSimpleCover();
}

/**
 * Watch `#measurement` for Simple Cover's label coming and going.
 * @param {HTMLElement} hud
 */
function _observe(hud) {
    if (_observer) return;
    _observer = new MutationObserver(mutations => {
        // Ignore our own label being added or removed
        const relevant = mutations.some(m => [...m.addedNodes, ...m.removedNodes]
            .some(n => (n instanceof HTMLElement) && n.matches(SC_LABEL)));
        if (relevant) _queueLayout();
    });
    _observer.observe(hud, { childList: true });
}

/**
 * Lay out once per batch of mutations, before the next paint.
 */
function _queueLayout() {
    if (_layoutQueued) return;
    _layoutQueued = true;
    queueMicrotask(() => {
        _layoutQueued = false;
        _layout();
    });
}

/**
 * The label's side setting.
 * @returns {"above"|"on"|"below"}
 */
function _getPosition() {
    const value = getSetting("hoverArmorClassPosition");
    return ["above", "on", "below"].includes(value) ? value : "above";
}

/**
 * The active module with the hover label.
 * @returns {string|null}
 */
function _getCoverModuleId() {
    return SC_IDS.find(id => game.modules.get(id)?.active) ?? null;
}

/**
 * Simple Cover's hover label, on any side.
 * @returns {HTMLElement|null}
 */
function _findSimpleCoverLabel() {
    if (!_getCoverModuleId()) return null;
    return document.querySelector(`#hud #measurement ${SC_LABEL}`);
}

/**
 * Simple Cover's label on the same side as ours, if it is showing.
 * @returns {HTMLElement|null}
 */
function _getSimpleCoverLabel() {
    const label = _findSimpleCoverLabel();
    if (!label || label.classList.contains("hidden") || !label.style.getPropertyValue("--position-x")) return null;
    let side;
    try {
        side = game.settings.get(_getCoverModuleId(), "hoverLabelPosition");
    } catch {
        return null;
    }
    return (side === _getPosition()) ? label : null;
}

/**
 * Move Simple Cover's cover icon into the AC label, and hide Simple Cover's label if nothing else is left in it.
 * @param {HTMLElement} label  The AC label.
 */
function _adoptCoverIcons(label) {
    const sc = _findSimpleCoverLabel();
    // The cover module replaced its label (another hover, or a refresh): the icons taken from the old label belong
    // to a label that is gone, so they go too (otherwise every refresh added one more icon to the AC label)
    if (_state.coverHost && (_state.coverHost !== sc)) {
        for (const icon of _state.coverIcons) icon.remove();
        _state.coverHost = null;
        _state.coverIcons = [];
    }
    const icons = sc ? [...sc.querySelectorAll(":scope > .img")] : [];
    if (!icons.length) return;
    for (const icon of icons) {
        icon.classList.add("nd5t-cover-icon");
        label.append(icon);
    }
    _state.coverHost = sc;
    _state.coverIcons.push(...icons);
    if (!sc.querySelector(".total-measurement")) {
        sc.classList.add("hidden");
        sc.dataset.nd5tHidden = "true";
    }
}

/**
 * Give the cover icons back to Simple Cover's label and show it again.
 */
function _returnCoverIcons() {
    const sc = _state.coverHost;
    if (sc?.isConnected) {
        for (const icon of _state.coverIcons) {
            icon.classList.remove("nd5t-cover-icon");
            sc.append(icon);
        }
        if (sc.dataset.nd5tHidden) {
            sc.classList.remove("hidden");
            delete sc.dataset.nd5tHidden;
        }
    }
    _state.coverHost = null;
    _state.coverIcons = [];
}

/**
 * Put Simple Cover's label back on its own position.
 */
function _restoreSimpleCover() {
    const label = document.querySelector(`#hud #measurement ${SC_LABEL}[data-nd5t-origin-x]`);
    if (!label) return;
    label.style.setProperty("--position-x", label.dataset.nd5tOriginX);
    label.style.setProperty("--position-y", label.dataset.nd5tOriginY);
    delete label.dataset.nd5tOriginX;
    delete label.dataset.nd5tOriginY;
}

/**
 * Position the AC label, side by side with Simple Cover's label when both are on the same side.
 */
function _layout() {
    const { token, label } = _state;
    if (!token || !label?.isConnected) return;
    _adoptCoverIcons(label);
    // Before measuring: the text decides the label's width
    _updateValue(label, _findSimpleCoverLabel());
    const uiScale = canvas.dimensions?.uiScale ?? 1;
    const center = token.center ?? { x: token.x, y: token.y };
    const position = _getPosition();

    let x = center.x;
    let y;
    let transformY;
    let towardToken = 0;
    switch (position) {
        case "on":
            y = center.y;
            transformY = "-50%";
            break;
        case "below":
            y = center.y + (token.h * 0.5) + (TOKEN_GAP * uiScale);
            transformY = "0%";
            towardToken = -1;
            break;
        default:
            y = center.y - (token.h * 0.5) - (TOKEN_GAP * uiScale);
            transformY = "-100%";
            towardToken = 1;
    }

    const sc = _getSimpleCoverLabel();
    if (sc) {
        sc.dataset.nd5tOriginX ??= sc.style.getPropertyValue("--position-x");
        sc.dataset.nd5tOriginY ??= sc.style.getPropertyValue("--position-y");
        const groupX = parseFloat(sc.dataset.nd5tOriginX);
        const scY = parseFloat(sc.dataset.nd5tOriginY);
        if (Number.isFinite(groupX)) x = groupX;
        if (Number.isFinite(scY)) {
            y = scY + (towardToken * (SC_TOKEN_GAP - TOKEN_GAP) * uiScale);
            sc.style.setProperty("--position-y", `${y}px`);
        }
        // Foundry scales the label with the UI scale, so its drawn width is the layout width × UI scale
        const acWidth = label.offsetWidth * uiScale;
        const scWidth = sc.offsetWidth * uiScale;
        const total = acWidth + scWidth + (GAP * uiScale);
        const left = x - (total / 2);
        sc.style.setProperty("--position-x", `${left + total - (scWidth / 2)}px`);
        x = left + (acWidth / 2);
    } else _restoreSimpleCover();

    label.style.setProperty("--transformX", "-50%");
    label.style.setProperty("--transformY", transformY);
    label.style.setProperty("--position-x", `${x}px`);
    label.style.setProperty("--position-y", `${y}px`);
    label.style.setProperty("--ui-scale", uiScale);
    label.dataset.position = position;
    label.classList.toggle("nd5t-grouped", Boolean(sc));
}

