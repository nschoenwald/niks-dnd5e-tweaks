/**
 * Weapon Mastery Automation: Building, applying and removing the Sap and Slow effects.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug } from "../../../context.js";
import { canUseWeaponMasteries } from "../../../utils/module-compat.js";
import { emitToActiveGM } from "../../../utils/socket-router.js";
import { catHandlesMasteries } from "./vex.js";

const DEFAULT_SAP_ICON = "icons/skills/melee/sword-damaged-broken-glow-red.webp";
const DEFAULT_SLOW_ICON = "icons/creatures/invertebrates/snail-movement-green.webp";
export const DEFAULT_VEX_ICON = "icons/magic/control/fear-fright-mask-yellow.webp";

/** Vex effects that gave an attack Advantage, removed once that attack is rolled: actor uuid → effect ids. */
export const pendingVexUse = new Map();

const _pendingDeletions = new Set();

/** "<attack or usage message id>:<target actor uuid>" pairs Topple was already triggered for on this client. */
export const toppleTriggered = new Set();

/**
 * Safely delete an ActiveEffect document, guarding against concurrent duplicate deletions
 * and suppressing errors if the effect was already deleted.
 * @param {ActiveEffect} effect
 * @param {Actor5e} actor
 */
export async function safeDeleteEffect(effect, actor) {
    if (!effect || effect._destroyed) return;
    const effectId = effect.id;
    if (_pendingDeletions.has(effectId)) return;
    _pendingDeletions.add(effectId);

    try {
        if (actor?.isOwner) {
            if (actor.effects?.has(effectId)) {
                await effect.delete();
            }
        } else if (actor) {
            emitToActiveGM({
                action: "removeWeaponMasteryEffect",
                targetActorUuid: actor.uuid,
                effectId: effectId
            }, { notify: "ND5T.NoGMConnected" });
        }
    } catch (err) {
        if (!err?.message?.includes("does not exist")) {
            console.error("Weapon Mastery | Error deleting effect:", err);
        }
    } finally {
        setTimeout(() => _pendingDeletions.delete(effectId), 1500);
    }
}

/**
 * Normalize an icon path by stripping any leading slash.
 * @param {string} [path]
 * @param {string} fallback
 * @returns {string}
 */
export function normalizeIcon(path, fallback) {
    if (!path || typeof path !== "string") return fallback;
    return path.startsWith("/") ? path.slice(1) : path;
}

/**
 * Check whether an actor has mastery with a specific weapon and mastery property.
 * Player characters, and NPCs with masteries from Nik's NPC Weapon Masteries.
 *
 * @param {Actor5e} actor
 * @param {Item5e} weapon
 * @param {string} masteryName
 * @returns {boolean}
 */
export function actorHasMastery(actor, weapon, masteryName) {
    if (!actor || !weapon) return false;

    if (!canUseWeaponMasteries(actor)) return false;

    // 1. If weapon.system.masteryOptions is populated by DnD5e, check it
    // DnD5e validates base item mastery and includes applicable bonus masteries here.
    const masteryOptions = weapon.system?.masteryOptions;
    if (Array.isArray(masteryOptions) && masteryOptions.some(m => m.value === masteryName)) {
        return true;
    }

    // 2. Check actor's weaponProf mastery trait (Set of base item identifiers)
    const baseItem = weapon.system?.type?.baseItem;
    const masteryValues = actor.system?.traits?.weaponProf?.mastery?.value;
    if (baseItem && masteryValues instanceof Set && masteryValues.has(baseItem)) {
        if (weapon.system?.mastery === masteryName) return true;
    }

    return false;
}

/**
 * The Sap or Slow effect an attacker's weapon puts on its target. Built by whoever creates it, so the active GM
 * never creates effect data sent over the socket.
 * @param {"sap"|"slow"} mastery
 * @param {Actor5e} attackerActor
 * @param {Item5e} [weapon]
 * @returns {object}
 */
function _buildMasteryEffectData(mastery, attackerActor, weapon) {
    const sapIconSetting = getSetting("masterySapIcon") || DEFAULT_SAP_ICON;
    const slowIconSetting = getSetting("masterySlowIcon") || DEFAULT_SLOW_ICON;

    const icon = mastery === "sap"
        ? normalizeIcon(sapIconSetting, DEFAULT_SAP_ICON)
        : normalizeIcon(slowIconSetting, DEFAULT_SLOW_ICON);

    const label = mastery === "sap" ? "Sapped (Weapon Mastery)" : "Slowed (Weapon Mastery)";

    const effectData = {
        name: label,
        img: icon,
        origin: weapon?.uuid ?? attackerActor.uuid,
        // dnd5e's getSourceActor() reads system.origin first: the attacker, whose next turn start ends the effect
        system: {
            origin: { actor: attackerActor.uuid, ...(weapon?.uuid ? { item: weapon.uuid } : {}) }
        },
        flags: {
            [MODULE_ID]: {
                mastery,
                sourceActorUuid: attackerActor.uuid
            },
            dnd5e: {
                rules: mastery
            }
        },
        // dnd5e pseudo expiry: start of the source's next turn (skipping the turn it was applied on). Core fills
        // `start` with the current combat, round and turn on creation.
        duration: {
            expiry: "sourceStart"
        },
        showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS
    };

    if (mastery === "sap") {
        effectData.system.changes = [
            {
                key: "system.rolls.attack.mode",
                type: "add",
                value: "-1",
                priority: 20
            }
        ];
        effectData.description = "<p>The creature has Disadvantage on its next attack roll before the start of the attacker's next turn.</p>";
    } else if (mastery === "slow") {
        // Native DnD5e 6.x movement bonus applies to all speeds > 0 without negative speeds on inactive modes
        effectData.system.changes = [
            {
                key: "system.attributes.movement.bonus",
                type: "add",
                value: "-10",
                priority: 20
            }
        ];
        effectData.description = "<p>Speed is reduced by 10 feet until the start of the attacker's next turn.</p>";
    }

    return effectData;
}

/**
 * Apply a weapon mastery ActiveEffect (Sap or Slow) to a target actor.
 * Prevents duplicates so a creature is never sapped or slowed more than once simultaneously.
 *
 * @param {"sap"|"slow"} mastery
 * @param {Actor5e} targetActor
 * @param {Actor5e} attackerActor
 * @param {Item5e} [weapon]
 */
export async function applyMasteryEffect(mastery, targetActor, attackerActor, weapon) {
    if (!targetActor || !attackerActor) return;
    if (catHandlesMasteries(attackerActor)) {
        debug(`Weapon Mastery | midi-qol's weapon mastery automation handles ${mastery} for ${attackerActor.name}`);
        return;
    }

    // Check if target actor already has an active effect for this mastery (prevent duplicates)
    // Expired effects stay on the actor (marked expired, inactive) until dnd5e cleans them up, so skip them
    const existing = targetActor.effects.find(e => {
        if (!e.active || e.duration?.expired) return false;
        if (e.flags?.[MODULE_ID]?.mastery === mastery) return true;
        if (e.flags?.dnd5e?.rules === mastery) return true;
        const nameLower = (e.name || "").toLowerCase();
        if (mastery === "sap") {
            return nameLower === "sapped (weapon mastery)" || nameLower === "sapped" || nameLower === "sap" || nameLower === "weapon mastery: sap";
        }
        if (mastery === "slow") {
            return nameLower === "slowed (weapon mastery)" || nameLower === "slowed" || nameLower === "slow" || nameLower === "weapon mastery: slow";
        }
        return false;
    });

    if (existing) {
        debug(`Weapon Mastery | ${mastery.toUpperCase()} already present on ${targetActor.name}, skipping duplicate`);
        return;
    }

    const effectData = _buildMasteryEffectData(mastery, attackerActor, weapon);

    if (targetActor.isOwner) {
        await ActiveEffect.createDocuments([effectData], { parent: targetActor });
        debug(`Weapon Mastery | ✓ Created ${mastery.toUpperCase()} effect on ${targetActor.name}`);
    } else {
        debug(`Weapon Mastery | Emitting socket to create ${mastery.toUpperCase()} on ${targetActor.name}`);
        emitToActiveGM({
            action: "applyWeaponMasteryEffect",
            targetActorUuid: targetActor.uuid,
            mastery,
            attackerActorUuid: attackerActor.uuid,
            weaponUuid: weapon?.uuid ?? null
        }, { notify: "ND5T.NoGMConnected" });
    }
}

/* -------------------------------------------- */
/*  Vex                                         */
/* -------------------------------------------- */
