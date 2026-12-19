/**
 * Feature: Official Spell Scroll Image
 * Description: Spell scrolls created from a spell use the spell scroll art of the official 2024 Dungeon Master's Guide
 * module when that module is installed.
 *
 * @introduced v14.176.0
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";

const DMG_ID = "dnd-dungeon-masters-guide";
const DMG_SCROLL_IMAGE = `modules/${DMG_ID}/assets/icons/items/spell-scroll.webp`;

/** Folder of the Foundry icons that D&D 5e's own spell scrolls use. Any other image was chosen by someone and is kept. */
const DEFAULT_IMAGE_PREFIX = "icons/sundries/scrolls/";

/**
 * dnd5e.createScrollFromSpell: fired for scrolls from owned, world and compendium spells, with the final item data
 * before the item is built from it.
 * @param {Item|object} _spell
 * @param {object} scrollData  Item data of the scroll, changed in place.
 */
function _onCreateScroll(_spell, scrollData) {
    if (!getSetting("enableSpellScrollImage")) return;
    // Installed is enough: Foundry serves the files of modules that aren't enabled in the world too.
    if (!game.modules.has(DMG_ID)) return;
    if (scrollData.img && !scrollData.img.startsWith(DEFAULT_IMAGE_PREFIX)) return;
    debug(`Official Spell Scroll Image | ${scrollData.name}: ${scrollData.img} replaced`);
    scrollData.img = DMG_SCROLL_IMAGE;
}

/**
 * Initialize. Called once in `setup`.
 */
export function initSpellScrollImage() {
    Hooks.on("dnd5e.createScrollFromSpell", (spell, scrollData) => {
        try {
            _onCreateScroll(spell, scrollData);
        } catch (err) {
            console.error(`${MODULE_ID} | Official Spell Scroll Image failed`, err);
        }
    });
}
