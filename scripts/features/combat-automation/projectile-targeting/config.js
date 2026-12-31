/**
 * Projectile Targeting: which spells, how many projectiles, their range, and the activity that rolls them.
 */
import { MODULE_ID } from "../../../context.js";
import { matchesItem } from "../../../utils/item-match.js";
import { convertLength } from "../../../utils/dnd5e-compat.js";
import { isModernRules } from "../conditional-damage/index.js";
import { registerRecognition, recognizeItem, identifierTitle } from "../../../utils/automation-registry.js";

/**
 * Spells by identifier (English name only as the fallback for copies without one).
 *  - `kind`: "attack" (each click rolls an attack, then damage on a hit) or "darts" (clicks are collected, then
 *    one damage card per target).
 *  - `noun`: lang key part (`ND5T.ProjectileTargeting.Noun.<noun>.one|other`).
 *  - `count({ level, cantripIncrease })`: projectiles for the cast level.
 *  - `distinct`: each creature at most once.
 *  - `land`: feet from a struck creature where the caster may land afterwards (`landing.js`).
 *  - `leap`: the next projectile depends on the last one's damage dice and starts from its target, with this range in
 *    feet (`leap.js`). `count` is then the first one plus every possible leap.
 *  - `applies(item)`: further condition for the item.
 * @type {Array<{id: string, names: RegExp, kind: "attack"|"darts", noun: string, count: Function, distinct?: boolean}>}
 */
export const PROJECTILE_SPELLS = [
    { id: "magic-missile", names: /^magic missile$/i, kind: "darts", noun: "Dart", count: ({ level }) => 2 + level },
    { id: "scorching-ray", names: /^scorching ray$/i, kind: "attack", noun: "Ray", count: ({ level }) => 1 + level },
    { id: "eldritch-blast", names: /^eldritch blast$/i, kind: "attack", noun: "Beam", count: ({ cantripIncrease }) => 1 + cantripIncrease },
    { id: "spellfire-flare", names: /^spellfire flare$/i, kind: "attack", noun: "Blast", count: ({ level }) => Math.max(1, level) },
    { id: "steel-wind-strike", names: /^steel wind strike$/i, kind: "attack", noun: "Strike", count: () => 5, distinct: true, land: 5 },
    { id: "chromatic-orb", names: /^chromatic orb$/i, kind: "attack", noun: "Orb", count: ({ level }) => 1 + level, distinct: true, leap: 30, applies: hasModernRules }
];

/** Names a projectile can have (lang keys `ND5T.ProjectileTargeting.Noun`). */
export const NOUNS = ["Dart", "Ray", "Beam", "Bolt", "Blast", "Strike", "Orb"];

const MAX_PROJECTILES = 30;

/**
 * The projectiles a homebrew spell was given: its flag `projectileSpell`
 * (`{ kind: "attack"|"darts", noun, count, more: "slot"|"cantrip"|"none", distinct }`). `count` is the number at the
 * spell's own level or, for a cantrip, at character level 1.
 * @param {Item5e} item
 * @returns {object|null}
 */
function customSpec(item) {
    const flag = item.getFlag?.(MODULE_ID, "projectileSpell");
    if (!flag) return null;
    const base = Math.floor(Number(flag.count)) || 1;
    const spellLevel = Number(item.system._source?.level ?? item.system.level) || 0;
    return {
        id: "custom",
        kind: (flag.kind === "darts") ? "darts" : "attack",
        noun: NOUNS.includes(flag.noun) ? flag.noun : "Bolt",
        distinct: Boolean(flag.distinct),
        count: ({ level, cantripIncrease }) => {
            let more = 0;
            if ((flag.more === "slot") && spellLevel) more = Math.max(0, level - spellLevel);
            else if ((flag.more === "cantrip") && !spellLevel) more = cantripIncrease;
            return Math.clamp(base + more, 1, MAX_PROJECTILES);
        }
    };
}

/**
 * Whether an item follows the 2024 rules: its own source rules, else the world's. (The 2014 Chromatic Orb doesn't leap.)
 * @param {Item5e} item
 * @returns {boolean}
 */
function hasModernRules(item) {
    const rules = item.system?.source?.rules;
    return rules ? (String(rules) === "2024") : isModernRules();
}

/**
 * The projectile spell an item is, or null. The homebrew flag comes first, so an official spell can be changed.
 * @param {Item5e|null} item
 * @returns {object|null}
 */
export function projectileSpec(item) {
    if (item?.type !== "spell") return null;
    return customSpec(item) ?? officialSpec(item);
}

/**
 * The official spell an item is, or null.
 * @param {Item5e} item
 * @returns {object|null}
 */
function officialSpec(item) {
    return PROJECTILE_SPELLS.find(spec => matchesItem(item, { identifiers: [spec.id], names: spec.names })
        && (spec.applies?.(item) ?? true)) ?? null;
}

/**
 * The activity that rolls the projectiles: the used one when it has the roll, otherwise another activity of the
 * item that has it and spends no slot (the SRD 2014 Scorching Ray: a "Cast" utility and a separate attack).
 * @param {Activity} activity  The activity that was used (from the scaled item, see `scaledActivity`).
 * @param {object} spec
 * @returns {Activity|null}
 */
export function rollingActivity(activity, spec) {
    const hasRoll = a => (spec.kind === "attack") ? (a?.type === "attack") : Boolean(a?.damage?.parts?.length);
    if (hasRoll(activity)) return activity;
    const others = activity?.item?.system?.activities?.filter?.(a => hasRoll(a)) ?? [];
    return others.find(a => a.consumption?.spellSlot === false) ?? others[0] ?? null;
}

/**
 * The activity of the usage card's item with the card's spell level applied, the way dnd5e's card buttons create it
 * (`ActivityMixin#createActionActivity`: the item cloned with `flags.dnd5e.scaling`).
 * @param {Activity} activity
 * @param {ChatMessage} card
 * @returns {Activity}
 */
export function scaledActivity(activity, card) {
    const scaling = card?.system?.scaling ?? 0;
    if (!scaling) return activity;
    const item = activity.item.clone({ "flags.dnd5e.scaling": scaling }, { keepId: true });
    return item.system.activities.get(activity.id) ?? activity;
}

/**
 * Number of projectiles for a (scaled) activity.
 * @param {Activity} activity
 * @param {object} spec
 * @returns {number}
 */
export function projectileCount(activity, spec) {
    const item = activity.item;
    const level = Number(activity.getRollData?.()?.item?.level ?? item.system.level) || 0;
    const cantripIncrease = (item.system.level === 0) ? (Number(item.system.scalingIncrease) || 0) : 0;
    return Math.max(1, Math.floor(spec.count({ level, cantripIncrease })) || 1);
}

/**
 * The range of an activity in scene units, or null (Self, Touch, unlimited, unknown units).
 * @param {Activity} activity
 * @returns {number|null}
 */
export function projectileRange(activity) {
    const range = activity?.range ?? activity?.item?.system?.range ?? {};
    const value = Number(range.value);
    if (!Number.isFinite(value) || (value <= 0)) return null;
    const units = range.units;
    const sceneUnits = canvas.grid?.units;
    if (!units || !sceneUnits || (units === sceneUnits)) return value;
    if (!(units in (CONFIG.DND5E?.movementUnits ?? {}))) return null;
    return convertLength(value, units, sceneUnits) ?? value;
}

/**
 * Lang label of a spec's projectile noun.
 * @param {object} spec
 * @returns {{one: string, other: string}}
 */
export function nounLabels(spec) {
    return {
        one: game.i18n.localize(`ND5T.ProjectileTargeting.Noun.${spec.noun}.one`),
        other: game.i18n.localize(`ND5T.ProjectileTargeting.Noun.${spec.noun}.other`)
    };
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableProjectileTargeting", item => {
    if (!(item instanceof Item) || (item.type !== "spell")) return null;
    const spec = officialSpec(item);
    if (!spec) return null;
    const level = Number(item.system.level) || 0;
    const count = spec.count({ level, cantripIncrease: 0 });
    const more = level ? ((spec.count({ level: level + 1, cantripIncrease: 0 }) > count) ? "slot" : "none")
        : ((spec.count({ level, cantripIncrease: 1 }) > count) ? "cantrip" : "none");
    return {
        ...recognizeItem(item, { identifiers: [spec.id], names: spec.names }),
        as: identifierTitle(spec.id),
        // Leaps are no number of projectiles; a landing spot or leaps can't be set in the section
        values: spec.leap ? undefined : { kind: spec.kind, noun: spec.noun, count, more, distinct: Boolean(spec.distinct) },
        customizable: !spec.land && !spec.leap
    };
}, { key: "projectileSpell" });
