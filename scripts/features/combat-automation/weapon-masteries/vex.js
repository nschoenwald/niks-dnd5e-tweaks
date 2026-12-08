/**
 * Weapon Mastery Automation: Vex: the marker effect, Advantage on the next attack, and removing Sap after an attack.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug, isFeatureActive } from "../../../context.js";
import { getMidiWorkflow } from "../../../utils/module-compat.js";
import { singleAttackTarget, addRollModes } from "../../../utils/attack-context.js";
import { DEFAULT_VEX_ICON, pendingVexUse, safeDeleteEffect, normalizeIcon } from "./effects.js";

/**
 * Whether midi-qol's own weapon mastery automation (a CAT macro, `flags.cat.macros` "weapon-mastery" on one of the
 * actor's items) handles this actor's masteries. It does Sap, Slow, Topple and Vex itself, so ours stands down for
 * that actor.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
export function catHandlesMasteries(actor) {
    if (!game.modules.get("cat")?.active || !actor?.items) return false;
    return actor.items.some(item => {
        const macros = item.flags?.cat?.macros;
        if (!macros) return false;
        try {
            return JSON.stringify(macros).includes("weapon-mastery");
        } catch {
            return false;
        }
    });
}

/**
 * The attacker's active Vex effects, optionally only those against one creature (its token or actor uuid).
 * @param {Actor5e} attacker
 * @param {TokenDocument|null} [targetToken=null]
 * @returns {ActiveEffect[]}
 */
function _vexEffects(attacker, targetToken = null) {
    return (attacker?.effects ?? []).filter(e => {
        const flags = e.flags?.[MODULE_ID];
        if (flags?.mastery !== "vex" || !e.active || e.duration?.expired) return false;
        if (!targetToken) return true;
        return (flags.vexTarget === targetToken.uuid)
            || Boolean(flags.vexTargetActor && (flags.vexTargetActor === targetToken.actor?.uuid));
    });
}

/**
 * Give the attacker Vex against a creature: Advantage on its next attack roll against it before the end of the
 * attacker's next turn. A new hit on the same creature replaces the old effect.
 * dnd5e's "targetEnd" pseudo expiry ends the effect at the end of its own actor's (the attacker's) turn, skipping
 * the turn it was created on, which is "the end of your next turn". Out of combat it ends when game time advances.
 * @param {Actor5e} attacker
 * @param {TokenDocument} targetToken
 * @param {Item5e} [weapon]
 */
export async function applyVexEffect(attacker, targetToken, weapon) {
    if (!attacker || !targetToken?.actor) return;
    if (!attacker.isOwner) {
        debug(`Weapon Mastery | Can't give ${attacker.name} Vex: not the owner`);
        return;
    }
    if (catHandlesMasteries(attacker)) {
        debug(`Weapon Mastery | midi-qol's weapon mastery automation handles Vex for ${attacker.name}`);
        return;
    }

    const old = _vexEffects(attacker, targetToken);
    if (old.length) await attacker.deleteEmbeddedDocuments("ActiveEffect", old.map(e => e.id)).catch(() => null);

    const name = targetToken.name ?? targetToken.actor.name;
    const label = game.i18n.has("ND5T.WeaponMastery.Vex.EffectName")
        ? game.i18n.format("ND5T.WeaponMastery.Vex.EffectName", { name })
        : `Vex: ${name}`;
    const effectData = {
        name: label,
        img: normalizeIcon(getSetting("masteryVexIcon") || DEFAULT_VEX_ICON, DEFAULT_VEX_ICON),
        origin: weapon?.uuid ?? attacker.uuid,
        description: `<p>Advantage on the next attack roll against ${foundry.utils.escapeHTML?.(name) ?? name} before the end of your next turn.</p>`,
        flags: {
            [MODULE_ID]: {
                mastery: "vex",
                vexTarget: targetToken.uuid,
                vexTargetActor: targetToken.actor.uuid,
                sourceActorUuid: attacker.uuid
            },
            dnd5e: { rules: "vex" }
        },
        duration: { expiry: "targetEnd" },
        showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS
    };
    await ActiveEffect.createDocuments([effectData], { parent: attacker });
    debug(`Weapon Mastery | ✓ ${attacker.name} has Vex against ${name}`);
}

/**
 * Resolve a target entry (dnd5e message target, midi-qol token or uuid) to its token document.
 * @param {object|Token|TokenDocument|string} target
 * @returns {TokenDocument|null}
 */
export function targetTokenDoc(target) {
    if (!target) return null;
    const uuid = (typeof target === "string") ? target : (target.token ?? target.document?.uuid ?? target.uuid ?? null);
    if (target.document?.actor) return target.document;
    if (target.actor && (target.documentName === "Token")) return target;
    if (typeof uuid !== "string") return null;
    const doc = fromUuidSync(uuid, { strict: false });
    return (doc?.documentName === "Token") ? doc : null;
}

/**
 * dnd5e.preRollAttack: Advantage when the attacker has Vex against the attack's single target. The effect is
 * removed once the attack is rolled (dnd5e.rollAttack), whether it hits or misses.
 * @param {object} config
 */
export function onPreRollAttackVex(config) {
    try {
        if (!isFeatureActive("enableWeaponMasteries")) return;
        const attacker = config?.subject?.actor;
        if (!attacker) return;
        const target = singleAttackTarget(getMidiWorkflow(config));
        if (!target?.document) return;
        const effects = _vexEffects(attacker, target.document);
        if (!effects.length) return;
        addRollModes(config, { advantage: true, source: effects[0]?.name });
        pendingVexUse.set(attacker.uuid, effects.map(e => e.id));
        debug(`Weapon Mastery | Vex: Advantage for ${attacker.name} against ${target.name}`);
    } catch (err) {
        console.error("Weapon Mastery | Vex preRollAttack failed:", err);
    }
}

/**
 * Remove the Vex effects that gave the attacker's attack roll Advantage.
 * @param {Actor5e} attacker
 */
export async function consumeVex(attacker) {
    const ids = pendingVexUse.get(attacker?.uuid);
    if (!ids?.length) return;
    pendingVexUse.delete(attacker.uuid);
    for (const id of ids) {
        const effect = attacker.effects.get(id);
        if (effect) await safeDeleteEffect(effect, attacker);
    }
    debug(`Weapon Mastery | Vex used by ${attacker.name}`);
}

/**
 * Remove any Sap effects from an actor after they have made an attack roll.
 * @param {Actor5e} actor
 */
export async function removeSapFromActor(actor) {
    if (!actor) return;
    const sapEffects = actor.effects.filter(e => {
        if (e.flags?.[MODULE_ID]?.mastery === "sap") return true;
        const nameLower = (e.name || "").toLowerCase();
        return nameLower === "sapped (weapon mastery)" || nameLower === "sapped" || nameLower === "sap" || nameLower === "weapon mastery: sap";
    });
    if (!sapEffects.length) return;

    debug(`Weapon Mastery | Sapped creature ${actor.name} rolled an attack; removing ${sapEffects.length} Sap effect(s)`);
    for (const sapEffect of sapEffects) {
        await safeDeleteEffect(sapEffect, actor);
    }
}
