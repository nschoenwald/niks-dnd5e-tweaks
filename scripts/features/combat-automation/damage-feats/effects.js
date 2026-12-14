/**
 * Crusher & Slasher: the effects put on the creature that was hit.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * They end at the start of the attacker's next turn (dnd5e's "sourceStart", like Sap and Slow).
 */
import { MODULE_ID, debug } from "../../../context.js";
import { matchesEffect } from "../../../utils/item-match.js";
import { deleteEffects } from "../../../utils/effect-deletion.js";
import { emitToActiveGM } from "../../../utils/socket-router.js";

const FLAG = "damageFeat";

/**
 * - `hamstring` (Slasher): Speed −10 ft, on every speed the creature has.
 * - `slashed` (Slasher, critical hit): Disadvantage on attack rolls.
 * - `crushed` (Crusher, critical hit): attack rolls against the creature have Advantage. dnd5e has no effect change
 *   for that, so Combat Marks reads it through its flag.
 */
export const EFFECTS = {
    hamstring: {
        feat: "slasher", label: "Hamstring", img: "icons/skills/wounds/injury-triple-slash-bleed.webp",
        change: { key: "system.attributes.movement.bonus", value: "-10" }
    },
    slashed: {
        feat: "slasher", label: "Slashed", img: "icons/skills/wounds/injury-pain-body-orange.webp",
        change: { key: "system.rolls.attack.mode", value: "-1" }
    },
    crushed: {
        feat: "crusher", label: "Crushed", img: "icons/skills/wounds/bone-broken-marrow-red.webp",
        flags: { combatMark: "crusher" }
    }
};

/**
 * Whether a creature already has one of the effects: ours, or for Slasher's Speed reduction the feat's own "Slashed"
 * effect put on it by hand.
 * @param {Actor5e} target
 * @param {string} kind
 * @returns {boolean}
 */
function _has(target, kind) {
    return target.effects.some(e => {
        if (!e.active || e.duration?.expired) return false;
        const own = e.flags?.[MODULE_ID]?.[FLAG];
        if (own) return own === kind;
        return (kind === "hamstring") && matchesEffect(e, { identifiers: ["slasher"] });
    });
}

/**
 * Put an effect on a creature, through the active GM when the user doesn't own it. Not twice on the same creature:
 * effects of the same name don't add up.
 * @param {string} kind  Key of `EFFECTS`.
 * @param {Actor5e} target
 * @param {Actor5e} attacker
 * @param {Item5e} feat
 * @param {string|null} [messageId]  The damage card of the hit.
 * @returns {Promise<boolean>}  False when the creature already has it, or no GM is connected.
 */
export async function applyFeatEffect(kind, target, attacker, feat, messageId = null) {
    if (_has(target, kind)) return false;
    if (!target.isOwner) {
        return emitToActiveGM({
            action: "applyDamageFeatEffect", kind, messageId, targetActorUuid: target.uuid, attackerActorUuid: attacker.uuid
        }, { notify: "ND5T.NoGMConnected" });
    }
    const { label, img, change, flags } = EFFECTS[kind];
    const text = key => game.i18n.localize(`ND5T.DamageFeats.${label}.${key}`);
    await ActiveEffect.createDocuments([{
        name: text("Name"),
        img,
        description: `<p>${text("Description")}</p>`,
        origin: feat.uuid,
        // dnd5e's getSourceActor() reads this first: the attacker, whose next turn start ends the effect
        system: {
            origin: { actor: attacker.uuid, item: feat.uuid },
            changes: change ? [{ ...change, type: "add", priority: 20 }] : []
        },
        flags: { [MODULE_ID]: { [FLAG]: kind, damageMessageId: messageId, ...flags } },
        duration: { expiry: "sourceStart" },
        showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS
    }], { parent: target });
    debug(`Crusher & Slasher | ${target.name}: ${label}`);
    return true;
}

/**
 * Remove the critical hit effects a damage card put on creatures.
 * @param {Actor5e[]} targets
 * @param {string} messageId
 */
export async function removeCriticalEffects(targets, messageId) {
    for (const actor of targets) {
        const ids = actor.effects.filter(({ flags }) => ["slashed", "crushed"].includes(flags?.[MODULE_ID]?.[FLAG])
            && (flags[MODULE_ID].damageMessageId === messageId)).map(e => e.id);
        if (ids.length) await deleteEffects(actor, ids);
    }
}

/**
 * deleteCombat: remove effects of the ended combat that no turn start will end any more.
 * @param {Combat} combat
 */
export async function onDeleteCombat(combat) {
    if (!game.user.isActiveGM) return;
    for (const { actor } of combat.combatants ?? []) {
        const ids = actor?.effects.filter(e => e.flags?.[MODULE_ID]?.[FLAG]
            && ((e.start?.combat?.id ?? e.start?.combat) === combat.id)).map(e => e.id);
        if (ids?.length) await deleteEffects(actor, ids);
    }
}
