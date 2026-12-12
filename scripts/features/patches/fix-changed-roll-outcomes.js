/**
 * Feature: Changed Roll Outcomes Patch
 * Description: When a saving throw in chat is changed after it was rolled (e.g. with Retroactive Advantage / Disadvantage), the damage tray and the casting card use the new result.
 *
 * @introduced v14.166.1
 */
import { MODULE_ID, log } from "../../context.js";

/**
 * Fix: Save Outcomes Stay Stale After a Roll Changes
 * ---------------------------------------------------------------------------
 * The usage card caches the save results of its targets (`UsageMessageData#outcomes`). The damage tray reads them
 * for its default multiplier: 0 after a successful save against damage with `onSave: "none"`, which also unchecks
 * the target. The cache is only cleared by `UsageMessageData#onDescendentRefresh`, called from
 * `ChatMessage5e#refreshOrigin` (private). `ChatMessage5e#_onUpdate` runs that only when `system` changed (D&D 5e
 * 6.1.2, not fixed upstream yet): dnd5e itself never changes the `rolls` of a message, only `system.resisted`.
 *
 * Retroactive Advantage (this module's and Carolingian UI's) does change `rolls`. The save card then showed a
 * failure while the tray kept the target at 0 damage, and the other way round. This hook does what `#refreshOrigin`
 * does, for updates of `rolls` without `system`. The cache and the trays are per client, so it runs on every client.
 */
export function initFixChangedRollOutcomes() {
    Hooks.on("updateChatMessage", async (message, changed) => {
        if (!("rolls" in changed) || ("system" in changed)) return;
        const origin = message.system?.origin;
        if (!origin) return;
        try {
            await origin.system?.onDescendentRefresh?.(message);
            await ui.chat?.updateMessage(origin);
        } catch (err) {
            console.error(`${MODULE_ID} | Changed Roll Outcomes: error while refreshing the originating card`, err);
        }
    });

    log("Fix: Changed Roll Outcomes | Initialized refresh of save outcomes after roll changes.");
}
