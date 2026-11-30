/**
 * Area Spell Automation: Conditions a creature has while it is inside a spell's area, without a save
 * (Jallarzi's Storm of Radiance: Blinded and Deafened; Hunger of Hadar: Blinded).
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { getBehaviorActivity } from "./activity.js";
import { CREATURE_ACTOR_TYPES, DAMAGE_EMANATION_BEHAVIOR_TYPE, getProfile } from "./config.js";
import { isExecutor } from "./triggers.js";

/*
 * `SpellProfile#insideStatuses` lists the conditions. The region's state is synced as a whole: every creature token in
 * the region (`RegionDocument#tokens`) gets each condition it doesn't already have, as dnd5e's own status effect
 * (static id), flagged with the region (`flags.niks-dnd5e-tweaks.areaInsideStatus.region`). Flagged effects of
 * creatures on the scene that are no longer inside, or of a region that is gone or whose behavior is turned off, are
 * removed. A creature that already has the condition from another source keeps it and gets no second one.
 *
 * Syncs run on the token entering or leaving (region events, which also fire when the area moves or changes shape),
 * when the region is created (with its behavior) or deleted (concentration ends), and when the behavior is created,
 * turned on or off or deleted.
 * Several events close together are combined into one sync per region. The active GM syncs; without a GM, the caster's
 * first active owner, for the creatures they own.
 *
 * Foundry decides "inside" by the token's center, so Hunger of Hadar's "fully within" is approximated.
 */

const FLAG = "areaInsideStatus";
const SYNC_DELAY_MS = 100;

/** Region uuid → pending sync timeout. */
const _pending = new Map();

/**
 * The conditions a region applies to the creatures inside, from its active Area Spell behaviors.
 * @param {RegionDocument} region
 * @returns {{statuses: Set<string>, activity: Activity|null}}
 */
function _getInsideStatuses(region) {
    const statuses = new Set();
    let activity = null;
    for (const behavior of region?.behaviors ?? []) {
        if ((behavior.type !== DAMAGE_EMANATION_BEHAVIOR_TYPE) || behavior.disabled) continue;
        const behaviorActivity = getBehaviorActivity(behavior);
        const list = getProfile(behaviorActivity?.item).insideStatuses ?? [];
        if (!list.length) continue;
        activity ??= behaviorActivity;
        for (const status of list) {
            if (CONFIG.statusEffects.some(s => s.id === status)) statuses.add(status);
        }
    }
    return { statuses, activity };
}

/**
 * Region event (enter / exit) of an Area Spell behavior.
 * @this {foundry.data.regionBehaviors.RegionBehaviorType}
 */
export function onInsideRegionEvent() {
    scheduleInsideSync(this.region);
}

/**
 * Hooks createRegionBehavior / updateRegionBehavior / deleteRegionBehavior.
 * @param {RegionBehavior} behavior
 */
export function onInsideBehaviorChange(behavior) {
    if (behavior.type === DAMAGE_EMANATION_BEHAVIOR_TYPE) scheduleInsideSync(behavior.region ?? behavior.parent);
}

/**
 * Hook deleteRegion: remove what the region applied.
 * @param {RegionDocument} region
 */
export function onInsideRegionDelete(region) {
    clearTimeout(_pending.get(region.uuid));
    _pending.delete(region.uuid);
    if (!game.users.activeGM?.isSelf) return;
    _removeFlagged(region.parent, region.uuid, new Set())
        .catch(err => console.error(`Nik's DnD5e Tweaks | Area Spells: Failed to remove the conditions of "${region.name}"`, err));
}

/**
 * Sync a region's conditions soon, once for several events close together.
 * @param {RegionDocument} region
 */
export function scheduleInsideSync(region) {
    if (!region?.uuid) return;
    clearTimeout(_pending.get(region.uuid));
    _pending.set(region.uuid, setTimeout(() => {
        _pending.delete(region.uuid);
        _sync(region).catch(err =>
            console.error(`Nik's DnD5e Tweaks | Area Spells: Failed to update the conditions inside "${region.name}"`, err));
    }, SYNC_DELAY_MS));
}

/** @param {RegionDocument} region */
async function _sync(region) {
    const scene = region.parent;
    if (!scene || !getSetting("enableDamageEmanation")) return;
    const { statuses, activity } = _getInsideStatuses(region);
    // Nothing to apply: only clean up what this region applied before (behavior turned off or removed).
    if (!statuses.size) {
        if (game.users.activeGM?.isSelf) await _removeFlagged(scene, region.uuid, new Set());
        return;
    }
    if (!isExecutor(activity?.actor)) return;

    const inside = new Set();
    for (const token of region.tokens ?? []) {
        const actor = token.actor;
        if (!actor || !CREATURE_ACTOR_TYPES.has(actor.type) || !actor.isOwner) continue;
        inside.add(actor.uuid);
        for (const status of statuses) {
            if (actor.statuses.has(status)) continue;
            const effect = await ActiveEffect.implementation.fromStatusEffect(status);
            effect.updateSource({ origin: activity.item.uuid, [`flags.${MODULE_ID}.${FLAG}`]: { region: region.uuid } });
            await ActiveEffect.implementation.create(effect.toObject(), { parent: actor, keepId: true });
            debug(`Area Spells | ${actor.name} is inside ${activity.item.name}: ${status}`);
        }
    }
    await _removeFlagged(scene, region.uuid, inside);
}

/**
 * Remove the conditions a region applied from the creatures on the scene that aren't inside any more.
 * @param {Scene} scene
 * @param {string} regionUuid
 * @param {Set<string>} keep  Actor uuids still inside.
 */
async function _removeFlagged(scene, regionUuid, keep) {
    const done = new Set();
    for (const token of scene?.tokens ?? []) {
        const actor = token.actor;
        if (!actor || done.has(actor.uuid) || keep.has(actor.uuid) || !actor.isOwner) continue;
        done.add(actor.uuid);
        const ids = actor.effects.filter(e => e.getFlag(MODULE_ID, FLAG)?.region === regionUuid).map(e => e.id);
        if (!ids.length) continue;
        await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
        debug(`Area Spells | ${actor.name} left the area: removed ${ids.length} condition(s)`);
    }
}
