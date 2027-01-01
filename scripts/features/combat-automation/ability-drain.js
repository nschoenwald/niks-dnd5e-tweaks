/**
 * Feature: Ability Score Drain
 * Description: Effects that lower an ability score (a Shadow's Strength Drain or Draining Swipe) add up in one effect
 *              when they are applied from a chat card again, instead of only the latest one counting.
 *
 * @introduced v14.181.0
 *
 * D&D 5e turns an existing copy of the same effect back on instead of adding a second one, and the Duplicate Applied
 * Effects patch replaces copies from other tokens of the same creature. Both are right for conditions, but lose
 * ability score reductions, which the rules add up.
 *
 * This is a handler of the shared effect tray helper (`utils/effect-tray.js`). It runs after the features that change
 * targets or effects and before the duplicate patch: reductions are taken out of the plan and applied here one after
 * another. The first is applied as D&D 5e does; each further one grows it. Effects are combined when they lower the
 * same abilities and end on the same event, whichever creature or item they come from.
 *
 * Left alone: spells (the same spell doesn't stack with itself), effects with a duration in rounds or time (each has
 * its own end), and effects that do anything besides lowering ability scores. midi-qol applies effects without the
 * tray, so those aren't combined.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { registerEffectTrayHandler, applyEffectsToActor } from "../../utils/effect-tray.js";
import { effectOriginItem } from "../../utils/item-match.js";
import { registerRecognition } from "../../utils/automation-registry.js";

const OWNER = "Ability Score Drain";
const SETTING = "enableAbilityDrain";
const FLAG = "abilityDrain";
const ABILITY_KEY = /^system\.abilities\.(\w+)\.value$/;

/** Pending writes per creature uuid, so quick applications don't overwrite each other's total. */
const _queues = new Map();

/**
 * Register the effect tray handler. Called once during the "setup" phase from main.js.
 */
export function initAbilityDrain() {
    registerEffectTrayHandler({ owner: OWNER, order: 90, prepare: _prepare, after: _after });
}

/**
 * How much an effect lowers each ability score, or null when it isn't a plain ability score reduction.
 * @param {ActiveEffect5e} effect
 * @returns {Record<string, number>|null}  Positive amounts by ability.
 */
export function abilityReductions(effect) {
    const changes = effect.system?.changes ?? [];
    if (!changes.length || effect.statuses?.size || Number.isFinite(effect.duration?.value)) return null;
    const amounts = {};
    for (const { key, type, value } of changes) {
        const ability = key?.match(ABILITY_KEY)?.[1];
        const amount = (type === "add") ? -Number(value) : ((type === "subtract") ? Number(value) : NaN);
        if (!ability || !(amount > 0)) return null;
        amounts[ability] = (amounts[ability] ?? 0) + amount;
    }
    return amounts;
}

/**
 * What two reductions must share to be combined: the abilities and the event that ends them.
 * @param {ActiveEffect5e} effect
 * @returns {string|null}
 */
function _signature(effect) {
    const amounts = abilityReductions(effect);
    if (!amounts || (effectOriginItem(effect)?.type === "spell")) return null;
    return `${Object.keys(amounts).sort().join(",")}|${effect.duration?.expiry ?? ""}`;
}

/**
 * Take ability score reductions out of the plan.
 * @param {EffectApplicationElement} tray
 * @param {import("../../utils/effect-tray.js").EffectTrayPlan} plan
 */
function _prepare(tray, plan) {
    if (!getSetting(SETTING) || (tray.chatMessage?.getAssociatedItem?.()?.type === "spell")) return;
    const drains = new Set(plan.checked.filter(e => _signature(e)));
    if (!drains.size) return;
    const pending = [];
    for (const target of plan.targets) {
        const effects = target.effects.filter(e => drains.has(e));
        if (!effects.length) continue;
        target.effects = target.effects.filter(e => !drains.has(e));
        pending.push({ actor: target.actor, effects });
        plan.changed = true;
    }
    plan.data[OWNER] = pending;
}

/**
 * Apply the reductions taken out of the plan.
 * @param {EffectApplicationElement} tray
 * @param {import("../../utils/effect-tray.js").EffectTrayPlan} plan
 */
function _after(tray, plan) {
    const source = tray.chatMessage?.getAssociatedItem?.()?.name;
    for (const { actor, effects } of plan.data[OWNER] ?? []) {
        for (const effect of effects) {
            _queue(actor, () => _applyDrain(tray, actor, effect, source ?? effect.name));
        }
    }
}

/**
 * Run writes for one creature one after another.
 * @param {Actor5e} actor
 * @param {() => Promise<void>} fn
 */
function _queue(actor, fn) {
    const next = (_queues.get(actor.uuid) ?? Promise.resolve()).then(fn).catch(err => {
        Hooks.onError(OWNER, err, { msg: `${MODULE_ID} | ${OWNER}`, notify: "warn", log: "error" });
    }).finally(() => {
        if (_queues.get(actor.uuid) === next) _queues.delete(actor.uuid);
    });
    _queues.set(actor.uuid, next);
}

/**
 * Add a reduction to the one the creature already has, or apply it as D&D 5e does.
 * @param {EffectApplicationElement} tray
 * @param {Actor5e} actor
 * @param {ActiveEffect5e} effect  The source effect.
 * @param {string} source          Name of the item it comes from.
 */
async function _applyDrain(tray, actor, effect, source) {
    const signature = _signature(effect);
    const existing = actor.effects.filter(e => !e.disabled && !e.transfer && (_signature(e) === signature));
    if (!existing.length) {
        // A copy that was turned off may hold an old total: D&D 5e would turn it back on with it
        const old = actor.effects.filter(e => e.disabled
            && [e._stats?.duplicateSource, e._stats?.compendiumSource].includes(effect.uuid)).map(e => e.id);
        if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
        await applyEffectsToActor(tray, actor, [effect]);
        return;
    }

    const totals = {};
    for (const e of [...existing, effect]) {
        for (const [ability, n] of Object.entries(abilityReductions(e))) totals[ability] = (totals[ability] ?? 0) + n;
    }
    const sources = new Set(existing.flatMap(e => e.getFlag(MODULE_ID, FLAG)?.sources
        ?? [effectOriginItem(e)?.name ?? source]));
    sources.add(source);

    const [kept, ...rest] = existing;
    const list = Object.entries(totals)
        .map(([ability, n]) => `${CONFIG.DND5E.abilities[ability]?.label ?? ability} -${n}`).join(", ");
    const operations = [{
        action: "update", documentName: "ActiveEffect", parent: actor,
        updates: [{
            _id: kept.id,
            name: game.i18n.format("ND5T.AbilityDrain.EffectName", { changes: list, source: [...sources].join(", ") }),
            description: `<p>${foundry.utils.escapeHTML(game.i18n.format("ND5T.AbilityDrain.EffectDescription", { changes: list }))}</p>`,
            "system.changes": Object.entries(totals).map(([ability, n]) => (
                { key: `system.abilities.${ability}.value`, type: "add", value: String(-n), priority: null })),
            [`flags.${MODULE_ID}.${FLAG}`]: { sources: [...sources] }
        }]
    }];
    if (rest.length) {
        operations.push({ action: "delete", documentName: "ActiveEffect", parent: actor, ids: rest.map(e => e.id) });
    }
    await foundry.documents.modifyBatch(operations);
    debug(`${OWNER}: ${actor.name} now has ${list}`);
}

registerRecognition(SETTING, doc => {
    if (doc instanceof ActiveEffect) return _signature(doc) ? { by: "change" } : null;
    if (!(doc instanceof Item) || (doc.type === "spell")) return null;
    return doc.effects.some(e => !e.transfer && _signature(e)) ? { by: "change" } : null;
});
