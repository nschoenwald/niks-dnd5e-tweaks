/**
 * Feature: Region Effects on Deleted Tokens Patch
 * Description: Deleting an unlinked token that stands in an area with D&D 5e's "Apply Active Effect" behavior (e.g.
 * the halved speed of Spirit Guardians) no longer shows a "does not exist" error.
 *
 * @introduced v14.115.4
 * @updated v14.115.6 (core's behavior moved to niks-foundry-tweaks 14.21.0; only D&D 5e's behavior is patched here)
 * @updated v14.147.0 (the fix itself comes from niks-foundry-tweaks' API, `patchDeletedTokenRegionExit`)
 */
import { log } from "../../context.js";
import { coreApi } from "../../core-integration.js";

/**
 * Fix: Effect Removal on Deleted Unlinked Tokens
 * ---------------------------------------------------------------------------
 * Foundry V14 fires TOKEN_EXIT for every region a token stood in when the token is deleted, after the token left
 * `scene.tokens`. D&D 5e's `ApplyActiveEffect5eRegionBehaviorType#onTokenExit` (and `AntimagicRegionBehaviorType`,
 * which inherits its static `events`) then deletes its effect from the deleted token's synthetic actor, and the
 * server answers with a "does not exist" error toast. Seen with Foundry 14.370, D&D 5e 6.0.6 / 6.1.x; not fixed
 * upstream yet, so not version-gated.
 *
 * D&D 5e's behavior is its own copy of core's, which has the same bug. niks-foundry-tweaks patches core's behavior
 * and exposes the fix (`api.patchDeletedTokenRegionExit`, API_VERSION 7); this file hands it D&D 5e's copy.
 */
export function initFixRegionEffectDeletedToken() {
    const patched = coreApi()?.patchDeletedTokenRegionExit?.(CONFIG.RegionBehavior?.dataModels?.["dnd5e.applyActiveEffect"]);
    if (patched) log("Fix: Region Effects on Deleted Tokens | Patched D&D 5e's Apply Active Effect behavior.");
}
