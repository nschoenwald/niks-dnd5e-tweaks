/**
 * Feature: Condition Save Advantage
 * Description: Advantage (or Disadvantage) on saving throws to avoid or end a condition, from species traits, class
 *              features, monster traits, magic items and spells: Brave, Fey Ancestry, Dwarven Resilience, Psychic
 *              Defenses, Beguiling Twist, Poison Tolerant, Multiple Heads, Necklace of Adaptation, Antitoxin,
 *              Protection from Poison, Aura of Purity…
 *
 * @introduced v14.145.0
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works
 *  - dnd5e.preRollSavingThrow (concentration and death saves excluded). The conditions a save is about come from
 *    the effects its source would apply: the save activity of the message (`system.activity`, or the midi-qol
 *    workflow's activity), else the item's save activities, else the item's own effects. An effect's conditions are
 *    its `statuses` (plus a `StatusEffect` change naming a condition id, as DAE / midi-qol write it). A save from a
 *    Repeat Saves prompt is about the effect it would end.
 *  - The roller's sources: owned items by identifier (physical items only while equipped and, if required,
 *    attuned), effects on the creature whose source item has a listed identifier (Antitoxin, Protection from Poison,
 *    Aura of Purity, Countercharm), and the actor flags `flags.niks-dnd5e-tweaks.conditionSaveAdvantage` /
 *    `conditionSaveDisadvantage` (comma-separated condition ids) for homebrew. Recognition is by identifier, with
 *    English names as fallback for monster statblocks without one.
 *  - Advantage and Disadvantage go through `addRollModes`; dnd5e cancels the two out.
 *  - midi-qol save requests go through the same hook; midi-qol has no rule for these traits.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getMidiWorkflow } from "../../utils/module-compat.js";
import { addRollModes } from "../../utils/attack-context.js";
import { parseListValue } from "../../utils/list-value.js";
import { resolveSaveSource } from "./magic-resistance.js";
import { registerRecognition } from "../../utils/automation-registry.js";

const ALL_MENTAL = ["charmed", "frightened"];

/**
 * Known sources keyed by identifier.
 * conditions: condition ids; mode: "advantage" (default) or "disadvantage"; applied: also counts as an effect
 * applied to the creature by someone else; names: English name fallbacks; fromTypes: only when the source is a
 * creature of one of these types.
 * @type {Record<string, {conditions: string[], mode?: string, applied?: boolean, owned?: boolean, names?: string[], fromTypes?: string[]}>}
 */
const SOURCES = {
    // Species and origin traits
    "brave": { conditions: ["frightened"], names: ["brave"] },
    "fey-ancestry": { conditions: ["charmed"], names: ["fey ancestry"] },
    "dwarven-resilience": { conditions: ["poisoned"], names: ["dwarven resilience"] },
    "duergar-resilience": { conditions: ["poisoned", "charmed", "paralyzed"], names: ["duergar resilience"] },
    "construct-resilience": { conditions: ["poisoned"] },
    "earthen-resilience": { conditions: ["poisoned"] },
    "mechanical-nature": { conditions: ["paralyzed", "poisoned"] },
    "will-of-the-forsaken": { conditions: ALL_MENTAL },
    "arathi-heritage": { conditions: ["charmed"] },
    // Class features
    "beguiling-twist": { conditions: ALL_MENTAL },
    "psychic-defenses": { conditions: ALL_MENTAL },
    "steel-will": { conditions: ["frightened"] },
    // Monster traits
    "dark-devotion": { conditions: ALL_MENTAL, names: ["dark devotion"] },
    "fiendish-devotion": { conditions: ALL_MENTAL },
    "poison-tolerant": { conditions: ["poisoned"], names: ["poison tolerant"] },
    "multiple-heads": {
        conditions: ["blinded", "charmed", "deafened", "frightened", "stunned", "unconscious"], names: ["multiple heads"]
    },
    "susceptible-to-charm": { conditions: ["charmed"], mode: "disadvantage" },
    // Magic items
    "necklace-of-adaptation": { conditions: ["poisoned"] },
    "periapt-of-health": { conditions: ["poisoned"] },
    "belt-of-dwarvenkind": { conditions: ["poisoned"] },
    // Blessings (World of Warcraft)
    "blessing-of-argent-will": { conditions: ["charmed"], fromTypes: ["fiend", "undead"] },
    "blessing-dragonkin-companions": { conditions: ["frightened"] },
    "blessing-elemental-companion": { conditions: ["exhaustion"] },
    // Applied by someone else's item or spell (as an effect on the creature)
    "antitoxin": { conditions: ["poisoned"], applied: true, owned: false },
    "protection-from-poison": { conditions: ["poisoned"], applied: true, owned: false },
    "aura-of-purity": {
        conditions: ["blinded", "charmed", "deafened", "frightened", "paralyzed", "poisoned", "stunned"], applied: true, owned: false
    },
    "countercharm": { conditions: ALL_MENTAL, applied: true, owned: false }
};

/** English name fallbacks, for statblocks whose traits have no identifier. */
const NAME_FALLBACKS = Object.entries(SOURCES).flatMap(([id, s]) => (s.names ?? []).map(n => [n, id]));

/**
 * Whether a physical item currently grants its benefits (equipped and, if required, attuned).
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isItemActive(item) {
    const system = item.system ?? {};
    if (("equipped" in system) && !system.equipped) return false;
    if ((system.attunement === "required") && !system.attuned) return false;
    return true;
}

/**
 * The listed identifier of an item, by identifier or English name.
 * @param {Item5e} item
 * @returns {string|null}
 */
function _sourceId(item) {
    const identifier = item?.system?.identifier ?? item?.identifier ?? "";
    if (SOURCES[identifier]) return identifier;
    if (item?.type !== "feat") return null;
    const name = (item.name ?? "").trim().toLowerCase();
    return NAME_FALLBACKS.find(([n]) => name === n || name.startsWith(`${n} (`))?.[1] ?? null;
}

/**
 * The item an effect comes from.
 * @param {ActiveEffect5e} effect
 * @returns {Item5e|null}
 */
function _effectItem(effect) {
    if (effect.parent instanceof Item) return effect.parent;
    if (!effect.origin) return null;
    try {
        const origin = fromUuidSync(effect.origin, { strict: false });
        return (origin instanceof Item) ? origin : (origin?.item ?? (origin?.parent instanceof Item ? origin.parent : null));
    } catch {
        return null;
    }
}

/**
 * The roller's condition save profiles.
 * @param {Actor5e} actor
 * @returns {{conditions: Set<string>, mode: string, name: string, fromTypes?: string[]}[]}
 */
function _profiles(actor) {
    const profiles = [];
    for (const [flag, mode] of [["conditionSaveAdvantage", "advantage"], ["conditionSaveDisadvantage", "disadvantage"]]) {
        const value = actor.getFlag?.(MODULE_ID, flag);
        if (value) profiles.push({ conditions: new Set(parseListValue(value).map(c => c.toLowerCase())), mode, name: `flag ${flag}` });
    }
    for (const item of actor.items ?? []) {
        const id = _sourceId(item);
        const source = id ? SOURCES[id] : null;
        if (!source || (source.owned === false) || !_isItemActive(item)) continue;
        profiles.push({ conditions: new Set(source.conditions), mode: source.mode ?? "advantage", name: item.name, fromTypes: source.fromTypes });
    }
    const seen = new Set();
    for (const effect of actor.appliedEffects ?? []) {
        if (effect.parent instanceof Item) continue;
        const item = _effectItem(effect);
        const id = item ? _sourceId(item) : null;
        const source = id ? SOURCES[id] : null;
        if (!source?.applied || seen.has(id)) continue;
        seen.add(id);
        profiles.push({ conditions: new Set(source.conditions), mode: source.mode ?? "advantage", name: effect.name, fromTypes: source.fromTypes });
    }
    return profiles;
}

/**
 * The conditions an effect applies.
 * @param {ActiveEffect5e|object} effect
 * @returns {string[]}
 */
function _effectConditions(effect) {
    if (!effect) return [];
    const ids = new Set(effect.statuses ?? []);
    for (const change of effect.changes ?? []) {
        if (!/(^|\.)StatusEffect$/i.test(change.key ?? "")) continue;
        const value = String(change.value ?? "").toLowerCase().replace(/^.*:\s*/, "").trim();
        if (value) ids.add(value);
    }
    return [...ids].filter(id => (id in (CONFIG.DND5E.conditionTypes ?? {})) || (id === "exhaustion"));
}

/**
 * The effect of an activity's applied-effect entry, synchronously (`entry.effect` is deprecated, and `getEffect()`
 * may return a promise for effects stored by uuid).
 * @param {object} entry  Applied-effect entry of an activity.
 * @param {Item5e} item   The activity's item.
 * @returns {ActiveEffect5e|null}
 */
function _appliedEffect(entry, item) {
    if (!entry) return null;
    if (entry.uuid) {
        try {
            return fromUuidSync(entry.uuid, { strict: false }) ?? null;
        } catch {
            return null;
        }
    }
    return item?.effects?.get(entry._id) ?? null;
}

/**
 * Resolve the activity of a save: the midi-qol workflow's, else the message's.
 * @param {object} config
 * @param {object} message
 * @returns {Activity|null}
 */
function _saveActivity(config, message) {
    const workflow = getMidiWorkflow(config);
    const fromWorkflow = workflow?.saveActivity ?? workflow?.activity;
    if (fromWorkflow?.type === "save") return fromWorkflow;
    const uuid = message?.data?.system?.activity?.uuid;
    if (!uuid) return null;
    try {
        return fromUuidSync(uuid, { strict: false }) ?? null;
    } catch {
        return null;
    }
}

/**
 * The conditions a save is about, and the creature behind its source.
 * @param {object} config
 * @param {object} message
 * @returns {{conditions: Set<string>, sourceActor: Actor5e|null, label: string}|null}
 */
function _saveConditions(config, message) {
    // A Repeat Saves prompt: the effect it would end
    const promptId = message?.data?.flags?.[MODULE_ID]?.repeatSaveRoll?.promptId;
    if (promptId) {
        const state = game.messages?.get(promptId)?.getFlag(MODULE_ID, "repeatSave");
        const effect = state?.effectUuid ? fromUuidSync(state.effectUuid, { strict: false }) : null;
        if (effect) {
            const item = _effectItem(effect);
            return { conditions: new Set(_effectConditions(effect)), sourceActor: item?.actor ?? null, label: effect.name };
        }
    }

    const activity = _saveActivity(config, message);
    const item = activity?.item ?? resolveSaveSource(config, message).item;
    if (!item) return null;
    let effects = [];
    if (activity?.effects?.length) effects = activity.effects.map(e => _appliedEffect(e, item));
    else {
        const saves = (item.system?.activities ?? []).filter(a => a.type === "save");
        effects = saves.flatMap(a => (a.effects ?? []).map(e => _appliedEffect(e, item)));
        if (!effects.length) effects = Array.from(item.effects ?? []).filter(e => !e.transfer);
    }
    const conditions = new Set(effects.flatMap(_effectConditions));
    return { conditions, sourceActor: item.actor ?? null, label: item.name };
}

/**
 * dnd5e.preRollSavingThrow: add the roll modes of the roller's condition save traits.
 * @param {object} config
 * @param {object} _dialog
 * @param {object} message
 */
function _onPreRollSavingThrow(config, _dialog, message) {
    try {
        if (!getSetting("enableConditionSaveAdvantage")) return;
        if (config.isConcentration || config.hookNames?.includes("concentration") || config.hookNames?.includes("deathSave")) return;
        const actor = config.subject;
        if (!actor) return;
        const profiles = _profiles(actor);
        if (!profiles.length) return;
        const save = _saveConditions(config, message);
        if (!save?.conditions.size) return;
        const modes = { advantage: false, disadvantage: false, advantageSource: [], disadvantageSource: [] };
        for (const profile of profiles) {
            const matched = [...save.conditions].filter(c => profile.conditions.has(c));
            if (!matched.length) continue;
            if (profile.fromTypes && !profile.fromTypes.includes(save.sourceActor?.system?.details?.type?.value)) continue;
            modes[profile.mode] = true;
            if (!profile.name.startsWith("flag ")) modes[`${profile.mode}Source`].push(profile.name);
            debug(`Condition Save Advantage | ${actor.name}: ${profile.name} gives ${profile.mode} against ${save.label} (${matched.join(", ")})`);
        }
        addRollModes(config, modes);
    } catch (err) {
        console.error(`${MODULE_ID} | Condition Save Advantage failed`, err);
    }
}

/**
 * Initialize Condition Save Advantage. Called once during the "setup" phase from main.js, after Repeat Saves so
 * a prompt's save is already tagged.
 */
export function initConditionSaveAdvantage() {
    Hooks.on("dnd5e.preRollSavingThrow", _onPreRollSavingThrow);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableConditionSaveAdvantage", item => {
    const id = (item instanceof Item) ? _sourceId(item) : null;
    if (!id) return null;
    return (item.system?.identifier === id) ? { by: "identifier", id } : { by: "name" };
});
