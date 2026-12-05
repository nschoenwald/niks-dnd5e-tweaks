/**
 * Damage Hooks: Hit Point Maximum Reduction and Lifesteal.
 *
 * Both are worked out in `dnd5e.preApplyDamage`, where the actor update is still open: the maximum reduction goes
 * into the same update (`hp.tempmax`, which dnd5e resets on a Long Rest), so the damage and the reduction land
 * together and undoing the damage from midi-qol's card restores both. The attacker's healing isn't applied: once the
 * damage is saved (`dnd5e.applyDamage`) a healing roll targeting the attacker is prompted or posted (rolls.js).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { attackInfo, drainRule, lifestealRule, saveOutcome, typedDamage, whisperTargets } from "./source.js";
import { postRoll } from "./rolls.js";

const VALUE = "system.attributes.hp.value";
const TEMP = "system.attributes.hp.temp";
const TEMPMAX = "system.attributes.hp.tempmax";

/**
 * Hit Points and Temporary Hit Points an update takes away.
 * @param {Actor5e} actor
 * @param {object} updates
 * @returns {number}
 */
export function hitPointsLost(actor, updates) {
    const hp = actor.system.attributes.hp;
    const value = updates[VALUE] ?? hp.value;
    const temp = updates[TEMP] ?? hp.temp;
    return Math.max(0, (Number(hp.value) || 0) - value) + Math.max(0, (Number(hp.temp) || 0) - temp);
}

/**
 * dnd5e.preApplyDamage part: lower the maximum in the update and work out the attacker's healing.
 * @param {Actor5e} actor
 * @param {object} updates
 * @param {object} options
 * @param {object} source  From damageSource.
 * @returns {{drained: number, heal: number, temp: boolean}|null}  What to report and do after the update.
 */
export function prepareDrain(actor, updates, options, source) {
    const drainOn = getSetting("enableMaxHpReduction");
    const stealOn = getSetting("enableLifesteal");
    if (!drainOn && !stealOn) return null;
    const drain = drainRule(source.item, source.activity);
    const steal = stealOn ? lifestealRule(source.item, source.activity) : null;
    if (!(drainOn && drain) && !steal) return null;

    const taken = hitPointsLost(actor, updates);
    if (!taken) return null;
    const attack = attackInfo(source, actor, options);
    if (attack?.isMiss) return null;
    const saved = saveOutcome(source, actor, options) === "success";

    // The reduction the rule calls for (also needed for healing "equal to that amount" with the reduction off)
    let drainAmount = 0;
    if (drain && !(drain.failOnly && saved)) {
        drainAmount = drain.type ? typedDamage(actor, options, drain.type, taken, source) : taken;
    }

    const result = { drained: 0, heal: 0, temp: false };
    if (drainOn && (drainAmount > 0)) {
        const hp = actor.system.attributes.hp;
        const sourceTempmax = Number(actor.system._source.attributes?.hp?.tempmax) || 0;
        const tempmax = updates[TEMPMAX] ?? sourceTempmax;
        const maxAfterUpdate = (Number(hp.effectiveMax) || 0) + (tempmax - sourceTempmax);
        const allowed = Math.max(0, Math.min(drainAmount, maxAfterUpdate - (drain.minimum ?? 0)));
        if (allowed > 0) {
            updates[TEMPMAX] = tempmax - allowed;
            updates[VALUE] = Math.max(0, Math.min(updates[VALUE] ?? hp.value, maxAfterUpdate - allowed));
            result.drained = allowed;
        }
    }

    if (steal && source.attacker && (source.attacker !== actor)) {
        const type = actor.system.details?.type?.value ?? "";
        const excluded = (steal.exclude ?? []).includes(type);
        if (!excluded && !(steal.critOnly && !attack?.isCritical)) {
            let base;
            if (steal.fromDrain) base = drainAmount;
            else base = steal.type ? typedDamage(actor, options, steal.type, taken, source) : taken;
            result.heal = steal.half ? Math.floor(base / 2) : base;
            result.temp = Boolean(steal.temp);
        }
    }
    if (!result.drained && !result.heal) return null;
    debug(`Damage Hooks | ${source.item.name} → ${actor.name}: maximum −${result.drained}, attacker +${result.heal}`);
    return result;
}

/**
 * dnd5e.applyDamage part: post the maximum reduction and the attacker's healing roll.
 * @param {Actor5e} actor   The damaged creature.
 * @param {object} result   From prepareDrain.
 * @param {object} source   From damageSource.
 */
export async function finishDrain(actor, result, source) {
    const attacker = source.attacker;
    if (result.drained > 0) {
        const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
        await ChatMessage.implementation.create({
            speaker: ChatMessage.implementation.getSpeaker({ actor: attacker ?? actor }),
            whisper: whisperTargets(actor, attacker),
            content: `<div class="nd5t-damage-hooks-card"><p><strong>${esc(source.item.name)}</strong></p><p>${
                game.i18n.format("ND5T.DamageHooks.Drained", { name: esc(actor.name), n: result.drained })}</p></div>`,
            flags: { [MODULE_ID]: { damageHooksCard: true } }
        });
    }
    if ((result.heal > 0) && attacker) {
        await postRoll({
            kind: "lifesteal", formula: String(result.heal), type: result.temp ? "temphp" : "healing",
            roller: attacker, target: attacker, label: source.item.name
        });
    }
}
