/**
 * Feature: Duplicate Applied Effects Patch
 * Description: Applying an effect from a chat card replaces older copies of the same effect that came from other
 * tokens of the same actor (e.g. two unlinked goblins), so only the latest copy stays on the target.
 *
 * @introduced v14.162.1
 */
import { debug } from "../../context.js";
import { registerEffectTrayHandler, findOlderCopies } from "../../utils/effect-tray.js";

/**
 * Fix: Same Effect Applied Several Times by Unlinked Tokens
 * ---------------------------------------------------------------------------
 * `EffectApplicationElement#_prepareEffectData` (D&D 5e 6.1.2) turns an existing copy back on instead of adding a
 * second one only when the target has an effect whose `_stats.duplicateSource` equals the source effect's UUID. The
 * source effect of an unlinked token lives on its synthetic actor (`Scene.<id>.Token.<id>.Actor.<id>.Item.<id>
 * .ActiveEffect.<id>`), so every token of the same actor has a different UUID: three wolves knocking a character
 * prone left three Prone effects.
 *
 * The shared effect tray helper deletes such older copies (`findOlderCopies`: same UUID without the token part) in
 * the same batch that applies the new copy. This handler only makes the helper run its own apply loop when a target
 * has an older copy; otherwise dnd5e's method runs unchanged. It runs last, after the features that change targets or
 * effects. Effects from different actors are different effects and are left alone.
 */

const OWNER = "Duplicate Applied Effects";

export function initFixDuplicateAppliedEffects() {
    registerEffectTrayHandler({ owner: OWNER, order: 100, prepare: _prepare });
}

/**
 * @param {EffectApplicationElement} tray
 * @param {import("../../utils/effect-tray.js").EffectTrayPlan} plan
 */
function _prepare(tray, plan) {
    if (plan.changed) return;
    const hasOlder = plan.targets.some(t => t.actor?.isOwner && t.effects.some(e => findOlderCopies(t.actor, e).length));
    if (!hasOlder) return;
    plan.changed = true;
    debug(`${OWNER}: replacing older copies from other tokens`);
}
