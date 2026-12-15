/**
 * Feature: Free Cast Spell Scaling Patch
 * Description: In the activity usage dialog, hides the "Cast at Level" section on spells that are never cast with
 * a spell slot, which D&D 5e still offers when the activity doesn't consume a slot.
 *
 * @introduced v14.55.2
 * @updated v14.56.3 (Picker kept on follow-up activities of slot-cast spells; warning removal only below D&D 5e 6.1.0)
 * @updated v14.116.0 (Warning removal dropped: fixed in D&D 5e 6.1.0, minimum is now 6.1.2)
 * @updated v14.170.1 (Picker kept when a consumption target of the activity scales with the level)
 */
import { log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";

/**
 * Fix: Usage Dialog Slot Picker on Spells Used Without a Slot
 * ---------------------------------------------------------------------------
 * In D&D 5e, `ActivityUsageDialog#_prepareScalingContext` shows the "Cast at Level" slot picker
 * whenever `activity.requiresSpellSlot` is true, which only checks that the spell can scale. It ignores the
 * activity's own "Consume Spell Slot" toggle (`consumption.spellSlot`), e.g. on a 9th-level Mystic Arcanum.
 *
 * - Picker: removed when the activity doesn't consume a spell slot, none of its consumption targets scales with the
 *   level, it doesn't allow scaling of its own, and no activity on the spell consumes a spell slot. Such a spell is
 *   only ever cast for free at its base level.
 *   Consumption targets with a scaling mode (e.g. 1 point of a resource more per level) keep it: the picker is the only
 *   way to upcast a spell paid for with them. The activity sheet hides "Allow Scaling" on spells
 *   (`ActivityConsumptionPart`: `showScaling = !isSpell || isRider`), so `consumption.scaling.allowed` can't serve
 *   as that signal.
 *   `_prepareUsageConfig` has already set `spell.slot` and `scaling` to the base level, and nothing is
 *   submitted for them without the section. Follow-up activities of slot-cast spells (e.g. Moonbeam's
 *   damage) keep the picker: it is how the user tells dnd5e the level the spell was originally cast at.
 *
 * Linked activities (cast activities on magic items) use their own picker and are left alone.
 */
export function initFixFreeCastSpellScaling() {
    patchMethod(
        "dnd5e.applications.activity.ActivityUsageDialog.prototype._prepareScalingContext",
        async function patchedPrepareScalingContext(wrapped, ...args) {
            const context = await wrapped(...args);
            const activity = this.activity;
            if ( !context?.spellSlots || context.linkedActivity ) return context;
            if ( !activity?.requiresSpellSlot || activity.consumption?.spellSlot ) return context;
            if ( activity.consumption?.targets?.some(t => t.scaling?.mode) ) return context;

            const castWithSlot = activity.item?.system?.activities?.some(a => a.consumption?.spellSlot);
            if ( !castWithSlot && !activity.consumption?.scaling?.allowed ) {
                context.hasScaling = false;
                delete context.spellSlots;
                context.notes = [];
            }
            return context;
        },
        "WRAPPER"
    );

    log("Fix: Free Cast Spell Scaling | Initialized usage dialog patch.");
}
