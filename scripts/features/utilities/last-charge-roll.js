/**
 * Feature: Last Charge Roll
 * Description: When a wand, staff or rod spends its last charge, the d20 its description asks for is rolled and the
 *              result posted: on a 1 the item crumbles, vanishes or loses its magic; the Staff of Power and Staff of
 *              the Magi regain charges on a 20.
 *
 * @introduced v14.145.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works
 *  - `preUpdateItem` remembers an item's remaining uses; `updateItem` (on the client that made the change) sees
 *    them drop from above 0 to 0 by spending. Recharging, resting and editing the maximum don't count.
 *  - Which items: identifiers of the official wands, staffs and rods with the rule (2014 and 2024 versions share
 *    them), the flag `flags.niks-dnd5e-tweaks.lastCharge` (`"destroyed"`, `"nonmagical"` or `true`) for homebrew,
 *    and otherwise English descriptions saying "last charge, roll a d20" (statblocks and items without an
 *    identifier; other languages simply don't match).
 *  - The d20 goes to chat as a normal roll with the outcome in its flavor. The item isn't deleted or changed on a
 *    1: that is left to the table. Charges regained on a 20 are rolled and added.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { registerRecognition } from "../../utils/automation-registry.js";

/** Outcome on a 1 (and charges regained on a 20) by identifier. */
const ITEMS = {
    "wand-of-binding": { one: "destroyed" },
    "wand-of-conducting": { one: "destroyed" },
    "wand-of-enemy-detection": { one: "destroyed" },
    "wand-of-fear": { one: "destroyed" },
    "wand-of-fireballs": { one: "destroyed" },
    "wand-of-lightning-bolts": { one: "destroyed" },
    "wand-of-magic-missiles": { one: "destroyed" },
    "wand-of-paralysis": { one: "destroyed" },
    "wand-of-polymorph": { one: "destroyed" },
    "wand-of-pyrotechnics": { one: "destroyed" },
    "wand-of-slumber": { one: "destroyed" },
    "wand-of-teeth": { one: "destroyed" },
    "wand-of-web": { one: "destroyed" },
    "wand-of-wonder": { one: "destroyed" },
    "staff-of-birdcalls": { one: "destroyed" },
    "staff-of-fire": { one: "destroyed" },
    "staff-of-flowers": { one: "destroyed" },
    "staff-of-frost": { one: "destroyed" },
    "staff-of-healing": { one: "destroyed" },
    "staff-of-swarming-insects": { one: "destroyed" },
    "rod-of-resurrection": { one: "destroyed" },
    "staff-of-charming": { one: "nonmagical" },
    "staff-of-striking": { one: "nonmagical" },
    "staff-of-the-woodlands": { one: "nonmagical" },
    "enspelled-staff": { one: "nonmagical" },
    "staff-of-power": { one: "power", twenty: "1d8 + 2" },
    "staff-of-the-magi": { twenty: "1d12 + 1" }
};

/** English description pattern for items without a known identifier. */
const DESCRIPTION_PATTERN = /last charge,?\s+roll\s+(?:a\s+d20|1d20|\[\[\/r(?:oll)?\s+1d20)/i;

/**
 * The last-charge rule of an item.
 * @param {Item5e} item
 * @returns {{one?: string, twenty?: string}|null}
 */
function _rule(item) {
    const flag = item.getFlag?.(MODULE_ID, "lastCharge");
    if (flag) return { one: (typeof flag === "string") ? flag : "destroyed" };
    const known = ITEMS[item.system?.identifier];
    if (known) return known;
    const description = item.system?.description?.value ?? "";
    return DESCRIPTION_PATTERN.test(description) ? { one: "described" } : null;
}

/**
 * The remaining uses of an item, or null without limited uses.
 * @param {Item5e} item
 * @returns {number|null}
 */
function _remaining(item) {
    const uses = item.system?.uses;
    const max = Number(uses?.max);
    if (!uses || !Number.isFinite(max) || (max <= 0)) return null;
    return Math.max(0, max - (Number(uses.spent) || 0));
}

/**
 * preUpdateItem: remember the uses left before a change to the spent uses.
 * @param {Item5e} item
 * @param {object} changes
 * @param {object} options
 */
function _onPreUpdateItem(item, changes, options) {
    if (!foundry.utils.hasProperty(changes, "system.uses.spent") || !item.actor) return;
    // One options object is shared by every item of a batch update: key by item id
    options.nd5tUsesBefore ??= {};
    options.nd5tUsesBefore[item.id] = { remaining: _remaining(item), spent: Number(item.system.uses?.spent) || 0 };
}

/**
 * updateItem: roll when the last charge was spent.
 * @param {Item5e} item
 * @param {object} changes
 * @param {object} options
 * @param {string} userId
 */
function _onUpdateItem(item, changes, options, userId) {
    const before = options.nd5tUsesBefore?.[item.id];
    if ((userId !== game.user.id) || !(before?.remaining > 0) || !getSetting("enableLastChargeRoll")) return;
    if (_remaining(item) !== 0 || !((Number(item.system.uses?.spent) || 0) > before.spent)) return;
    const rule = _rule(item);
    if (!rule) return;
    _roll(item, rule).catch(err => console.error(`${MODULE_ID} | Last Charge Roll failed`, err));
}

/**
 * Roll the d20 and post the outcome.
 * @param {Item5e} item
 * @param {{one?: string, twenty?: string}} rule
 */
async function _roll(item, rule) {
    const roll = await new Roll("1d20").evaluate();
    const result = roll.total;
    const lines = [game.i18n.format("ND5T.LastCharge.Intro", { item: item.name })];
    if ((result === 1) && rule.one) {
        const key = { destroyed: "Destroyed", nonmagical: "Nonmagical", power: "Power" }[rule.one] ?? "Described";
        lines.push(game.i18n.format(`ND5T.LastCharge.${key}`, { item: item.name }));
    } else if ((result === 20) && rule.twenty) {
        const charges = await new Roll(rule.twenty).evaluate();
        const uses = item.system.uses;
        const spent = Math.max(0, (Number(uses.spent) || 0) - charges.total);
        await item.update({ "system.uses.spent": spent });
        lines.push(game.i18n.format("ND5T.LastCharge.Regained", { item: item.name, n: charges.total, formula: rule.twenty }));
    } else {
        lines.push(game.i18n.format("ND5T.LastCharge.Survives", { item: item.name }));
    }
    debug(`Last Charge Roll | ${item.name}: ${result}`);
    await roll.toMessage({
        speaker: ChatMessage.implementation.getSpeaker({ actor: item.actor }),
        flavor: lines.map(l => foundry.utils.escapeHTML(l)).join("<br>")
    });
}

/**
 * Initialize Last Charge Roll. Called once during the "setup" phase from main.js.
 */
export function initLastChargeRoll() {
    Hooks.on("preUpdateItem", _onPreUpdateItem);
    Hooks.on("updateItem", _onUpdateItem);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableLastChargeRoll", item => {
    const rule = (item instanceof Item) ? _rule(item) : null;
    if (!rule) return null;
    const id = item.system.identifier;
    const known = Boolean(ITEMS[id]);
    const one = ["destroyed", "nonmagical"].includes(rule.one) ? rule.one : null;
    return { ...(known ? { by: "identifier", id } : { by: "text" }), values: one ? { one } : undefined, customizable: Boolean(one) };
}, { key: "lastCharge" });
