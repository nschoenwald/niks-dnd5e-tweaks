/**
 * Feature: Initiative Recovery
 * Description: Features that give back uses when their owner rolls Initiative do so: Superior Inspiration, Perfect
 *              Self / Perfect Focus, Ever-Ready Shot and Soul Shatter automatically; Persistent Rage and Uncanny
 *              Metabolism (once per Long Rest) when the owner chooses to, with a chat button or a pop-up.
 *
 * @introduced v14.145.0
 * @updated v14.147.0 (Shared responsible-user rule)
 * @updated v14.151.0 (Persistent Rage and Uncanny Metabolism are offered as buttons on the chat card by default;
 *   setting `initiativeRecoveryPrompt` keeps the pop-up)
 * @updated v14.167.0 (an Alert swap or a changed roll doesn't count as rolling Initiative again)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * When: a combatant's initiative is set to a number (`updateCombatant` / `createCombatant`, so rolls from the
 * sheet, the combat tracker, Roll All / Roll NPCs and Auto-Roll Initiative all count, and so does a reroll). It runs
 * on one client: the first connected player who owns the creature, else the active GM.
 *
 * Automatic (identifier → resource item identifier):
 *  - `superior-inspiration` → `bardic-inspiration`: 2024 rules: regain uses until there are 2; 2014 rules
 *    (`system.source.rules`): regain 1 when none are left.
 *  - `perfect-focus` (Perfect Self 2014 / Perfect Focus 2024) → `monks-focus`: 2024: up to 4 Focus Points when 3 or
 *    fewer are left, unless Uncanny Metabolism is used on the same roll; 2014: 4 Ki Points when none are left.
 *  - `ever-ready-shot` (Arcana Unleashed) → `arcane-shot`: 1 use, when one is spent.
 *  - `soul-shatter` (World of Warcraft) → `soul-fragments`: 1 when none are left.
 * Optional (offered only when something is spent and the feature has a use left), then its own activity is used
 * (so consumption, healing and the chat card are dnd5e's): `persistent-rage` (2024; rage uses spent) and
 * `uncanny-metabolism` (Focus Points spent or Hit Points missing). Without an activity, the uses are set directly.
 *
 * Setting `initiativeRecoveryPrompt`:
 *  - "chat" (default): the whispered card gets a Use button per optional feature. The card is a view: each render
 *    rebuilds the buttons from the combat and the item, so it needs no writes by the clicking user. A button works
 *    while the combatant still has the initiative it was offered for (a reroll, a removed combatant or an ended
 *    combat close it) and the feature has a use left; GMs and the creature's owners can click it. The usage card the
 *    click creates carries the flag `initiativeRecoveryUsed` (`<card id>.<item id>`), which shows the option as used.
 *    Perfect Focus is applied right away in this mode: Uncanny Metabolism, if used afterwards, regains all Focus
 *    Points anyway, so the result is the same as skipping Perfect Focus.
 *  - "dialog": the responsible client asks with a pop-up before anything else is recovered.
 *
 * The card is whispered to the creature's owners and the GMs. Nothing is posted when nothing was regained and
 * nothing is offered.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { MOVED_OPTION } from "../../utils/initiative-order.js";
import { newestMessages } from "../../utils/recent-messages.js";
import { getResponsibleUser } from "../../utils/responsible-user.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

const CARD_FLAG = "initiativeRecovery";
const USED_FLAG = "initiativeRecoveryUsed";
const CARD_CLASS = "nd5t-initiative-recovery";
const OPTIONS_CLASS = "nd5t-initiative-recovery-options";
const USE_ACTION = "nd5t-initiative-recovery-use";

/** Items being processed, so a quick reroll doesn't ask twice. */
const _busy = new Set();

// ── Items ─────────────────────────────────────────────────────────────

/**
 * An actor's item by identifier.
 * @param {Actor5e} actor
 * @param {string} identifier
 * @returns {Item5e|null}
 */
function _item(actor, identifier) {
    return actor.items.find(i => i.system?.identifier === identifier) ?? null;
}

/**
 * Uses of an item.
 * @param {Item5e|null} item
 * @returns {{value: number, max: number, spent: number}|null}
 */
function _uses(item) {
    const uses = item?.system?.uses;
    const max = Number(uses?.max);
    if (!uses || !Number.isFinite(max) || (max <= 0)) return null;
    const spent = Number(uses.spent) || 0;
    return { max, spent, value: Math.max(0, max - spent) };
}

/**
 * Regain uses on a resource item up to a target value.
 * @param {Item5e} item
 * @param {number} target  Value to reach (capped at the maximum).
 * @returns {Promise<number>} Uses regained.
 */
async function _regainUntil(item, target) {
    const uses = _uses(item);
    if (!uses) return 0;
    const value = Math.min(uses.max, target);
    if (value <= uses.value) return 0;
    await item.update({ "system.uses.spent": uses.max - value });
    return value - uses.value;
}

/**
 * Whether an item follows the 2014 rules.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _is2014(item) {
    return item.system?.source?.rules === "2014";
}

// ── Optional features ─────────────────────────────────────────────────

/**
 * The optional features, in the order they are offered. `offer` says whether the feature is worth using now (it
 * has a use left is checked separately); `fallback` recovers the resource for a feature without an activity.
 */
const OPTIONAL = [
    {
        identifier: "uncanny-metabolism",
        offer: actor => {
            const hp = actor.system.attributes?.hp;
            const focusSpent = (_uses(_item(actor, "monks-focus"))?.spent ?? 0) > 0;
            return focusSpent || Boolean(hp && (hp.value < (hp.effectiveMax ?? hp.max)));
        },
        fallback: async actor => {
            const focus = _item(actor, "monks-focus");
            if (focus) await _regainUntil(focus, Infinity);
        }
    },
    {
        identifier: "persistent-rage",
        offer: (actor, feature) => !_is2014(feature) && ((_uses(_item(actor, "rage"))?.spent ?? 0) > 0),
        fallback: async actor => {
            const rage = _item(actor, "rage");
            if (rage) await _regainUntil(rage, Infinity);
        }
    }
];

/**
 * The optional features an actor could use now.
 * @param {Actor5e} actor
 * @returns {{feature: Item5e, def: object}[]}
 */
function _offers(actor) {
    const offers = [];
    for (const def of OPTIONAL) {
        const feature = _item(actor, def.identifier);
        if (feature && (_uses(feature)?.value > 0) && def.offer(actor, feature)) offers.push({ feature, def });
    }
    return offers;
}

/**
 * Ask with a pop-up whether to use an optional feature.
 * @param {Actor5e} actor
 * @param {Item5e} feature
 * @returns {Promise<boolean>}
 */
async function _ask(actor, feature) {
    const { DialogV2 } = foundry.applications.api;
    const content = `<p>${foundry.utils.escapeHTML(game.i18n.format("ND5T.InitiativeRecovery.Ask",
        { actor: actor.name, feature: feature.name }))}</p>`;
    try {
        return Boolean(await DialogV2.confirm({ window: { title: feature.name }, content, rejectClose: false }));
    } catch {
        return false;
    }
}

/**
 * Use an optional feature: its first activity without the usage dialog, else set the uses directly.
 * @param {Actor5e} actor
 * @param {Item5e} feature
 * @param {object} def           Its entry in OPTIONAL.
 * @param {string|null} usedFor  `<card id>.<item id>` for the usage card's flag, when used from a card.
 */
async function _useFeature(actor, feature, def, usedFor = null) {
    const activity = feature.system.activities?.contents?.[0];
    if (activity) {
        const message = usedFor ? { data: { flags: { [MODULE_ID]: { [USED_FLAG]: usedFor } } } } : {};
        await activity.use({}, { configure: false }, message);
        return;
    }
    await def.fallback(actor);
    const uses = _uses(feature);
    if (uses) await feature.update({ "system.uses.spent": uses.spent + 1 });
}

// ── Recovery ──────────────────────────────────────────────────────────

/**
 * Whisper what was regained, and the optional features offered, to the creature's owners and the GMs.
 * @param {Combatant} combatant
 * @param {string[]} lines       What was regained.
 * @param {Item5e[]} offered     Optional features offered as buttons.
 */
async function _postCard(combatant, lines, offered) {
    if (!lines.length && !offered.length) return;
    const actor = combatant.actor;
    const owners = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
    const esc = s => foundry.utils.escapeHTML(String(s));
    const list = lines.length ? `<ul>${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : "";
    const options = offered.length ? `<div class="${OPTIONS_CLASS}"></div>` : "";
    const flags = offered.length ? { [MODULE_ID]: { [CARD_FLAG]: {
        actorUuid: actor.uuid,
        combatId: combatant.parent?.id ?? null,
        combatantId: combatant.id,
        initiative: combatant.initiative,
        items: offered.map(f => f.id)
    } } } : {};
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor, token: combatant.token }),
        whisper: owners,
        content: `<div class="dnd5e chat-card ${CARD_CLASS}"><header class="card-header"><h3>${
            esc(game.i18n.localize("ND5T.InitiativeRecovery.Title"))}</h3></header>${list}${options}</div>`,
        flags
    });
}

/**
 * Apply every initiative recovery of a combatant's actor.
 * @param {Combatant} combatant
 */
async function _recover(combatant) {
    const actor = combatant.actor;
    const lines = [];
    const regained = (feature, resource, n) => {
        if (n > 0) lines.push(game.i18n.format("ND5T.InitiativeRecovery.Regained", { feature: feature.name, resource: resource.name, n }));
    };

    // Optional features first: Perfect Focus doesn't apply when Uncanny Metabolism is used
    const offered = [];
    let usedMetabolism = false;
    const asPopup = getSetting("initiativeRecoveryPrompt") === "dialog";
    for (const { feature, def } of _offers(actor)) {
        if (!asPopup) {
            offered.push(feature);
            continue;
        }
        if (!(await _ask(actor, feature))) continue;
        await _useFeature(actor, feature, def);
        if (def.identifier === "uncanny-metabolism") usedMetabolism = true;
    }

    const focus = _item(actor, "monks-focus");
    const inspiration = _item(actor, "superior-inspiration");
    const bardic = _item(actor, "bardic-inspiration");
    if (inspiration && bardic) {
        const uses = _uses(bardic);
        if (uses) {
            if (_is2014(inspiration)) regained(inspiration, bardic, uses.value === 0 ? await _regainUntil(bardic, 1) : 0);
            else regained(inspiration, bardic, await _regainUntil(bardic, 2));
        }
    }

    const perfect = _item(actor, "perfect-focus");
    if (perfect && focus && !usedMetabolism) {
        const uses = _uses(focus);
        if (uses) {
            if (_is2014(perfect)) regained(perfect, focus, uses.value === 0 ? await _regainUntil(focus, 4) : 0);
            else if (uses.value <= 3) regained(perfect, focus, await _regainUntil(focus, 4));
        }
    }

    const everReady = _item(actor, "ever-ready-shot");
    const arcaneShot = _item(actor, "arcane-shot");
    if (everReady && arcaneShot) {
        const uses = _uses(arcaneShot);
        if (uses?.spent > 0) regained(everReady, arcaneShot, await _regainUntil(arcaneShot, uses.value + 1));
    }

    const soulShatter = _item(actor, "soul-shatter");
    const fragments = _item(actor, "soul-fragments");
    if (soulShatter && fragments && (_uses(fragments)?.value === 0)) {
        regained(soulShatter, fragments, await _regainUntil(fragments, 1));
    }

    await _postCard(combatant, lines, offered);
}

/**
 * A combatant got an initiative value: recover on the responsible client.
 * @param {Combatant} combatant
 */
function _onInitiative(combatant) {
    if (!getSetting("enableInitiativeRecovery")) return;
    const actor = combatant.actor;
    if (!actor || !Number.isFinite(combatant.initiative)) return;
    if (getResponsibleUser(actor) !== game.user) return;
    if (_busy.has(actor.uuid)) return;
    _busy.add(actor.uuid);
    debug(`Initiative Recovery | ${actor.name} rolled initiative`);
    _recover(combatant)
        .catch(err => console.error(`${MODULE_ID} | Initiative Recovery failed`, err))
        .finally(() => _busy.delete(actor.uuid));
}

// ── Card ──────────────────────────────────────────────────────────────

/** @type {Set<string>|null} `<card id>.<item id>` of options used from a card; built on first use, kept by hooks. */
let _used = null;

/**
 * Options used from a card. Scans the chat log once, instead of on every render of a card.
 * @returns {Set<string>}
 */
function _usedOptions() {
    if (_used) return _used;
    _used = new Set();
    for (const m of game.messages) {
        const key = m.getFlag(MODULE_ID, USED_FLAG);
        if (typeof key === "string") _used.add(key);
    }
    return _used;
}

/**
 * Whether the initiative a card was posted for still stands.
 * @param {object} data  The card's flag.
 * @returns {boolean}
 */
function _isWindowOpen(data) {
    const combatant = game.combats?.get(data.combatId)?.combatants.get(data.combatantId);
    return Boolean(combatant) && (combatant.initiative === data.initiative);
}

/**
 * Fill a card's options from the current state of the combat and the items.
 * @param {ChatMessage} message
 * @param {HTMLElement} container  The card's options element.
 */
function _renderOptions(message, container) {
    const data = message.getFlag(MODULE_ID, CARD_FLAG);
    const actor = data ? fromUuidSync(data.actorUuid, { strict: false }) : null;
    if (!actor) {
        container.replaceChildren();
        return;
    }
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const note = (icon, key, feature) =>
        `<p class="nd5t-initiative-recovery-note"><i class="fa-solid ${icon}" inert></i> ${
            esc(game.i18n.format(key, { feature: feature.name }))}</p>`;
    const open = _isWindowOpen(data);
    const canUse = game.user.isGM || actor.isOwner;
    const parts = [];
    const buttons = [];
    for (const id of data.items ?? []) {
        const feature = actor.items.get(id);
        if (!feature) continue;
        if (_usedOptions().has(`${message.id}.${id}`)) parts.push(note("fa-check", "ND5T.InitiativeRecovery.Used", feature));
        else if (!open) parts.push(note("fa-clock", "ND5T.InitiativeRecovery.Expired", feature));
        else if (!(_uses(feature)?.value > 0)) parts.push(note("fa-ban", "ND5T.InitiativeRecovery.NoUses", feature));
        else {
            buttons.push(`<button type="button" data-action="${USE_ACTION}" data-item-id="${esc(id)}"${canUse ? "" : " disabled"}>
                <i class="fa-solid fa-bolt" inert></i> ${esc(game.i18n.format("ND5T.InitiativeRecovery.Use", { feature: feature.name }))}
            </button>`);
        }
    }
    container.innerHTML = parts.join("") + (buttons.length ? `<div class="card-buttons">${buttons.join("")}</div>` : "");
}

/**
 * A Use button was clicked.
 * @param {ChatMessage} message
 * @param {HTMLButtonElement} button
 */
async function _onUse(message, button) {
    const data = message.getFlag(MODULE_ID, CARD_FLAG);
    const actor = data ? fromUuidSync(data.actorUuid, { strict: false }) : null;
    const feature = actor?.items.get(button.dataset.itemId);
    const def = OPTIONAL.find(d => d.identifier === feature?.system?.identifier);
    if (!feature || !def || !(game.user.isGM || actor.isOwner)) return;
    // Checked again here: the card may not have been redrawn yet
    if (!_isWindowOpen(data) || !(_uses(feature)?.value > 0)) return;
    const key = `${message.id}.${feature.id}`;
    if (_usedOptions().has(key) || _busy.has(key)) return;
    _busy.add(key);
    try {
        await _useFeature(actor, feature, def, key);
    } finally {
        _busy.delete(key);
    }
}

/**
 * renderChatMessageHTML: fill a card's options and bind its buttons.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!(html instanceof HTMLElement) || !message.getFlag(MODULE_ID, CARD_FLAG)) return;
    const container = html.querySelector(`.${OPTIONS_CLASS}`);
    if (!container) return;
    container.dataset.messageId = message.id;
    _renderOptions(message, container);
    if (container.dataset.bound) return;
    container.dataset.bound = "true";
    container.addEventListener("click", event => {
        const button = event.target.closest(`button[data-action="${USE_ACTION}"]`);
        if (!button || button.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        _onUse(message, button)
            .catch(err => console.error(`${MODULE_ID} | Initiative Recovery: could not use the feature`, err))
            .finally(() => _renderOptions(message, container));
    });
}

/**
 * An initiative was swapped or its roll changed, which isn't a new roll: cards offered for the old value stay usable.
 * @param {Combatant} combatant
 * @param {number|null} from
 */
async function _moveCards(combatant, from) {
    if (!game.user.isActiveGM) return;
    for (const message of newestMessages()) {
        const data = message.getFlag(MODULE_ID, CARD_FLAG);
        if ((data?.combatantId !== combatant.id) || (data.initiative !== from)) continue;
        await message.setFlag(MODULE_ID, `${CARD_FLAG}.initiative`, combatant.initiative);
    }
}

/** Rebuild every card shown, after a combat, a combatant, an item or a usage card changed. */
const _refreshCards = foundry.utils.debounce(() => {
    for (const container of document.querySelectorAll(`.${OPTIONS_CLASS}[data-message-id]`)) {
        const message = game.messages.get(container.dataset.messageId);
        if (message) _renderOptions(message, container);
    }
}, 100);

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Initialize Initiative Recovery. Called once during the "setup" phase from main.js.
 */
export function initInitiativeRecovery() {
    Hooks.on("updateCombatant", (combatant, changes, options) => {
        if (options?.[MOVED_OPTION]) _moveCards(combatant, options[MOVED_OPTION][combatant.id]);
        else if (("initiative" in changes) && (changes.initiative !== null)) _onInitiative(combatant);
    });
    Hooks.on("createCombatant", combatant => {
        if (combatant.initiative !== null) _onInitiative(combatant);
    });

    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    Hooks.on("createChatMessage", message => {
        const key = message.getFlag(MODULE_ID, USED_FLAG);
        if (typeof key !== "string") return;
        _used?.add(key);
        _refreshCards();
    });
    // A deleted usage card makes its option usable again; rebuilt lazily
    Hooks.on("deleteChatMessage", message => {
        if (typeof message.getFlag(MODULE_ID, USED_FLAG) === "string") {
            _used = null;
            _refreshCards();
        }
    });
    for (const hook of ["updateCombatant", "deleteCombatant", "deleteCombat", "updateItem", "deleteItem"]) {
        Hooks.on(hook, () => _refreshCards());
    }
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableInitiativeRecovery", itemRecognizer({
    identifiers: [...OPTIONAL.map(def => def.identifier), "superior-inspiration", "perfect-focus", "ever-ready-shot", "soul-shatter"]
}));
