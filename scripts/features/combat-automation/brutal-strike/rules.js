/**
 * Brutal Strike: Constants, per-client state, settings and the feature lookup.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { isFeatureActive } from "../../../context.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

export const FIELD = "nd5tBrutalStrike";
export const FLAG = "brutalStrike";
export const PENDING_TTL = 10 * 60 * 1000;
export const DEFAULT_ICON = "icons/skills/melee/strike-axe-blood-red.webp";

const IDENTIFIERS = {
    base: "brutal-strike",
    improved: "improved-brutal-strike",
    improved2: "improved-brutal-strike-2"
};

/** English name fallbacks, only for items without an identifier. */
const NAME_FALLBACKS = {
    base: /^brutal strike$/i,
    improved: /^improved brutal strike$/i,
    improved2: /^improved brutal strike \(2\)$/i
};

/** Effect kinds in picker order, and the tier that unlocks each. */
export const KINDS = ["forceful", "hamstring", "staggering", "sundering"];
export const KIND_TIER = { forceful: 1, hamstring: 1, staggering: 2, sundering: 2 };
export const KIND_KEY = { forceful: "Forceful", hamstring: "Hamstring", staggering: "Staggering", sundering: "Sundering" };

/** Activity and effect ids in the Player's Handbook's Brutal Strike item. */
export const PHB_IDS = {
    forceful: { activity: "WKgVJp5AQRLqOlDh", effects: [] },
    hamstring: { activity: "l33Ty0yfpOXRiLve", effects: ["bg9jWpPRIJ0Q2vPY"] },
    staggering: { activity: "vcAdrcmUKQWA68QT", effects: ["uacly0JAXLVwAS6y"] },
    sundering: { activity: "MP1qQsApCj19F2M5", effects: ["Q0ou16II1WEcCdyW"] }
};

/** English activity / effect names, fallbacks for items without the PHB ids. */
export const ACTIVITY_NAMES = { forceful: "Forceful Blow", hamstring: "Hamstring Blow", staggering: "Staggering Blow", sundering: "Sundering Blow" };
export const EFFECT_NAMES = { hamstring: "Hamstrung", staggering: "Staggered", sundering: "Sundered" };

/** Changes of our own effects (the mechanics of Staggered and Sundered come from the roll hooks). */
export const OWN_CHANGES = {
    hamstring: [{ key: "system.attributes.movement.bonus", type: "add", value: "-15", priority: 20 }],
    staggering: [],
    sundering: []
};

/** Actor UUID → `{ item, tier, sources }` or null (no usable Brutal Strike). */
const _features = new Map();

/** Actor UUID → turn key of the turn Brutal Strike was used on. */
export const usedTurn = new Map();

/** Actor UUID → pending Brutal Strike attack waiting for its damage roll. */
export const _pending = new Map();

/** Actor UUID → Map(effect id → kind) of our effects on that actor. */
export const _applied = new Map();

/** UUIDs of Staggered effects whose Disadvantage was used on this client (before the flag update arrives). */
export const staggerUsed = new Set();

/** Actor UUID → kinds last picked on this client (preselected next time). */
export const lastChoice = new Map();

// ── Settings / rules helpers ──────────────────────────────────────────

/** Whether this user chooses Brutal Strike with the automation. */
export function clientActive() {
    try {
        return isFeatureActive("enableBrutalStrike", "clientEnableBrutalStrike");
    } catch {
        return false;
    }
}

function _worldRules() {
    try {
        const version = dnd5e?.settings?.rulesVersion ?? game.settings.get("dnd5e", "rulesVersion");
        return version === "legacy" ? "2014" : "2024";
    } catch {
        return "2024";
    }
}

/**
 * @param {Item5e} item
 * @returns {string}
 */
function _identifier(item) {
    return (item?.identifier || item?.system?.identifier || "").toLowerCase();
}

/**
 * Whether a feat is one of the Brutal Strike features.
 * @param {Item5e} item
 * @param {"base"|"improved"|"improved2"} key
 * @returns {boolean}
 */
function _matches(item, key) {
    const id = _identifier(item);
    return id ? (id === IDENTIFIERS[key]) : NAME_FALLBACKS[key].test(item?.name ?? "");
}

/**
 * Whether another module automates this Brutal Strike item (midi-qol on-use macro, Chris's Premades).
 * @param {Item5e} item
 * @returns {boolean}
 */
function _externallyAutomated(item) {
    const flags = item?.flags ?? {};
    return Boolean(flags["midi-qol"]?.onUseMacroName || flags["chris-premades"]);
}

/**
 * The actor's Brutal Strike: the feature item and its tier (1: level 9, 2: Improved, 3: Improved (2)). Cached.
 * @param {Actor5e|null} actor
 * @returns {{item: Item5e, tier: number, sources: object}|null}
 */
export function _brutal(actor) {
    if (!actor?.items) return null;
    const key = actor.uuid;
    if (_features.has(key)) return _features.get(key);
    let item = null;
    let tier = 0;
    for (const i of actor.items) {
        if (i.type !== "feat") continue;
        if (_matches(i, "improved2")) tier = Math.max(tier, 3);
        else if (_matches(i, "improved")) tier = Math.max(tier, 2);
        else if (_matches(i, "base")) {
            item = i;
            tier = Math.max(tier, 1);
        }
    }
    const rules = item?.system?.source?.rules;
    const itemRules = (rules === "2014" || rules === "2024") ? rules : _worldRules();
    const value = (item && (itemRules === "2024") && !_externallyAutomated(item)) ? { item, tier, sources: {} } : null;
    _features.set(key, value);
    return value;
}

/**
 * createItem / updateItem / deleteItem: forget the cached feature of the item's actor.
 * @param {Item5e} item
 */
export function onItemChange(item) {
    if ((item?.type === "feat") && (item.parent instanceof Actor)) _features.delete(item.parent.uuid);
}

// ── Combat helpers ────────────────────────────────────────────────────

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableBrutalStrike", itemRecognizer({
    identifiers: Object.values(IDENTIFIERS), names: Object.values(NAME_FALLBACKS)
}, { types: ["feat"], nameOnlyWithout: true }));
