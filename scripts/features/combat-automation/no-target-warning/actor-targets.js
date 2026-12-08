/**
 * No-Target Warning: chat cards with actor-only targets (picked on a scene without tokens).
 *
 * dnd5e 6.1.2 records targets as `{ actor, token?, … }` and `TargetsField.resolve` falls back to the actor when the
 * token isn't on the viewed scene, so the target list and the effect tray (`doc.actor ?? doc`) already work with
 * actor-only targets. Two places still assume a token:
 *  - `UsageMessageData#_prepareContext` lets a player apply effects only when a recorded target resolves to a token
 *    they own (`TargetsField.resolve(t).token?.isOwner`). Here an actor-only target they own counts too.
 *  - `DamageApplicationElement#buildTargetListEntry` and `#_onApplyDamage` read `fromUuidSync(uuid).actor`, which an
 *    Actor doesn't have: the healing / damage tray listed the actor but showed no amount and Apply skipped it. Here an
 *    owned actor gets the calculated amount on its pill and is healed / damaged by Apply. The per-target pane
 *    (multiplier, ignored resistances) stays the plain one: its builders are private.
 * midi-qol replaces the damage tray with its own element, so the tray patches do nothing there.
 */
import { MODULE_ID } from "../../../context.js";
import { patchMethod } from "../../../utils/patch-helper.js";
import { targetsField } from "./checks.js";

const USAGE_CONTEXT = "dnd5e.dataModels.chatMessage.UsageMessageData.prototype._prepareContext";
const DAMAGE_TRAY = "dnd5e.applications.components.DamageApplicationElement.prototype";

/** Pill markup of the calculated amounts, as dnd5e builds it for tokens. */
const CALCULATED_HTML = `
    <span class="calculated damage"><span class="value"></span></span>
    <span class="calculated temp"><span class="value"></span>
        <dnd5e-icon src="systems/dnd5e/icons/svg/damage/temphp.svg" inert></dnd5e-icon></span>
    <span class="calculated temp-max"><span class="value"></span>
        <dnd5e-icon src="systems/dnd5e/icons/svg/damage/maxhp.svg" inert></dnd5e-icon></span>`;

/**
 * The owned Actor a target uuid names, or null (tokens and everything else go to dnd5e unchanged).
 * @param {string} uuid
 * @returns {Actor5e|null}
 */
function _ownedActor(uuid) {
    const doc = uuid ? fromUuidSync(uuid, { strict: false }) : null;
    return ((doc instanceof Actor) && doc.isOwner) ? doc : null;
}

/**
 * WRAPPER on UsageMessageData#_prepareContext: a player who owns an actor-only target gets the effect tray.
 * @this {UsageMessageData}
 * @param {Function} wrapped
 * @param {...any} args
 * @returns {Promise<object>}
 */
async function _wrapUsageContext(wrapped, ...args) {
    const context = await wrapped(...args);
    try {
        if (game.user.isGM || context?.effects?.length || !dnd5e.settings?.allowPlayerEffectsTray) return context;
        const TargetsField = targetsField();
        if (!TargetsField || !this.parent?.getAssociatedActivity?.()) return context;
        const ownsActorTarget = (this.targets ?? []).some((target) => {
            if (target.token) return false;
            const { actor, token } = TargetsField.resolve(target);
            return !token && actor?.isOwner;
        });
        if (ownsActorTarget) context.effects = await this.getEffects();
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: effect tray permission failed`, err);
    }
    return context;
}

/**
 * MIXED on DamageApplicationElement#buildTargetListEntry: an owned actor-only target gets dnd5e's plain pill plus the
 * calculated amount.
 * @this {DamageApplicationElement}
 * @param {Function} wrapped
 * @param {RecordedTargetsElement} targetList
 * @param {{uuid: string, name: string}} entry
 * @returns {HTMLLIElement|void}
 */
function _wrapBuildTargetListEntry(wrapped, targetList, entry) {
    const actor = _ownedActor(entry?.uuid);
    if (!actor) return wrapped(targetList, entry);
    try {
        const group = targetList.buildTargetListEntry(entry);
        const pill = group?.querySelector("target-pill");
        if (pill && !pill.querySelector(".calculated")) {
            pill.insertAdjacentHTML("beforeend", CALCULATED_HTML);
            this.refreshListEntry(group, this.calculateDamage(actor, this.getMergedOptions(entry.uuid)));
        }
        return group;
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: actor target entry failed`, err);
        return wrapped(targetList, entry);
    }
}

/**
 * WRAPPER on DamageApplicationElement#_onApplyDamage: apply to owned actor-only targets, which dnd5e's loop skips
 * (it calls `fromUuidSync(uuid).actor?.applyDamage`).
 * @this {DamageApplicationElement}
 * @param {Function} wrapped
 * @param {Event} event
 * @returns {Promise<void>}
 */
async function _wrapApplyDamage(wrapped, event) {
    try {
        for (const option of this.targetList?.querySelectorAll("option") ?? []) {
            const actor = _ownedActor(option.value);
            if (!actor) continue;
            const options = this.getMergedOptions(option.value);
            await actor.applyDamage(this.damages, { ...options, isDelta: true, origin: this.chatMessage });
        }
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: applying to actor targets failed`, err);
    }
    return wrapped(event);
}

/**
 * Register the patches. Called from `index.js` while the world setting is on.
 */
export function patchActorTargets() {
    patchMethod(USAGE_CONTEXT, _wrapUsageContext, "WRAPPER");
    patchMethod(`${DAMAGE_TRAY}.buildTargetListEntry`, _wrapBuildTargetListEntry, "MIXED");
    patchMethod(`${DAMAGE_TRAY}._onApplyDamage`, _wrapApplyDamage, "WRAPPER");
}
