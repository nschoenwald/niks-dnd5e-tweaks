/**
 * Utility: Allies
 * Description: Who counts as an ally of an attacker, and whether one stands next to a target ("an ally within 5 feet
 *              of the target who isn't Incapacitated"). Shared by Sneak Attack (Conditional Damage Bonuses) and
 *              Pack Tactics.
 *
 * @introduced v14.145.0
 */
import { areTokensWithin } from "./token-distance.js";

/**
 * Side used to decide whether two tokens are allies. Player characters and player-owned actors always count
 * as friendly, regardless of token disposition (same rule as Template Targeting).
 * @param {TokenDocument} tokenDoc
 * @returns {number|null}
 */
export function allySide(tokenDoc) {
    const actor = tokenDoc?.actor;
    if (actor?.type === "character" || actor?.hasPlayerOwner) return CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    return tokenDoc?.disposition ?? null;
}

/**
 * Side of an actor without a token: player characters are friendly, others use their prototype token.
 * @param {Actor5e} actor
 * @returns {number|null}
 */
export function actorSide(actor) {
    if (actor?.type === "character" || actor?.hasPlayerOwner) return CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    return actor?.prototypeToken?.disposition ?? null;
}

/**
 * Whether a token stands for a creature that counts for positioning: a character or NPC that is visible on the
 * scene and not dead.
 * @param {TokenDocument} tokenDoc
 * @returns {boolean}
 */
export function isPresentCreature(tokenDoc) {
    const actor = tokenDoc?.actor;
    if (!actor || tokenDoc.hidden) return false;
    if (actor.type !== "character" && actor.type !== "npc") return false;
    return !actor.statuses?.has("dead");
}

/**
 * Whether a creature can't help an ally: Incapacitated (dnd5e adds that status for Unconscious, Paralyzed,
 * Petrified and Stunned too), defeated, or at 0 Hit Points.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
export function isIncapacitated(actor) {
    if (actor.statuses?.has("incapacitated") || actor.statuses?.has(CONFIG.specialStatusEffects?.DEFEATED)) return true;
    const hp = actor.system?.attributes?.hp;
    return Boolean(hp?.max > 0 && hp.value <= 0);
}

/**
 * Whether an ally of the attacker who isn't Incapacitated is within the given distance of one of the targets.
 * @param {Actor5e} actor            The attacking actor.
 * @param {Token|null} attacker      The attacker's token, if any (without one, the actor's side is used).
 * @param {Token[]} targets          Target tokens on the viewed scene.
 * @param {number} [feet=5]
 * @returns {boolean|null}           null when the attacker's side can't be told.
 */
export function hasAllyNear(actor, attacker, targets, feet = 5) {
    const side = attacker?.document ? allySide(attacker.document) : actorSide(actor);
    if (side === null || side === CONST.TOKEN_DISPOSITIONS.SECRET) return null;
    const targetSet = new Set(targets);
    const isAlly = t => t !== attacker
        && !targetSet.has(t)
        && t.actor !== actor
        && isPresentCreature(t.document)
        && t.document.disposition !== CONST.TOKEN_DISPOSITIONS.SECRET
        && allySide(t.document) === side
        && !isIncapacitated(t.actor);
    const allies = (canvas.tokens?.placeables ?? []).filter(isAlly);
    return targets.some(target => allies.some(ally => areTokensWithin(ally, target, feet)));
}
