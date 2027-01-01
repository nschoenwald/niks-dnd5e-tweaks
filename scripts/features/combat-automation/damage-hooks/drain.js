/**
 * Damage Hooks: Hit Point Maximum Reduction and Lifesteal.
 *
 * Both are worked out in `dnd5e.preApplyDamage`, where the actor update is still open.
 *
 * The maximum reduction is an Active Effect on the creature (one for all sources, flag `maxHpDrain` with the
 * sources' names and the total), subtracting from `system.attributes.hp.tempmax` and ending on a Long Rest (dnd5e's `longRest`
 * expiry). Greater Restoration ends it by deleting the effect. Current Hit Points are lowered to the new maximum in
 * the damage update itself: dnd5e only caps the displayed value, so a stored value above the maximum would come back
 * when the effect ends. The effect is created once the damage is saved (`dnd5e.applyDamage`); applications to the
 * same creature are queued, so two quick drains grow one effect.
 *
 * The attacker's healing isn't applied: once the damage is saved a healing roll targeting the attacker is prompted
 * or posted (rolls.js).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { attackInfo, drainRule, lifestealRule, saveOutcome, typedDamage, whisperTargets } from "./source.js";
import { postRoll } from "./rolls.js";

const VALUE = "system.attributes.hp.value";
const TEMP = "system.attributes.hp.temp";
const TEMPMAX = "system.attributes.hp.tempmax";
const EFFECT_FLAG = "maxHpDrain";

/** Pending effect writes per creature uuid, so quick drains grow one effect. */
const _queues = new Map();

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
        await _queue(actor, () => _addDrainEffect(actor, source.item, result.drained));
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

/**
 * Run effect writes for one creature one after another.
 * @param {Actor5e} actor
 * @param {() => Promise<void>} fn
 * @returns {Promise<void>}
 */
function _queue(actor, fn) {
    const previous = _queues.get(actor.uuid) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(fn);
    _queues.set(actor.uuid, next);
    next.finally(() => {
        if (_queues.get(actor.uuid) === next) _queues.delete(actor.uuid);
    }).catch(() => {});
    return next;
}

/**
 * Names of the sources of a maximum reduction effect.
 * @param {ActiveEffect} effect
 * @returns {string[]}
 */
function _sourceNames(effect) {
    const flag = effect.getFlag(MODULE_ID, EFFECT_FLAG);
    if (Array.isArray(flag?.names)) return flag.names;
    // Effects from before 14.181.0 only have the source in their name: "HP Max. -7 (Life Drain)"
    const name = effect.name.match(/\((.+)\)$/)?.[1];
    return name ? [name] : [];
}

/**
 * Data of a maximum reduction effect.
 * @param {string[]} names  The sources' names.
 * @param {number} total
 * @returns {object}
 */
function _effectChanges(names, total) {
    return {
        name: game.i18n.format("ND5T.DamageHooks.EffectName", { source: names.join(", "), n: total }),
        description: `<p>${foundry.utils.escapeHTML(game.i18n.format("ND5T.DamageHooks.EffectDescription", { n: total }))}</p>`,
        system: { changes: [{ key: TEMPMAX, type: "add", value: String(-total), priority: 20 }] },
        [`flags.${MODULE_ID}.${EFFECT_FLAG}`]: { names, total }
    };
}

/**
 * Add a drain to the creature's maximum reduction effect, whatever the source, or create the effect. Several effects
 * (from before 14.181.0) become one. Effects that were turned off stay as they are.
 * @param {Actor5e} actor
 * @param {Item5e} item
 * @param {number} amount
 */
async function _addDrainEffect(actor, item, amount) {
    const existing = actor.effects.filter(e => !e.disabled && e.getFlag(MODULE_ID, EFFECT_FLAG));
    if (existing.length) {
        const total = existing.reduce((sum, e) => sum + (Number(e.getFlag(MODULE_ID, EFFECT_FLAG).total) || 0), amount);
        const names = [...new Set([...existing.flatMap(_sourceNames), item.name])];
        const [kept, ...rest] = existing;
        const operations = [{
            action: "update", documentName: "ActiveEffect", parent: actor,
            updates: [{ _id: kept.id, ..._effectChanges(names, total) }]
        }];
        if (rest.length) {
            operations.push({ action: "delete", documentName: "ActiveEffect", parent: actor, ids: rest.map(e => e.id) });
        }
        await foundry.documents.modifyBatch(operations);
        return;
    }
    const data = foundry.utils.expandObject(_effectChanges([item.name], amount));
    await actor.createEmbeddedDocuments("ActiveEffect", [{
        ...data,
        img: item.img,
        origin: item.uuid,
        transfer: false,
        disabled: false,
        duration: { expiry: "longRest" },
        showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS,
        system: { ...data.system, origin: { item: item.uuid } }
    }]);
}
