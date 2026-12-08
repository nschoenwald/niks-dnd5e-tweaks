/**
 * Feature: Effects Only on Failed Saves
 * Description: The effect tray of a Save activity's chat card skips targets that succeeded on the save, unless the
 *              effect has the activity's "Always Apply" option set (e.g. Faerie Fire only outlines creatures that
 *              failed their Dexterity save).
 *
 * @introduced v14.91.0
 * @updated v14.155.1 (runs through the shared effect tray helper instead of its own copy of dnd5e's apply loop)
 */
import { debug, getSetting } from "../../context.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { registerEffectTrayHandler } from "../../utils/effect-tray.js";

/*
 * dnd5e (6.0.6 and 6.1.0) stores the per-effect "Always Apply" option of Save activities (`effects[].onSave`) and
 * records each target's save result (`UsageMessageData#outcomes`), but the effect tray's Apply button
 * (`EffectApplicationElement#_onApplyEffects`) never reads either: it applies every checked effect to every target.
 * The only built-in help is the manual "Select Failures" button.
 *
 * The feature is a handler of the shared effect tray helper (`utils/effect-tray.js`): it drops gated effects from
 * targets that saved. When nobody saved against a gated effect, the plan is unchanged and dnd5e's own method runs.
 * Self Effect Application runs first (lower order); self cards have no save results, so they pass unchanged.
 */

const OWNER = "Effects Only on Failed Saves";

/**
 * Register the effect tray handler. Called once during the "setup" phase from main.js.
 */
export function initSaveGatedEffects() {
    registerEffectTrayHandler({ owner: OWNER, order: 10, prepare: _prepare, after: _after });
    debug("Effects Only on Failed Saves | Registered with the effect tray helper");
}

/**
 * Whether the feature should act. midi-qol applies a save activity's effects to failed saves itself.
 * @returns {boolean}
 */
function _isActive() {
    return Boolean(getSetting("enableSaveGatedEffects")) && !isMidiActive();
}

/**
 * Drop gated effects from targets that saved.
 * @param {EffectApplicationElement} tray
 * @param {import("../../utils/effect-tray.js").EffectTrayPlan} plan
 */
function _prepare(tray, plan) {
    if (!_isActive()) return;
    const message = tray.chatMessage;
    const activity = message?.getAssociatedActivity?.();
    const outcomes = message?.system?.outcomes;
    if (!activity || !(outcomes instanceof Map) || !outcomes.size) return;

    const gated = new Set(plan.checked.filter(e => _isGated(activity, e)));
    if (!gated.size) return;

    // Save results are keyed by token UUID. Targets recorded without a token use the actor UUID instead.
    const successByActor = new Set();
    for (const [uuid, outcome] of outcomes) {
        if (outcome !== "success") continue;
        const actorUuid = fromUuidSync(uuid)?.actor?.uuid;
        if (actorUuid) successByActor.add(actorUuid);
    }
    const saved = (uuid, actor) => (outcomes.get(uuid) === "success") || successByActor.has(actor.uuid);

    const skipped = new Map();
    for (const target of plan.targets) {
        if (!saved(target.uuid, target.actor)) continue;
        const kept = target.effects.filter(e => !gated.has(e));
        if (kept.length === target.effects.length) continue;
        for (const effect of target.effects) {
            if (!gated.has(effect)) continue;
            if (!skipped.has(effect.name)) skipped.set(effect.name, []);
            skipped.get(effect.name).push(target.doc?.name ?? target.actor.name);
        }
        target.effects = kept;
        plan.changed = true;
    }
    if (skipped.size) plan.data[OWNER] = skipped;
}

/**
 * Tell the user which targets didn't get an effect because they saved.
 * @param {EffectApplicationElement} tray
 * @param {import("../../utils/effect-tray.js").EffectTrayPlan} plan
 */
function _after(tray, plan) {
    const skipped = plan.data[OWNER];
    if (!skipped) return;
    const list = new Intl.ListFormat(game.i18n.lang, { type: "conjunction" });
    for (const [effect, names] of skipped) {
        ui.notifications.info(game.i18n.format("ND5T.SaveGatedEffects.Skipped", { effect, targets: list.format(names) }));
    }
}

/**
 * Whether an effect only applies on a failed save: it is listed on a Save activity (which has the `onSave` option)
 * and "Always Apply" is off.
 * @param {Activity} activity
 * @param {ActiveEffect5e} effect
 * @returns {boolean}
 */
function _isGated(activity, effect) {
    const entry = activity.effects?.find?.(e => e?._id === effect.id);
    return Boolean(entry) && ("onSave" in entry) && !entry.onSave;
}
