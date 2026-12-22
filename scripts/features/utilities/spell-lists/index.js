/**
 * Feature: Spell List Manager
 * Description: Puts custom spells on spell lists from the spell's sheet, or many at once in a table of spells and
 * classes, without editing journal pages, module files or reloading. Checks the lists for entries that no longer exist.
 *
 * @introduced v14.177.0
 */

/*
 * dnd5e's spell lists are journal pages of type "spells" holding spell UUIDs, which count once registered. This feature
 * manages such pages and registers them:
 *  - registry.js       registers the managed pages on every client and applies changes live
 *  - store.js          reads and writes the pages (GM)
 *  - info.js           a spell's lists, the lists of other versions of it, and what keeps it from working
 *  - dialogs.js        new list, first use, move to a compendium, other lists
 *  - sheet-section.js  the section on the spell sheet
 *  - manager.js        the window: table, list check, managed pages
 *
 * dnd5e matches lists in two ways (6.1.2): the Compendium Browser by spell identifier, everything else (Item Choice
 * advancements, class labels, `@item.spellLists`) by the UUID in `_stats.compendiumSource ?? uuid`. World items never
 * work: the browser reads compendiums only, and a copy on an actor keeps no link to a world item.
 */
import { log, getSetting } from "../../../context.js";
import { onManagedPagesChanged, startRegistry } from "./registry.js";
import { onRenderItemSheet } from "./sheet-section.js";
import { openSpellListManager } from "./manager.js";

export { onManagedPagesChanged as refreshSpellLists };

const _isOn = () => game.user.isGM && getSetting("enableSpellListManager");

export function initSpellListManager() {
    Hooks.on("renderItemSheet5e", onRenderItemSheet);
    Hooks.on("renderItemDirectory", _onRenderItemDirectory);
    Hooks.on("getCompendiumContextOptions", _onGetCompendiumContextOptions);
    Hooks.on("renderNiksTweaksSettingsApp", _onRenderDashboard);
    log("Spell List Manager enabled");
}

/** Called in "ready", for players too: their clients need the registered lists. */
export function startSpellLists() {
    startRegistry();
}

function _onRenderItemDirectory(_app, element) {
    if (!_isOn()) return;
    const actions = element.querySelector(".directory-header .header-actions");
    if (!actions || element.querySelector(".nd5t-spell-lists-open")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nd5t-spell-lists-open";
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-list-check";
    icon.inert = true;
    const label = document.createElement("span");
    label.textContent = game.i18n.localize("ND5T.SpellLists.Section");
    button.append(icon, label);
    button.addEventListener("click", () => openSpellListManager());
    actions.after(button);
}

/** Nik's Foundry Tweaks' settings dashboard: a button next to this feature's switch, while the feature is on. */
function _onRenderDashboard(_app, element) {
    const control = element.querySelector('.nft-feature[data-row-key="enableSpellListManager"] .nft-feature-control');
    if (!_isOn() || !control || control.querySelector(".nd5t-spell-lists-dashboard")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nft-btn secondary nft-list-edit-btn nd5t-spell-lists-dashboard";
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-list-check";
    icon.inert = true;
    button.append(icon, game.i18n.localize("ND5T.SpellLists.OpenShort"));
    button.setAttribute("aria-label", game.i18n.localize("ND5T.SpellLists.Open"));
    button.addEventListener("click", () => openSpellListManager());
    control.prepend(button);
}

function _onGetCompendiumContextOptions(_app, options) {
    options.push({
        label: "ND5T.SpellLists.Title",
        icon: "fa-solid fa-list-check",
        visible: li => _isOn() && !!game.packs.get(li.dataset.pack)?.index.some(i => i.type === "spell"),
        onClick: (_event, li) => openSpellListManager({ pack: li.dataset.pack })
    });
}
