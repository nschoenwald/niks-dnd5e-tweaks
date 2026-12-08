/**
 * Feature: Self Effect Application
 * Description: Abilities that only affect their user (Rage, Shield, Mirror Image) work through the usage card's own
 *              effect tray: it applies their effects to the user, shows which are applied (with Undo), and is shown
 *              to the player even when D&D 5e's "Allow Player Effect Application" is off. Effects on the Auto-Apply
 *              list are applied as soon as the ability is used.
 *
 * @introduced v14.13.0
 * @updated v14.49.1 (Auto-Apply Effects list applies matching effects directly and collapses the usage card's effect tray)
 * @updated v14.57.0 (Active GM check uses the V14 API)
 * @updated v14.60.2 (Re-enabled effects keep the conditions of their changes and of the effect)
 * @updated v14.92.1 (The usage card's effect tray is collapsed whenever the self-effect message is posted)
 * @updated v14.107.0 (Automatically Apply Effects sub-setting turns direct application on or off)
 * @updated v14.114.1 (removing duplicates and undoing tolerate effects removed meanwhile)
 * @updated v14.118.1 (socket requests are checked against the sender)
 * @updated v14.120.0 (socket messages registered with the socket router)
 * @updated v14.121.1 (Undo of one of several effects stays undone after a re-render; flag sync reads V14 deletions)
 * @updated v14.147.0 (Dropped pre-6.0 flag reads and 5.x / 6.0 fallbacks)
 * @updated v14.151.0 (effect tray collapsed through the shared tray helper)
 * @updated v14.154.0 (redesign: works through D&D 5e's effect tray instead of a whispered card; effects created by
 *                    dnd5e's own code; self cards recognized by the activity's Self target; player opt-out only
 *                    turns off automatic application; old whispered cards are inactive)
 * @updated v14.155.0 (isAlwaysTreatedAsSelf, so No-Target Warning skips Always Treat as Self items)
 */
import { MODULE_ID, getSetting, debug, isFeatureActive } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { midiAppliesItemEffects } from "../../utils/module-compat.js";
import { deleteEffect } from "../../utils/effect-deletion.js";
import { EFFECT_TRAY, collapseTrayOnce } from "../../utils/tray-state.js";
import { parseListValue } from "../../utils/list-value.js";

/*
 * Self cards
 * ----------
 * A usage card is a "self card" when it lists effects, its activity places no template, and
 *  - the activity's target is Self (`target.affects.type`; spells' activities inherit the item's target), or
 *  - the target is empty, the range is Self and the activity is a utility or heal activity, and one of the card's
 *    effects is on the Auto-Apply list (NPC copies of spells, potions, Dispel Evil and Good). Range Self alone means
 *    nothing: it is dnd5e's default, so hundreds of monster attacks that put Prone on their target have it; or
 *  - the item is on the Always Treat as Self list (Mage Armor, which can also target others).
 * The first two are "self" cards, whose tray always applies to the user. Always-list cards keep dnd5e's targeting:
 * they only get the automatic application and the row states.
 *
 * What happens on a self card
 * ---------------------------
 *  - `UsageMessageData#_prepareContext`: dnd5e only lists the effects for a player when "Allow Player Effect
 *    Application" is on. On self cards the card's author and the owners of its actor get them anyway. dnd5e still
 *    refuses to apply to actors the player doesn't own.
 *  - `dnd5e.postUseActivity` (on the using client): effects on the Auto-Apply list that aren't running yet are applied
 *    with dnd5e's own `EffectApplicationElement#_prepareEffectData` (detached `<effect-application>`, as Apply Attack
 *    Effects with Damage does): origin, concentration link, scaling, and an existing copy from the same source turned
 *    back on instead of duplicated.
 *  - `EffectApplicationElement#buildEffectsList`: each row shows whether its effect came from this card ("Applied",
 *    with Undo for owners) or runs from an earlier use ("Active"). Read from the actor's effects on every refresh
 *    (`system.origin.message` and `_stats` source), so nothing is stored on the card. Effect create / update / delete
 *    refreshes the rendered trays of that actor.
 *  - `EffectApplicationElement#_onApplyEffects` (self cards only): applies to the card's actor, whatever is targeted
 *    or selected. Effects Only on Failed Saves wraps the same method; self cards have no save results, so it hands
 *    them on unchanged.
 *  - `EffectApplicationElement#_prepareEffectData` (self cards only): an effect named only "Use", "Cast", "Utility"
 *    or "Effect" gets the item's name.
 *  - The tray collapses once per client when every effect is applied or active; otherwise the first effect still to
 *    apply is checked.
 *
 * Steps aside entirely while midi-qol applies item effects itself.
 */

const USAGE_CONTEXT = "dnd5e.dataModels.chatMessage.UsageMessageData.prototype._prepareContext";
const TRAY = "dnd5e.applications.components.EffectApplicationElement.prototype";
const GENERIC_NAMES = new Set(["use", "cast", "utility", "effect"]);
const LEGACY_FLAG = "selfEffectPrompt";

/**
 * Register hooks and patches. Called once during the "setup" phase from main.js.
 */
export function initSelfEffectApplication() {
    Hooks.on("dnd5e.postUseActivity", _onPostUseActivity);
    Hooks.on("renderChatMessageHTML", _disableLegacyCard);
    for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
        Hooks.on(hook, effect => {
            if (effect?.parent instanceof Actor) _queueRefresh(effect.parent);
        });
    }

    patchMethod(USAGE_CONTEXT, _prepareUsageContext, "WRAPPER");

    let patchedTray = false;
    const patchTray = () => {
        if (patchedTray) return;
        patchedTray = true;
        patchMethod(`${TRAY}.buildEffectsList`, _buildEffectsList, "WRAPPER");
        patchMethod(`${TRAY}._onApplyEffects`, _onApplyEffects, "MIXED");
        patchMethod(`${TRAY}._prepareEffectData`, _prepareEffectData, "WRAPPER");
    };
    if (foundry.utils.getProperty(globalThis, `${TRAY}.buildEffectsList`)) patchTray();
    else customElements.whenDefined("effect-application").then(patchTray);

    debug("Self Effect Application | Initialized");
}

// ── Recognizing self cards ───────────────────────────────────────────

/**
 * Whether the feature runs on this client (the world setting; midi-qol not applying item effects).
 * @returns {boolean}
 */
function _isActive() {
    return Boolean(getSetting("enableSelfEffectApplication")) && !midiAppliesItemEffects();
}

/**
 * Lowercase letters and digits only, so punctuation and spacing don't matter ("Giant Stature (Perfected Large)"
 * matches "Giant Stature (Perfected, Large)").
 * @param {string} str
 * @returns {string}
 */
function _cleanName(str) {
    return String(str ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Clean names of a list setting.
 * @param {string} key
 * @returns {Set<string>}
 */
function _listSetting(key) {
    return new Set(parseListValue(getSetting(key)).map(_cleanName).filter(Boolean));
}

/**
 * Whether an item is treated as affecting only its user (Always Treat as Self list) while the feature is on.
 * Used by No-Target Warning, which doesn't warn about these.
 * @param {Item5e} item
 * @returns {boolean}
 */
export function isAlwaysTreatedAsSelf(item) {
    return _isActive() && _isAlwaysSelf(item);
}

/**
 * Whether an item is on the Always Treat as Self list, by name or identifier.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isAlwaysSelf(item) {
    if (!item) return false;
    const list = _listSetting("selfEffectAlwaysPromptFeatures");
    if (!list.size) return false;
    return [item.name, item.system?.identifier].some(value => {
        const clean = _cleanName(value);
        return Boolean(clean) && list.has(clean);
    });
}

/**
 * Names of a usage card's effects, without waiting (render code is synchronous). Compendium effects that aren't
 * loaded resolve to their index entry, which has the name.
 * @param {ChatMessage5e} message
 * @returns {string[]}
 */
function _cardEffectNames(message) {
    const item = message.getAssociatedItem?.();
    const names = [];
    for (const uuid of message.system?.effects ?? []) {
        let effect = null;
        try {
            effect = fromUuidSync(uuid, { relative: item, strict: false });
        } catch {
            effect = null;
        }
        if (!effect) {
            const { id, type } = foundry.utils.parseUuid(uuid, { relative: item }) ?? {};
            if (type === "ActiveEffect") effect = item?.effects?.get(id) ?? null;
        }
        if (effect?.name) names.push(effect.name);
    }
    return names;
}

/**
 * The self card details of a usage card, or null.
 * @param {ChatMessage5e} message
 * @returns {{kind: "self"|"always", activity: Activity, actor: Actor5e}|null}
 */
export function getSelfCard(message) {
    if (!message || !_isActive()) return null;
    const UsageMessageData = dnd5e.dataModels?.chatMessage?.UsageMessageData;
    if (UsageMessageData && !(message.system instanceof UsageMessageData)) return null;
    if (!message.system?.effects?.length) return null;

    let activity = null;
    try {
        activity = message.getAssociatedActivity?.() ?? null;
    } catch {
        return null;
    }
    if (!activity) return null;
    const actor = message.getAssociatedActor?.() ?? activity.actor;
    if (!(actor instanceof Actor)) return null;

    const target = activity.target ?? {};
    const template = target.template?.type;
    if (template && (template !== "self")) return null;

    const affects = target.affects?.type || "";
    if (affects === "self") return { kind: "self", activity, actor };
    if (!affects && (activity.range?.units === "self") && ["utility", "heal"].includes(activity.type)) {
        const listed = _listSetting("selfEffectAutoApplyEffects");
        if (_cardEffectNames(message).some(name => listed.has(_cleanName(name)))) return { kind: "self", activity, actor };
    }
    if (_isAlwaysSelf(activity.item)) return { kind: "always", activity, actor };
    return null;
}

/**
 * Whether a usage card is handled by this feature. Used by Auto-Collapse Damage Trays to leave its effect tray alone.
 * @param {ChatMessage5e} message
 * @returns {boolean}
 */
export function isSelfEffectCard(message) {
    return Boolean(getSelfCard(message));
}

// ── Effect state on the actor ────────────────────────────────────────

/**
 * The actor's enabled effects that came from a source effect (dnd5e records it in `_stats`).
 * @param {Actor5e} actor
 * @param {string} sourceUuid
 * @returns {ActiveEffect5e[]}
 */
function _copiesOf(actor, sourceUuid) {
    if (!sourceUuid) return [];
    return actor.effects.filter(e => !e.disabled
        && ((e._stats?.duplicateSource === sourceUuid) || (e._stats?.compendiumSource === sourceUuid)));
}

/**
 * The state of a source effect on the card's actor.
 * @param {Actor5e} actor
 * @param {string} sourceUuid
 * @param {ChatMessage5e} message
 * @returns {{state: "applied"|"active"|null, effect: ActiveEffect5e|null}}
 */
function _effectState(actor, sourceUuid, message) {
    const copies = _copiesOf(actor, sourceUuid);
    const applied = copies.find(e => e.system?.origin?.message === message.uuid);
    if (applied) return { state: "applied", effect: applied };
    return copies.length ? { state: "active", effect: copies[0] } : { state: null, effect: null };
}

// ── Applying ─────────────────────────────────────────────────────────

/**
 * Apply effects to an actor the way the tray's Apply button does, through dnd5e's `_prepareEffectData`.
 * @param {EffectApplicationElement} tray  A tray (rendered or detached) whose `chatMessage` is the usage card.
 * @param {Actor5e} actor
 * @param {ActiveEffect5e[]} effects
 * @returns {Promise<number>}  How many effects were created or turned back on.
 */
async function _applyToActor(tray, actor, effects) {
    const data = [];
    const updates = [];
    for (const effect of effects) {
        try {
            const operation = await tray._prepareEffectData(effect, actor);
            (operation.action === "create" ? data : updates).push(operation.data);
        } catch (err) {
            Hooks.onError("EffectApplicationElement._prepareEffectData", err, { notify: "warn", log: "warn" });
        }
    }
    const operations = [];
    if (data.length) operations.push({ data, action: "create", documentName: "ActiveEffect", parent: actor });
    if (updates.length) operations.push({ updates, action: "update", documentName: "ActiveEffect", parent: actor });
    if (operations.length) await foundry.documents.modifyBatch(operations);
    return data.length + updates.length;
}

/**
 * Hook dnd5e.postUseActivity: apply the card's effects that are on the Auto-Apply list.
 * @param {Activity} activity
 * @param {object} usageConfig
 * @param {object} results  `results.message` is the usage card.
 */
async function _onPostUseActivity(activity, usageConfig, results) {
    try {
        if (!isFeatureActive("enableSelfEffectApplication", "clientEnableSelfEffectApplication")) return;
        if (!getSetting("selfEffectAutoApply")) return;
        const message = results?.message;
        const card = getSelfCard(message);
        if (!card || !card.actor.isOwner) return;

        const listed = _listSetting("selfEffectAutoApplyEffects");
        if (!listed.size) return;
        const effects = (await message.system.getEffects())
            .filter(e => listed.has(_cleanName(e.name)) && !_copiesOf(card.actor, e.uuid).length);
        if (!effects.length) return;

        const tray = document.createElement("effect-application");
        if (typeof tray._prepareEffectData !== "function") return;
        tray.chatMessage = message;
        const count = await _applyToActor(tray, card.actor, effects);
        debug(`Self Effect Application | Applied ${count} effect(s) of "${activity.item?.name}" to ${card.actor.name}: ${effects.map(e => e.name).join(", ")}`);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Self Effect Application: could not apply the effects automatically", err);
    }
}

// ── Patches ──────────────────────────────────────────────────────────

/**
 * Wrapper for UsageMessageData#_prepareContext: list the effects of a self card for its author and its actor's
 * owners, also when dnd5e's "Allow Player Effect Application" is off.
 * @this {UsageMessageData}
 * @param {Function} wrapped
 * @returns {Promise<object>}
 */
async function _prepareUsageContext(wrapped, ...args) {
    const context = await wrapped(...args);
    try {
        if (!context || ("content" in context) || context.effects?.length) return context;
        const message = this.parent;
        const card = getSelfCard(message);
        if (!card) return context;
        if ((message.author?.id !== game.user.id) && !card.actor.isOwner) return context;
        context.effects = await this.getEffects();
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Self Effect Application: could not list the effects", err);
    }
    return context;
}

/**
 * Wrapper for EffectApplicationElement#buildEffectsList: show each effect's state on self cards.
 * @this {EffectApplicationElement}
 * @param {Function} wrapped
 */
function _buildEffectsList(wrapped, ...args) {
    const result = wrapped(...args);
    try {
        _decorateTray(this, { initial: true });
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Self Effect Application: could not show the effect states", err);
    }
    return result;
}

/**
 * Wrapper for EffectApplicationElement#_onApplyEffects: on self cards, apply to the card's actor.
 * @this {EffectApplicationElement}
 * @param {Function} wrapped
 * @returns {Promise<void>}
 */
async function _onApplyEffects(wrapped, ...args) {
    const card = getSelfCard(this.chatMessage);
    if ((card?.kind !== "self") || !card.actor.isOwner) return wrapped(...args);

    const effects = this.effects.filter(e => this.effectChecked(e.uuid));
    await _applyToActor(this, card.actor, effects);
    if (game.settings.get("dnd5e", "autoCollapseChatTrays") !== "manual") {
        this.querySelector(".collapsible")?.dispatchEvent(new PointerEvent("click", { bubbles: true, cancelable: true }));
    }
}

/**
 * Wrapper for EffectApplicationElement#_prepareEffectData: on self cards, an effect named only "Use", "Cast",
 * "Utility" or "Effect" gets the item's name.
 * @this {EffectApplicationElement}
 * @param {Function} wrapped
 * @returns {Promise<{action: string, data: object}>}
 */
async function _prepareEffectData(wrapped, ...args) {
    const operation = await wrapped(...args);
    try {
        if ((operation?.action === "create") && GENERIC_NAMES.has(_cleanName(operation.data?.name))) {
            const card = getSelfCard(this.chatMessage);
            const itemName = card?.activity.item?.name;
            if (itemName) operation.data.name = itemName;
        }
    } catch (err) {
        debug(`Self Effect Application | Could not rename a generic effect: ${err?.message ?? err}`);
    }
    return operation;
}

// ── Tray rows ────────────────────────────────────────────────────────

/**
 * Show each effect's state in a rendered tray of a self card. Safe to call again: earlier marks are replaced.
 * @param {EffectApplicationElement} tray
 * @param {object} [options]
 * @param {boolean} [options.initial=false]  First build of the list: may check the first effect still to apply.
 */
function _decorateTray(tray, { initial = false } = {}) {
    const message = tray.chatMessage;
    const card = getSelfCard(message);
    if (!card) return;
    const { actor } = card;
    tray.classList.add("nd5t-self-tray");
    tray.dataset.nd5tActor = actor.uuid;

    const rows = [...tray.querySelectorAll("li.effect[data-uuid]")];
    if (!rows.length) return;
    let pending = null;
    for (const row of rows) {
        row.querySelector(".nd5t-self-state")?.remove();
        row.querySelector(".nd5t-self-undo")?.remove();
        const { state, effect } = _effectState(actor, row.dataset.uuid, message);
        row.classList.toggle("nd5t-self-applied", state === "applied");
        row.classList.toggle("nd5t-self-active", state === "active");
        if (!state) {
            pending ??= row;
            continue;
        }

        const name = row.querySelector(".title")?.textContent ?? "";
        const badge = document.createElement("span");
        badge.className = "nd5t-self-state";
        badge.dataset.tooltip = game.i18n.format(
            state === "applied" ? "ND5T.SelfEffectApplication.AppliedHint" : "ND5T.SelfEffectApplication.ActiveHint",
            { effectName: name, actorName: actor.name }
        );
        const icon = document.createElement("i");
        icon.className = state === "applied" ? "fa-solid fa-check" : "fa-solid fa-circle-dot";
        icon.inert = true;
        badge.append(icon, game.i18n.localize(
            state === "applied" ? "ND5T.SelfEffectApplication.Applied" : "ND5T.SelfEffectApplication.Active"
        ));
        row.querySelector("button.unbutton .title")?.after(badge);

        if ((state === "applied") && actor.isOwner) {
            const undo = document.createElement("button");
            undo.type = "button";
            undo.className = "nd5t-self-undo unbutton";
            undo.dataset.tooltip = game.i18n.format("ND5T.SelfEffectApplication.UndoHint", { effectName: name });
            undo.setAttribute("aria-label", undo.dataset.tooltip);
            undo.innerHTML = '<i class="fa-solid fa-rotate-left" inert></i>';
            undo.addEventListener("click", event => _onUndo(event, actor, effect));
            row.append(undo);
        }
    }

    if (!pending) {
        collapseTrayOnce(message, tray, EFFECT_TRAY);
    } else if (initial && !tray._nd5tChecked) {
        tray._nd5tChecked = true;
        // dnd5e checks the first effect. When that one is applied or active, check the first one still to apply.
        if (pending !== rows[0]) pending.querySelector("button.unbutton")?.click();
    }
}

/**
 * Undo: delete the effect this card applied.
 * @param {PointerEvent} event
 * @param {Actor5e} actor
 * @param {ActiveEffect5e} effect
 */
async function _onUndo(event, actor, effect) {
    event.preventDefault();
    event.stopPropagation();
    const button = event.currentTarget;
    button.disabled = true;
    try {
        await deleteEffect(effect);
        debug(`Self Effect Application | Undid "${effect.name}" on ${actor.name}`);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Self Effect Application: could not undo the effect", err);
        ui.notifications.error("ND5T.SelfEffectApplication.UndoError", { localize: true });
        button.disabled = false;
    }
}

/** Actors whose trays need refreshing. */
const _refreshQueue = new Set();
let _refreshTimer = null;

/**
 * Refresh the rendered self trays of an actor soon (several effect changes in a row refresh once).
 * @param {Actor5e} actor
 */
function _queueRefresh(actor) {
    if (!_isActive()) return;
    _refreshQueue.add(actor.uuid);
    if (_refreshTimer) return;
    _refreshTimer = setTimeout(() => {
        _refreshTimer = null;
        const uuids = new Set(_refreshQueue);
        _refreshQueue.clear();
        const trays = foundry.applications.detached?.querySelectorAll?.("effect-application.nd5t-self-tray")
            ?? document.querySelectorAll("effect-application.nd5t-self-tray");
        for (const tray of trays) {
            if (!uuids.has(tray.dataset.nd5tActor)) continue;
            try {
                _decorateTray(tray);
            } catch (err) {
                console.error("Nik's DnD5e Tweaks | Self Effect Application: could not refresh the effect states", err);
            }
        }
    }, 50);
}

// ── Old whispered cards ──────────────────────────────────────────────

/**
 * Hook renderChatMessageHTML: the whispered cards of versions before 14.154.0 no longer apply anything.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _disableLegacyCard(message, html) {
    if (!message.flags?.[MODULE_ID]?.[LEGACY_FLAG]) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const buttons = root?.querySelector(".nd5t-self-effect-prompt .nd5t-self-effect-buttons");
    if (!buttons) return;
    // Disabled buttons show no tooltip, so it goes on their container
    buttons.dataset.tooltip = game.i18n.localize("ND5T.SelfEffectApplication.LegacyCard");
    for (const button of buttons.querySelectorAll("button")) button.disabled = true;
}
