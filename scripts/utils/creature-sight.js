/**
 * Utility: Creature Sight
 * Description: Whether a creature has a condition (respecting immunity) and whether it can see another as far as
 *              conditions and senses go. Shared by Condition Advantage & Disadvantage and Ranged Attacks in
 *              Close Combat.
 *
 * @introduced v14.106.0
 * @updated v14.145.0 (an override lets Combat Marks stop a creature from benefiting from Invisible)
 * @updated v14.180.0 (Umbral Sight hides a creature in darkness, read from the effect of Nik's Vision 5e)
 */
import { convertLength } from "./dnd5e-compat.js";

/**
 * Whether an actor has a status and isn't immune to it.
 * @param {Actor5e|null} actor
 * @param {string} status
 * @returns {boolean}
 */
export function hasStatus(actor, status) {
    if (!actor?.statuses?.has(status)) return false;
    return !actor.system?.traits?.ci?.value?.has(status);
}

/** @type {((actor: Actor5e) => boolean)|null} */
let _invisibilityOverride = null;

/**
 * Register a check for creatures that can't benefit from Invisible even with the condition (Combat Marks: Faerie
 * Fire, Starry Wisp). Kept here so the shared sight rules don't import a feature.
 * @param {((actor: Actor5e) => boolean)|null} fn
 */
export function setInvisibilityOverride(fn) {
    _invisibilityOverride = (typeof fn === "function") ? fn : null;
}

/**
 * Whether a creature benefits from being Invisible: it has the condition, isn't immune to it, and nothing reveals it.
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
export function benefitsFromInvisible(actor) {
    return hasStatus(actor, "invisible") && !_isRevealed(actor);
}

/**
 * Whether something stops a creature from benefiting from Invisible.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isRevealed(actor) {
    try {
        return Boolean(_invisibilityOverride?.(actor));
    } catch (err) {
        console.error("niks-dnd5e-tweaks | Creature Sight: invisibility override failed", err);
        return false;
    }
}

/**
 * Whether a creature is Invisible to creatures that rely on Darkvision (Umbral Sight, Gloom Stalker). Nik's Vision 5e
 * (14.6.0 or newer) puts an effect with a flag on it while it is entirely in darkness, so light needs no check here.
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
export function isHiddenByUmbralSight(actor) {
    if (!game.modules.get("niks-vision-5e")?.active) return false;
    const hidden = actor?.effects?.some(e => !e.disabled && e.flags?.["niks-vision-5e"]?.umbralSight);
    return Boolean(hidden) && !actor.system?.traits?.ci?.value?.has("invisible") && !_isRevealed(actor);
}

/**
 * Range of a sense in the viewed scene's units: the actor's sense or the token's detection mode, whichever
 * reaches farther.
 * @param {Token} token
 * @param {Actor5e} actor
 * @param {string|null} sense          Key in the actor's `senses.ranges`.
 * @param {string} detectionMode       Detection mode id on the token.
 * @returns {number}
 */
export function senseRange(token, actor, sense, detectionMode) {
    let range = 0;
    const senses = actor?.system?.attributes?.senses;
    const value = sense ? Number(senses?.ranges?.[sense] ?? 0) : 0;
    if (value > 0) {
        const from = senses?.units;
        const to = canvas.scene?.grid?.units;
        range = (from && to && (from !== to) && (to in (CONFIG.DND5E.movementUnits ?? {})))
            ? (convertLength(value, from, to) ?? value) : value;
    }
    const mode = token?.document?.detectionModes?.[detectionMode];
    if (mode?.enabled && (Number(mode.range) > range)) range = Number(mode.range);
    return range;
}

/**
 * Whether a creature can see another as far as conditions and senses go (walls and light are left out).
 * Blindsight sees through Blinded and Invisible; Truesight and See Invisibility see Invisible creatures, each
 * within its range. A creature hidden by Umbral Sight is in darkness, so it takes Blindsight, Truesight, Devil's
 * Sight, or See Invisibility together with Darkvision.
 * @param {Token} viewer
 * @param {Token} subject
 * @param {number} distance  Distance between them in scene units.
 * @returns {boolean}
 */
export function canSee(viewer, subject, distance) {
    const viewerActor = viewer.actor;
    const reaches = range => range + 1e-6 >= distance;
    if (reaches(senseRange(viewer, viewerActor, "blindsight", "blindsight"))) return true;
    if (hasStatus(viewerActor, "blinded")) return false;
    const invisible = benefitsFromInvisible(subject.actor);
    const umbral = isHiddenByUmbralSight(subject.actor);
    if (!invisible && !umbral) return true;
    if (reaches(senseRange(viewer, viewerActor, "truesight", "seeAll"))) return true;
    const seesInvisible = reaches(senseRange(viewer, viewerActor, null, "seeInvisibility"));
    if (invisible && !seesInvisible) return false;
    if (!umbral) return true;
    return reaches(senseRange(viewer, viewerActor, null, "devilsSight"))
        || (seesInvisible && reaches(senseRange(viewer, viewerActor, "darkvision", "basicSight")));
}
