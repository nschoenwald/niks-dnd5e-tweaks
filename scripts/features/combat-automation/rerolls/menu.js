/**
 * Dice Rerolls: The entries in a chat message's right-click menu.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * Foundry asks for the entries once and only checks `visible` each time the menu opens, so the labels are fixed and
 * the numbers are in the picker. There is no disabled state: what can't be used now isn't shown.
 */
import { MODULE_ID, isFeatureActive } from "../../../context.js";
import { openPicker } from "./picker.js";
import { RULES, getOffer } from "./rules.js";

/**
 * Hook handler for `getChatMessageContextOptions`.
 * @param {ChatLog} app
 * @param {ContextMenuEntry[]} entries
 */
export function addMenuEntries(app, entries) {
    for (const rule of Object.values(RULES)) {
        entries.push({
            label: rule.menu,
            icon: rule.icon,
            group: "nd5tReroll",
            visible: li => _isOffered(li, rule.id),
            onClick: (event, li) => openPicker(game.messages.get(li.dataset.messageId), rule.id)
        });
    }
}

function _isOffered(li, feature) {
    if (!isFeatureActive("enableDiceRerolls", "clientEnableDiceRerolls")) return false;
    try {
        const message = game.messages.get(li.dataset.messageId);
        return Boolean(message?.isContentVisible) && (typeof getOffer(message, feature, game.user) !== "string");
    } catch (err) {
        // A failing check must not keep the whole menu from opening
        console.error(`${MODULE_ID} | Dice Rerolls: could not check ${feature}`, err);
        return false;
    }
}
