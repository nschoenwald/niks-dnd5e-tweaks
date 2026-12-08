/**
 * Utility: Effect Tray
 * Description: One shared patch of the effect tray's Apply button (`EffectApplicationElement#_onApplyEffects`) for
 * every feature that changes who gets which effect.
 *
 * dnd5e's method applies every checked effect to every owned target. Its target list (`#getTargets`) is private and
 * `_prepareEffectData` only receives the actor, so changing single target/effect pairs means running the apply loop
 * ourselves. Doing that in one place keeps one copy of dnd5e's loop and makes the order of the features explicit,
 * instead of several MIXED patches of the same method that depend on which was registered first.
 *
 * How a click runs:
 *  1. The plan starts as dnd5e would apply: the checked effects for each target the user owns.
 *  2. Each registered handler, in `order`, may change the plan (replace the targets, drop effects of a target) and
 *     sets `plan.changed` when it does. A handler that throws is skipped.
 *  3. Nothing changed: dnd5e's own method runs unchanged. Otherwise the plan is applied here, with dnd5e's own
 *     `_prepareEffectData` for each effect, in one `modifyBatch`, and the tray collapses like dnd5e's.
 *  4. Each handler's `after` runs (e.g. notifications).
 *
 * @introduced v14.155.1
 */
import { MODULE_ID } from "../context.js";
import { patchMethod } from "./patch-helper.js";

const TARGET = "dnd5e.applications.components.EffectApplicationElement.prototype._onApplyEffects";

/**
 * @typedef {object} EffectTrayTarget
 * @property {string} uuid                 Token or actor UUID as listed by the tray.
 * @property {Document|null} doc           The resolved token document or actor.
 * @property {Actor5e} actor
 * @property {ActiveEffect5e[]} effects    Effects to apply to this target.
 */

/**
 * @typedef {object} EffectTrayPlan
 * @property {ActiveEffect5e[]} checked    The effects checked in the tray.
 * @property {EffectTrayTarget[]} targets
 * @property {boolean} changed             Set by a handler that changed anything.
 * @property {object} data                 Free space for handlers, keyed by their owner name.
 */

/**
 * @typedef {object} EffectTrayHandler
 * @property {string} owner                                       Feature name, for logs.
 * @property {number} [order=0]                                   Lower runs first.
 * @property {(tray: EffectApplicationElement, plan: EffectTrayPlan) => (void|Promise<void>)} prepare
 * @property {(tray: EffectApplicationElement, plan: EffectTrayPlan) => void} [after]  Runs after the plan was applied
 *   by this helper (not when dnd5e's own method ran).
 */

/** @type {EffectTrayHandler[]} */
const _handlers = [];
let _patched = false;

/**
 * Register a handler. Patches the tray on first use (once the custom element is defined).
 * @param {EffectTrayHandler} handler
 */
export function registerEffectTrayHandler(handler) {
    _handlers.push(handler);
    _handlers.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    if (_patched) return;
    _patched = true;
    const apply = () => patchMethod(TARGET, _onApplyEffects, "MIXED");
    if (foundry.utils.getProperty(globalThis, TARGET)) apply();
    else customElements.whenDefined("effect-application").then(apply);
}

/**
 * Same target lookup as dnd5e's private EffectApplicationElement#getTargets.
 * @param {EffectApplicationElement} tray
 * @returns {string[]}
 */
export function getTrayTargetUuids(tray) {
    const recordedTargets = tray.targetList ?? tray.closest("[data-message-id]")?.querySelector("recorded-targets");
    if (recordedTargets) return recordedTargets.targets;
    return canvas.tokens?.controlled?.map(t => (t.actor ? t.document.uuid : null)).filter(_ => _) ?? [];
}

/**
 * Apply effects to one actor with dnd5e's own `_prepareEffectData` (origin, concentration link, scaling, an existing
 * copy turned back on instead of duplicated).
 * @param {EffectApplicationElement} tray  A rendered or detached `<effect-application>` with its chatMessage set.
 * @param {Actor5e} actor
 * @param {ActiveEffect5e[]} effects
 * @returns {Promise<number>}  Number of effects created or updated.
 */
export async function applyEffectsToActor(tray, actor, effects) {
    const operations = await _prepareOperations(tray, actor, effects);
    if (operations.length) await foundry.documents.modifyBatch(operations);
    return operations.reduce((n, op) => n + (op.data?.length ?? op.updates?.length ?? 0), 0);
}

/**
 * Collapse the tray after applying, as dnd5e's own Apply does.
 * @param {EffectApplicationElement} tray
 */
export function collapseAfterApply(tray) {
    if (game.settings.get("dnd5e", "autoCollapseChatTrays") === "manual") return;
    tray.querySelector(".collapsible")?.dispatchEvent(new PointerEvent("click", { bubbles: true, cancelable: true }));
}

/**
 * The batch operations for one actor.
 * @param {EffectApplicationElement} tray
 * @param {Actor5e} actor
 * @param {ActiveEffect5e[]} effects
 * @returns {Promise<object[]>}
 */
async function _prepareOperations(tray, actor, effects) {
    const data = [];
    const updates = [];
    for (const effect of effects) {
        try {
            const operation = await tray._prepareEffectData(effect, actor);
            (operation.action === "create" ? data : updates).push(operation.data);
        } catch (err) {
            Hooks.onError("EffectApplicationElement._prepareEffectData", err, { notify: "warn", log: "warn" });
        }
    }
    const operations = [];
    if (data.length) operations.push({ data, action: "create", documentName: "ActiveEffect", parent: actor });
    if (updates.length) operations.push({ updates, action: "update", documentName: "ActiveEffect", parent: actor });
    return operations;
}

/**
 * The plan dnd5e itself would apply.
 * @param {EffectApplicationElement} tray
 * @returns {Promise<EffectTrayPlan>}
 */
async function _defaultPlan(tray) {
    const checked = tray.effects.filter(e => tray.effectChecked(e.uuid));
    const targets = [];
    for (const uuid of getTrayTargetUuids(tray)) {
        const doc = await fromUuid(uuid);
        const actor = doc?.actor ?? doc;
        if (!actor?.isOwner) continue;
        targets.push({ uuid, doc, actor, effects: checked });
    }
    return { checked, targets, changed: false, data: {} };
}

/**
 * MIXED handler for EffectApplicationElement#_onApplyEffects.
 * @this {EffectApplicationElement}
 * @param {Function} wrapped
 * @returns {Promise<void>}
 */
async function _onApplyEffects(wrapped, ...args) {
    if (!_handlers.length) return wrapped(...args);
    let plan;
    try {
        plan = await _defaultPlan(this);
    } catch (err) {
        console.warn(`${MODULE_ID} | Effect tray: could not read the tray's targets`, err);
        return wrapped(...args);
    }
    for (const handler of _handlers) {
        try {
            await handler.prepare(this, plan);
        } catch (err) {
            console.warn(`${MODULE_ID} | Effect tray: ${handler.owner} failed, skipped`, err);
        }
    }
    if (!plan.changed) return wrapped(...args);

    const operations = [];
    for (const target of plan.targets) {
        if (!target.actor?.isOwner || !target.effects.length) continue;
        operations.push(...await _prepareOperations(this, target.actor, target.effects));
    }
    if (operations.length) await foundry.documents.modifyBatch(operations);
    collapseAfterApply(this);

    for (const handler of _handlers) {
        try {
            handler.after?.(this, plan);
        } catch (err) {
            console.warn(`${MODULE_ID} | Effect tray: ${handler.owner} failed after applying`, err);
        }
    }
}
