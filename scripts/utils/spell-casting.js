/**
 * Utility: Spell Casting
 * Description: Whether a spell is cast with a spell slot. Shared by the Conditional Damage Bonuses and Life Domain
 *              Automation.
 *
 * @introduced v14.138.0
 */

/**
 * Whether a spell is being cast with a spell slot: a leveled spell whose activity uses a slot and that isn't
 * innate, at will or a ritual. For a spell scaled to its slot (`dnd5e.postUseActivity`, roll data), the level is
 * the slot's.
 *
 * @param {Item5e} item
 * @param {Activity|null} activity
 * @returns {boolean}
 */
export function castWithSlot(item, activity) {
    if ((item?.type !== "spell") || !(Number(item.system?.level) > 0)) return false;
    const method = item.system?.method ?? item.system?.preparation?.mode ?? "spell";
    if (["innate", "atwill", "ritual"].includes(method)) return false;
    return activity?.consumption?.spellSlot !== false;
}
