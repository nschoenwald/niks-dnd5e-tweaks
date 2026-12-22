/**
 * Feature: Dice Rerolls
 * Description: Rerolls chosen dice of a finished roll from the chat card's right-click menu: Piercer and Empowered Spell for damage, Indomitable and similar features for failed saves, Hypervigilance for initiative, Heroic Inspiration for any die, plus a manual reroll.
 *
 * @introduced v14.167.0
 * @updated v14.169.0 (a rerolled damage die keeps its place; helpers shared with Retroactive Critical Hit)
 * @updated v14.176.1 (Dice So Nice: dice shown with the card's visibility via utils/dice-so-nice.js; no waiting when
 *   Dice So Nice shows chat results at once)
 * @updated v14.176.2 (a death save rerolled into the third success stays stable with Secret Death Saves; Retroactive
 *   Advantage shares the queue)
 *
 * Flow:
 *  1. `menu.js` adds the entries. Each is shown only while its rule (`rules.js`) allows it on that card.
 *  2. `picker.js` lets the player choose dice, with the ones that gain most on average preselected.
 *  3. `gm.js`: the request goes to the active GM's client, which checks everything again, pays the cost, rolls
 *     (`engine.js`), shows the new dice with Dice So Nice and updates the card.
 *  4. `log.js`: the GM's client posts a chat message about it. Limits (once per turn, once per card) are read from
 *     these messages, since the player who rolled the damage card could edit or delete that one.
 *
 * What follows the changed card: D&D 5e's damage tray and right-click Apply read its rolls; Player Damage Prompt
 * rebuilds its open prompts; the Detailed Roll Breakdown names the feature (`options.nd5tRerolls` of the roll).
 * Attack, check and save cards show hits, critical hits and success from their roll; Retroactive Advantage keeps the
 * new d20 (`nd5tOriginalResults`); Repeat Saves, Topple and Area Spells react when a failed save now succeeds. A
 * death saving throw's result is taken back and applied anew (`death-saves.js`).
 *
 * The combat tracker follows a rerolled initiative (`../initiative-sync.js`).
 *
 * Hit Points already changed are left alone; the log message tells the difference. `dnd5e.rollDamage` isn't called
 * again, so automation started by the damage roll doesn't run twice.
 *
 * Not offered on midi-qol cards: midi-qol keeps its own copy of the damage and may have applied it.
 *
 * Piercer's extra critical die (`critical.js`) is separate and works without a reroll.
 */
import { log } from "../../../context.js";
import { addPiercerCritical } from "./critical.js";
import { reportAppliedDamage } from "./gm.js";
import { addMenuEntries } from "./menu.js";

// For Retroactive Critical Hit and Retroactive Advantage, which change cards the same way
export { cardTotal } from "./engine.js";
export { replaceDeathSave, undoDeathSave } from "./death-saves.js";
export { enqueueRollChange, showNewDice, wasDamageApplied } from "./gm.js";

export function initDiceRerolls() {
    Hooks.on("getChatMessageContextOptions", addMenuEntries);
    Hooks.on("dnd5e.applyDamage", reportAppliedDamage);
    Hooks.on("dnd5e.postBuildRollConfig", addPiercerCritical);
    log("Dice Rerolls | Registered the chat menu entries.");
}
