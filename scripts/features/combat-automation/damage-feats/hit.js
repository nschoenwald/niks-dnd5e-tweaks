/**
 * Crusher & Slasher: what a damage roll says about the hit: attacker, feats, creatures hit, critical.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID } from "../../../context.js";
import { isMidiMessage } from "../../../utils/module-compat.js";
import { findItem } from "../../../utils/item-match.js";
import { getAttackD20, getAttackForMessage, getUsageCard } from "../../../utils/attack-lookup.js";
import { projectileFlag } from "../projectile-targeting/index.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

/** The feats and the damage type an attack must deal for them. */
export const FEATS = {
    crusher: { identifiers: ["crusher"], names: /^crusher$/i, type: "bludgeoning" },
    slasher: { identifiers: ["slasher"], names: /^slasher$/i, type: "slashing" }
};

/**
 * @typedef {object} FeatHit
 * @property {Actor5e} attacker
 * @property {Item5e|null} crusher  The attacker's feat, if this hit's damage types use it.
 * @property {Item5e|null} slasher
 * @property {boolean} isCritical
 * @property {{actor: Actor5e, token: TokenDocument|null, name: string}[]} targets
 */

/**
 * The attacker's feat, unless midi-qol's companion module (CAT) automates it with a macro on the item.
 * @param {Actor5e|null} actor
 * @param {"crusher"|"slasher"} id
 * @returns {Item5e|null}
 */
export function findFeat(actor, id) {
    const feat = findItem(actor, FEATS[id], { types: ["feat"] });
    if (!feat) return null;
    const macros = feat.flags?.cat?.macros;
    return (game.modules.get("cat")?.active && macros && !foundry.utils.isEmpty(macros)) ? null : feat;
}

/**
 * The attacker's feats that damage rolls of these types use.
 * @param {Actor5e|null} attacker
 * @param {DamageRoll[]} rolls
 * @returns {{crusher: Item5e|null, slasher: Item5e|null}|null}  Null when there is none.
 */
export function featsFor(attacker, rolls) {
    const deals = type => (rolls ?? []).some(r => (r.options?.type === type) && (r.total > 0));
    const of = id => (deals(FEATS[id].type) ? findFeat(attacker, id) : null);
    const feats = { crusher: of("crusher"), slasher: of("slasher") };
    return (feats.crusher || feats.slasher) ? feats : null;
}

/**
 * Whether the attack roll is known to have missed a creature. Without an AC or an attack roll it counts as a hit.
 * @param {ChatMessage|null} attack
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _missed(attack, actor) {
    const roll = getAttackD20(attack);
    if (!roll || roll.isCritical) return false;
    if (roll.isFumble) return true;
    const descriptor = (attack.system?.targets ?? []).find(t => _resolve(t)?.actor === actor);
    return Number.isFinite(descriptor?.ac) && (roll.total < descriptor.ac);
}

/**
 * The creature behind a chat card's target entry.
 * @param {{token?: string, actor?: string, name?: string}} target
 * @returns {{actor: Actor5e, token: TokenDocument|null, name: string}|null}
 */
function _resolve(target) {
    const token = target.token ? fromUuidSync(target.token, { strict: false }) : null;
    const doc = token?.actor ?? (target.actor ? fromUuidSync(target.actor, { strict: false }) : null);
    const actor = doc?.actor ?? doc;
    return (actor instanceof Actor) ? { actor, token: token ?? null, name: token?.name ?? target.name ?? actor.name } : null;
}

/**
 * The attack card of a damage card. Rays and beams share a usage card: each damage card names its own attack.
 * @param {ChatMessage} message
 * @returns {ChatMessage|null}
 */
export function attackOf(message) {
    const projectile = projectileFlag(message);
    return projectile ? (game.messages.get(projectile.attack) ?? null) : (getAttackForMessage(message) ?? null);
}

/**
 * Read the hit from a damage card of an attack, or null when neither feat applies. midi-qol's cards are left to its
 * workflow hook.
 * @param {ChatMessage} message
 * @returns {FeatHit|null}
 */
export function readHit(message) {
    if ((message?.type !== "damage") || isMidiMessage(message)) return null;
    const activityType = message.system?.activity?.type ?? message.getAssociatedActivity?.()?.type;
    if (activityType !== "attack") return null;
    const attacker = message.getAssociatedActor?.() ?? null;
    const feats = featsFor(attacker, message.rolls);
    if (!feats) return null;

    const attack = attackOf(message);
    const own = message.system?.targets;
    const entries = (own?.length ? own : getUsageCard(message)?.system?.targets) ?? [];
    const targets = Array.from(entries, _resolve).filter(t => t && (t.actor !== attacker) && !_missed(attack, t.actor));
    // Also damage rolled as a critical by hand, e.g. against a Paralyzed creature
    const switched = message.flags?.[MODULE_ID]?.retroCritical;
    const isCritical = switched ? Boolean(switched.isCritical)
        : Boolean(getAttackD20(attack)?.isCritical || message.rolls.some(r => r.isCritical));
    return { attacker, ...feats, isCritical, targets };
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableDamageFeats", itemRecognizer(Object.values(FEATS), { types: ["feat"] }));
