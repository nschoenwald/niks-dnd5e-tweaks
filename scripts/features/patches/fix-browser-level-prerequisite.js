/**
 * Feature: Compendium Browser Level Prerequisite Patch
 * Description: Features without a level prerequisite show in the Compendium Browser opened by advancements.
 *
 * @introduced v14.161.2
 */
import { log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";

const LEVEL_KEY = "system.prerequisites.level";
const UPPER_BOUND_OPS = new Set(["lte", "lt"]);

/**
 * Fix: Compendium Browser Hides Features Without a Required Level
 * ---------------------------------------------------------------------------
 * The Compendium Browser opened by a Choose Items advancement (feature type) and by the Ability Score
 * Improvement's feat picker locks the filter `{ k: "system.prerequisites.level", o: "lte", v: <level> }`.
 * `prerequisites.level` is a NumberField without an initial value, so an item created in a compendium stores no
 * key at all and its index entry reads `undefined`. `undefined <= 5` is false, so the item is filtered out,
 * while the system's own packs store an explicit `null` (`null <= 5` is true) and show. Setting the required
 * level to 0 by hand was the only workaround (dnd5e#7799, D&D 5e 6.1.2, not fixed upstream yet).
 *
 * `CompendiumBrowser.fetch` receives the final filter list, so every caller is covered there: each upper-bound
 * filter on the required level also accepts a missing value, using the same `in: [null, undefined]` check dnd5e
 * applies to `system.container`. Minimum filters (gte / gt) stay as they are: no level does not meet a minimum.
 */
export function initFixBrowserLevelPrerequisite() {
    patchMethod(
        "dnd5e.applications.CompendiumBrowser.fetch",
        function patchedCompendiumBrowserFetch(wrapped, documentClass, options = {}, ...rest) {
            if ( Array.isArray(options?.filters) && options.filters.length ) {
                options = { ...options, filters: options.filters.map(widenLevelFilter) };
            }
            return wrapped(documentClass, options, ...rest);
        },
        "WRAPPER"
    );

    log("Fix: Compendium Browser Level Prerequisite | Initialized fetch filter patch.");
}

/**
 * Return a copy of a filter in which every upper-bound check on the required level also passes items that store
 * no required level. Other filters are returned unchanged.
 * @param {object} filter  A dnd5e FilterDescription.
 * @returns {object}
 */
function widenLevelFilter(filter) {
    if ( !filter || (typeof filter !== "object") ) return filter;
    if ( (filter.k === LEVEL_KEY) && UPPER_BOUND_OPS.has(filter.o) ) {
        return { o: "OR", v: [filter, { k: LEVEL_KEY, o: "in", v: [null, undefined] }] };
    }
    if ( Array.isArray(filter.v) && ["AND", "OR", "NAND", "NOR", "XOR"].includes(filter.o) ) {
        return { ...filter, v: filter.v.map(widenLevelFilter) };
    }
    if ( filter.o === "NOT" ) return { ...filter, v: widenLevelFilter(filter.v) };
    return filter;
}
