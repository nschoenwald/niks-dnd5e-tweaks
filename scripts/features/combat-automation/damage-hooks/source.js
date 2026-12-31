/**
 * Damage Hooks: where a damage application came from and what its attack or save did to the target.
 */
import { MODULE_ID } from "../../../context.js";
import { getAttackOutcome, getUsageCard } from "../../../utils/attack-lookup.js";
import {
    KNOWN_DRAIN, KNOWN_END, KNOWN_LIFESTEAL, KNOWN_WAKE, parseDrain, parseEndOnDamage, parseLifesteal, plainText
} from "./rules.js";
import { registerRecognition } from "../../../utils/automation-registry.js";

/** Damage calculations by options object (dnd5e passes the same object from calculateDamage to applyDamage). */
const _calculated = new WeakMap();
/** The latest calculation per actor, for applications that don't reuse the options object (midi-qol). */
const _recent = new Map();
const RECENT_MS = 3000;

/**
 * The damage type keys of the system.
 * @returns {Set<string>}
 */
export function damageTypeKeys() {
    return new Set(Object.keys(CONFIG.DND5E.damageTypes ?? {}));
}

/**
 * A chat message from a message, its id or its uuid.
 * @param {ChatMessage|string|null|undefined} value
 * @returns {ChatMessage|null}
 */
function _toMessage(value) {
    if (!value) return null;
    if (value instanceof ChatMessage) return value;
    if (typeof value !== "string") return null;
    const doc = game.messages?.get(value) ?? fromUuidSync(value, { strict: false });
    return (doc instanceof ChatMessage) ? doc : null;
}

/**
 * The card, activity, item and attacker behind a damage application. dnd5e's damage tray passes the damage card
 * (`originatingMessage`), Player Damage Prompt and midi-qol the usage card.
 * @param {object} options  Damage application options.
 * @returns {{message: ChatMessage, usage: ChatMessage, activity: Activity|null, item: Item5e|null,
 *            attacker: Actor5e|null}|null}
 */
export function damageSource(options) {
    const message = _toMessage(options?.originatingMessage) ?? _toMessage(options?.origin);
    if (!message) return null;
    const usage = getUsageCard(message) ?? message;
    let activity = null;
    try {
        activity = usage.getAssociatedActivity?.() ?? null;
    } catch {
        activity = null;
    }
    const item = activity?.item ?? usage.getAssociatedItem?.() ?? null;
    const attacker = usage.getAssociatedActor?.() ?? item?.actor ?? null;
    return { message, usage, activity, item, attacker };
}

/**
 * Whether midi-qol's or CAT's own automation handles an item (midi-qol's `maxHpDrain` flag, CAT macros).
 * @param {Item5e|null} item
 * @returns {boolean}
 */
export function isLeftToMidi(item) {
    if (!item) return false;
    if (item.flags?.["midi-qol"]?.maxHpDrain) return true;
    return Boolean(game.modules.get("cat")?.active && item.flags?.cat?.macros);
}

/**
 * The scene token of an actor, if it has one on a scene.
 * @param {Actor|null} actor
 * @returns {Token|null}
 */
export function tokenOf(actor) {
    return actor?.token?.object ?? actor?.getActiveTokens?.(false, false)?.[0] ?? null;
}

/**
 * The attacker's token of a usage card: the speaker's token, else one of the actor's tokens.
 * @param {{usage: ChatMessage, attacker: Actor|null}} source
 * @returns {Token|null}
 */
export function attackerToken(source) {
    const speaker = source.usage?.speaker ?? {};
    const doc = speaker.token ? game.scenes.get(speaker.scene)?.tokens.get(speaker.token) : null;
    return doc?.object ?? tokenOf(source.attacker);
}

/**
 * What the attack behind a damage application did to the target, or null when it isn't an attack.
 * @param {object} source  From damageSource.
 * @param {Actor5e} actor  The target.
 * @param {object} options Damage application options.
 * @returns {{melee: boolean, isMiss: boolean, isCritical: boolean}|null}
 */
export function attackInfo(source, actor, options) {
    if (source.activity?.type !== "attack") return null;
    const outcome = getAttackOutcome(source.message, actor);
    const mode = outcome.attack?.rolls?.[0]?.options?.attackMode ?? "";
    let actionType = "";
    try {
        actionType = source.activity.getActionType?.(mode) ?? source.activity.actionType ?? "";
    } catch {
        actionType = source.activity.actionType ?? "";
    }
    const midi = options?.midi ?? {};
    return {
        melee: ["mwak", "msak"].includes(actionType),
        isMiss: (midi.isHit === false) || outcome.isMiss,
        isCritical: Boolean(midi.isCritical ?? outcome.isCritical)
    };
}

/**
 * The target's save against the card's activity: "success", "failure" or null when unknown.
 * @param {object} source  From damageSource.
 * @param {Actor5e} actor
 * @param {object} options Damage application options.
 * @returns {"success"|"failure"|null}
 */
export function saveOutcome(source, actor, options) {
    const midi = options?.midi;
    if (midi && (typeof midi.saved === "boolean")) return midi.saved ? "success" : "failure";
    const outcomes = source.usage?.system?.outcomes;
    if (!(outcomes instanceof Map) || !outcomes.size) return null;
    for (const [uuid, outcome] of outcomes) {
        const doc = fromUuidSync(uuid, { strict: false });
        if ((doc === actor) || (doc?.actor === actor)) return outcome;
    }
    return null;
}

/**
 * dnd5e.calculateDamage: remember the typed damage after resistances.
 * @param {Actor5e} actor
 * @param {object[]} damages  Damage descriptions with the final values.
 * @param {object} options
 */
export function rememberCalculation(actor, damages, options) {
    if (!actor || !Array.isArray(damages)) return;
    const byType = {};
    for (const d of damages) {
        if (!d?.type || !(Number(d.value) > 0)) continue;
        byType[d.type] = (byType[d.type] ?? 0) + Number(d.value);
    }
    if (options && (typeof options === "object")) _calculated.set(options, byType);
    _recent.set(actor.uuid, { byType, time: Date.now() });
}

/**
 * How much of the damage a creature took was of one type, after resistances, at most `taken`.
 * @param {Actor5e} actor
 * @param {object} options  Damage application options.
 * @param {string} type
 * @param {number} taken    Hit Points and Temporary Hit Points lost.
 * @param {object} source   From damageSource.
 * @returns {number}
 */
export function typedDamage(actor, options, type, taken, source) {
    let byType = _calculated.get(options) ?? null;
    if (!byType) {
        const recent = _recent.get(actor.uuid);
        if (recent && ((Date.now() - recent.time) < RECENT_MS)) byType = recent.byType;
    }
    let amount;
    if (byType) amount = byType[type] ?? 0;
    else {
        // No calculation on this client: the rolls of that type, with the creature's immunity, resistance and
        // vulnerability to it (bypasses aren't checked)
        const rolls = [...(source.message?.rolls ?? []), ...((source.usage !== source.message) ? source.usage?.rolls ?? [] : [])]
            .filter(r => r?.options?.type);
        // No typed rolls to read at all: the whole damage counts rather than none
        if (!rolls.length) return taken;
        amount = rolls.filter(r => r.options.type === type).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
        amount *= Number(options?.multiplier ?? 1);
        const traits = actor.system?.traits ?? {};
        if (traits.di?.value?.has?.(type)) amount = 0;
        else {
            if (traits.dr?.value?.has?.(type)) amount = Math.floor(amount / 2);
            if (traits.dv?.value?.has?.(type)) amount *= 2;
        }
    }
    return Math.max(0, Math.min(Math.trunc(amount), taken));
}

/**
 * The text an item's rules are read from: the activity's chat flavor and the item's description.
 * @param {Item5e} item
 * @param {Activity|null} activity
 * @returns {string}
 */
function _ruleText(item, activity) {
    return `${plainText(activity?.description?.chatFlavor)} ${plainText(item?.system?.description?.value)}`.trim();
}

/**
 * The maximum Hit Point reduction of an item: this module's flag `maxHpDrain` (a damage type, or true for all damage),
 * the description, or the known identifiers.
 * @param {Item5e|null} item
 * @param {Activity|null} activity
 * @returns {{type: string|null, failOnly: boolean, minimum?: number}|null}
 */
export function drainRule(item, activity) {
    if (!item) return null;
    const flag = item.getFlag?.(MODULE_ID, "maxHpDrain");
    if (flag) return { type: (typeof flag === "string") ? flag : null, failOnly: false };
    return parseDrain(_ruleText(item, activity), damageTypeKeys()) ?? KNOWN_DRAIN[item.system?.identifier] ?? null;
}

/**
 * The healing of the attacker of an item: this module's flag `lifesteal` (`{type, half, temp}`), the description, or
 * the known identifiers.
 * @param {Item5e|null} item
 * @param {Activity|null} activity
 * @returns {{type: string|null, half?: boolean, temp?: boolean, fromDrain?: boolean, critOnly?: boolean,
 *            exclude?: string[]}|null}
 */
export function lifestealRule(item, activity) {
    if (!item) return null;
    const flag = item.getFlag?.(MODULE_ID, "lifesteal");
    if (flag) return (typeof flag === "object") ? { type: null, ...flag } : { type: null };
    return parseLifesteal(_ruleText(item, activity), damageTypeKeys()) ?? KNOWN_LIFESTEAL[item.system?.identifier] ?? null;
}

/**
 * What taking damage does to effects from an item: "end", "wake" (only Unconscious) or null. This module's flag
 * `endOnDamage` ("end" / "wake") on the effect or the item comes first.
 * @param {ActiveEffect} effect
 * @param {Item5e} item
 * @param {Activity|null} activity
 * @returns {"end"|"wake"|null}
 */
export function endOnDamageRule(effect, item, activity) {
    const flag = effect.getFlag?.(MODULE_ID, "endOnDamage") ?? item.getFlag?.(MODULE_ID, "endOnDamage");
    if (flag) return (flag === "wake") ? "wake" : "end";
    const identifier = item.system?.identifier ?? "";
    if (KNOWN_WAKE.has(identifier)) return "wake";
    if (KNOWN_END.has(identifier)) return "end";
    return parseEndOnDamage(_ruleText(item, activity));
}

/**
 * The activity and item an effect came from.
 * @param {ActiveEffect} effect
 * @returns {{activity: Activity|null, item: Item5e|null}}
 */
export function effectSource(effect) {
    const o = effect.system?.origin ?? {};
    let activity = null;
    let item = null;
    for (const uuid of [o.activity, o.item, effect.origin]) {
        if (!uuid || (typeof uuid !== "string")) continue;
        const doc = fromUuidSync(uuid, { strict: false });
        if (!doc) continue;
        if (doc instanceof Item) item ??= doc;
        else if (doc.item instanceof Item) {
            activity ??= doc;
            item ??= doc.item;
        }
    }
    return { activity, item };
}

/**
 * The users who see a Damage Hooks card: the GMs and the owners of the creatures involved.
 * @param {...(Actor|null)} actors
 * @returns {string[]}
 */
export function whisperTargets(...actors) {
    return game.users.filter(u => u.isGM || actors.some(a => a?.testUserPermission?.(u, "OWNER"))).map(u => u.id);
}

// ── Automation section: what this feature recognizes ──────────────────

/**
 * The first rule an item's activities (or its description alone) carry, and whether the text or the identifier told.
 * @param {Item5e} item
 * @param {(text: string) => object|string|null} parse
 * @param {(identifier: string) => object|string|null} known
 * @param {boolean} [knownFirst]
 * @returns {{rule: object|string, by: string, id?: string}|null}
 */
function _recognizeRule(item, parse, known, knownFirst = false) {
    if (!(item instanceof Item) || isLeftToMidi(item)) return null;
    const id = item.system?.identifier ?? "";
    const byId = known(id) ? { rule: known(id), by: "identifier", id } : null;
    if (byId && knownFirst) return byId;
    for (const activity of [...(item.system?.activities ?? []), null]) {
        const rule = parse(_ruleText(item, activity));
        if (rule) return { rule, by: "text" };
    }
    return byId;
}

registerRecognition("enableMaxHpReduction", item => {
    const found = _recognizeRule(item, text => parseDrain(text, damageTypeKeys()), id => KNOWN_DRAIN[id]);
    if (!found) return null;
    const { rule, ...how } = found;
    return { ...how, values: { type: rule.type ?? "" }, customizable: !rule.failOnly && !rule.minimum };
}, { key: "maxHpDrain" });

registerRecognition("enableLifesteal", item => {
    const found = _recognizeRule(item, text => parseLifesteal(text, damageTypeKeys()), id => KNOWN_LIFESTEAL[id]);
    if (!found) return null;
    const { rule, ...how } = found;
    // Healing by the reduced maximum, only on a 20 or not from some creatures: more than the section can say
    const plain = !rule.fromDrain && !rule.critOnly && !rule.exclude?.length;
    return {
        ...how, customizable: plain,
        values: plain ? { type: rule.type ?? "", amount: rule.half ? "half" : "full", as: rule.temp ? "temp" : "hp" } : undefined
    };
}, { key: "lifesteal" });

registerRecognition("enableEndOnDamage", doc => {
    if (doc instanceof ActiveEffect) {
        const { item, activity } = (doc.parent instanceof Item) ? { item: doc.parent, activity: null } : effectSource(doc);
        const ends = item ? endOnDamageRule(doc, item, activity) : null;
        return ends ? { by: "source", values: { ends }, customizable: true } : null;
    }
    const found = _recognizeRule(doc, parseEndOnDamage, id => (KNOWN_WAKE.has(id) ? "wake" : (KNOWN_END.has(id) ? "end" : null)), true);
    if (!found) return null;
    const { rule, ...how } = found;
    return { ...how, values: { ends: rule }, customizable: true };
}, { key: "endOnDamage" });
