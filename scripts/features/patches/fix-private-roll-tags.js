/**
 * Feature: Private Roll Tags Patch
 * Description: Private, blind and self rolls no longer show their attack and damage tags, or the outcome of saving throws, to players who can't see the roll.
 *
 * @introduced v14.159.1
 */
import { log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";

/**
 * Fix: Tags and Save Results of Hidden Rolls Shown to Everyone
 * ---------------------------------------------------------------------------
 * Whispered rolls (GM roll, blind GM roll, self roll) are listed for every user (`ChatMessage#visible` is true
 * for whispered rolls); users who may not see the result get `isContentVisible === false`, and dnd5e then
 * hides the card header (item name, activity) and shows "?" as the total. But three cards build parts of it
 * without that check (D&D 5e 6.1.2, not fixed upstream yet):
 *
 * - `AttackMessageData#_prepareContext` always sets `rows.properties` (the action label, e.g. "Melee Weapon
 *   Attack") and `mastery` (the weapon mastery with its link). `attack-card.hbs` renders the card block when
 *   `header` OR `mastery` is set, so any attack with a mastery shows the mastery and the tags.
 * - `DamageMessageData#_prepareContext` (also used by `HealingMessageData`) always sets `rows.properties`:
 *   "Critical", "Spell" / "Weapon" and the item's properties (e.g. Magical, Finesse). `damage-card.hbs`
 *   renders the rows unconditionally, so a hidden damage roll still reveals that it was a critical hit.
 * - `SaveMessageData#_prepareContext` always sets the death save `outcome` ("X is stable", "X has died"), the
 *   `deltas` list (HP regained on a natural 20, with anchors to the roll that caused it) and the `resisted` /
 *   `concentrationBroken` status lines. All four give away the result of the hidden save. They are rendered by
 *   `save-card.hbs` and (`resisted`) `save-summary.hbs`, which share this context.
 *
 * The wrappers drop these from the context when the content isn't visible to the viewing user, matching what
 * dnd5e already does for the header. GMs and users the roll is whispered to see the card unchanged. The save
 * card's Resist / Break Concentration buttons are left alone: dnd5e only offers them to the GM and owners.
 */
export function initFixPrivateRollTags() {
    const stripHiddenTags = (message, context) => {
        if ( !context || message?.isContentVisible !== false ) return context;
        delete context.mastery;
        if ( context.rows ) delete context.rows.properties;
        delete context.outcome;
        delete context.deltas;
        context.resisted = false;
        context.concentrationBroken = false;
        return context;
    };

    for ( const type of ["attack", "damage", "save"] ) {
        patchMethod(
            `CONFIG.ChatMessage.dataModels.${type}.prototype._prepareContext`,
            async function patchedPrepareContextPrivateTags(wrapped, ...args) {
                return stripHiddenTags(this.parent, await wrapped(...args));
            },
            "WRAPPER"
        );
    }

    log("Fix: Private Roll Tags | Initialized attack, damage and save card visibility patch.");
}
