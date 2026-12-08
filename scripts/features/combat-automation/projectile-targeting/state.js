/**
 * Projectile Targeting: whether the feature is on for this user (shared by the feature's modules and other features).
 */
import { MODULE_ID, isFeatureActive } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";

/** @returns {boolean} The feature is on for this user and midi-qol isn't active. */
export function isActive() {
    return isFeatureActive("enableProjectileTargeting", "clientEnableProjectileTargeting") && !isMidiActive();
}

/**
 * The projectile flag of an attack or damage roll made by Projectile Targeting, or null.
 * `{ card, run, index, attack?, darts?, aggregate? }`
 * @param {ChatMessage|null} message
 * @returns {object|null}
 */
export function projectileFlag(message) {
    return message?.flags?.[MODULE_ID]?.projectile ?? null;
}
