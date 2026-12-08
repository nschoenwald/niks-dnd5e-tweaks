/**
 * Feature: Brutal Strike
 * Description: Automates the 2024 Barbarian's Brutal Strike (level 9), Improved Brutal Strike (13) and Improved
 *              Brutal Strike (2) (17). The choice is made at the attack roll, next to Reckless Attack: a checkbox
 *              in the attack roll dialog, a third answer in the Reckless prompt, or a Yes / No prompt on later
 *              attacks of the turn when the dialog is skipped. The chosen roll forgoes Advantage (not offered with
 *              Disadvantage or several targets). The damage roll gets the extra damage in the weapon's
 *              damage type, and the attacker's player (the GM when that player is offline) picks the effect(s):
 *              Forceful Blow (a chat reminder only, no token movement), Hamstring Blow, Staggering Blow and
 *              Sundering Blow, each until the start of the attacker's next turn.
 *
 * @introduced v14.113.0
 * @updated v14.114.0 (ticking Brutal Strike also ticks Reckless Attack; own copy of the damage roll data; debug
 *   lines from the damage roll to the picker; the hit is remembered before the attack's chat card exists, so damage
 *   rolled from that card (Prompt / Auto-Roll Attack Damage) gets the extra damage and the picker)
 * @updated v14.114.1 (combat-end cleanup leaves combatants to dnd5e; deletions tolerate effects removed meanwhile)
 * @updated v14.115.5 (Staggered stays until the start of the attacker's next turn after the save; only the
 *   Disadvantage is used up)
 * @updated v14.118.0 (no hit check: any damage roll of the Brutal Strike attack gets the extra damage and the picker,
 *   for attacks that hit although Foundry thinks they missed; a later attack without Brutal Strike drops the record)
 * @updated v14.118.1 (socket requests are checked against the sender; the GM builds the effects itself)
 * @updated v14.120.0 (socket messages registered with the socket router)
 * @updated v14.121.0 (the checkbox is never disabled or hidden for the turn: off-turn, after Brutal Strike was used,
 *   without Strength, Reckless, or with Disadvantage or several targets it stays unticked with the reason as its hint,
 *   and a tick is taken as the player's correction; Disadvantage no longer drops the choice; combats on other scenes
 *   count)
 * @updated v14.147.0 (Shared responsible-user rule)
 * @updated v14.155.1 (split into a folder; socket requests sent only to the user who handles them)
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 *
 * Files: `rules.js` (constants, state, feature lookup), `turns.js` (turn checks), `attack.js` (attack and damage rolls),
 *   `picker.js` (effect picker), `effects.js` (effects), `socket.js` (GM requests), `index.js` (hooks)
 */
import { debug, getSetting } from "../../../context.js";
import { registerRecklessExtension } from "../reckless-attack.js";
import { registerSocketHandlers } from "../../../utils/socket-router.js";
import { _brutal, onItemChange } from "./rules.js";
import { _dialogFields, onPostAttackRollConfiguration, onPostBuildAttackRollConfig, onPreRollAttack, onPreRollDamage, onRollAttack, onRollDamage, _promptChoice, _skippedPrompt } from "./attack.js";
import { onDeleteCombat, onPreRollSavingThrow, onRollSavingThrow, scanApplied, track } from "./effects.js";
import { brutalStrikeSocketMessage } from "./socket.js";

/**
 * How it works
 *
 * Feature: the actor's feats with the identifiers `brutal-strike`, `improved-brutal-strike` and
 * `improved-brutal-strike-2` (English names as fallback for items without one) give the tier (1 / 2 / 3). 2014
 * items and items automated by midi-qol macros or Chris's Premades are ignored. The result is cached per actor and
 * cleared when one of its feats changes, so actors without Brutal Strike cost one Map lookup per roll.
 *
 * Choosing (client of the attacker): the checkbox is in the attack roll dialog whenever the actor is Reckless or
 * Reckless Attack is offered on this roll. dnd5e.preRollAttack marks the process (`nd5tBrutalOffer`); the Reckless
 * extension adds the checkbox. The rules expect it on the attacker's own turn, once per turn (any turn out of
 * combat), for a Strength attack with Reckless (already, or offered on this roll), without Disadvantage and with at
 * most one target. When that isn't the case dnd5e.postBuildAttackRollConfig writes the reasons into the checkbox's
 * hint; it stays unticked but can be ticked (the player knows better: a misjudged ability, a forgotten choice).
 * Ticking it ticks Reckless Attack too when that is offered (which then creates its effect as usual); unticking
 * Reckless unticks it. It marks the roll (`options.nd5tBrutalStrike`) and moves the default button to Normal
 * (Disadvantage stays). dnd5e.postAttackRollConfiguration makes the final roll a normal d20 roll unless it has
 * Disadvantage. The prompts for skipped dialogs only ask when the rules expect the choice.
 *
 * Remembering the attack: dnd5e.postAttackRollConfiguration (before evaluation, and before dnd5e creates the chat card
 * that Prompt / Auto-Roll Attack Damage rolls damage from) leaves a pending record per actor for the attack's activity
 * and its roll, kept 10 minutes on this client. There is no hit check: rolling damage means the attack hit (Foundry's
 * view can be wrong: cover, forgotten bonuses). dnd5e.rollAttack counts the turn as used, hit or miss; an attack of
 * the same actor without Brutal Strike drops the record.
 * dnd5e.preRollDamage adds the extra damage as its own roll (scale value, weapon damage type, no extra crit dice);
 * the targets are midi-qol's hit targets when it has any, else the attack's targets. dnd5e.rollDamage then opens the
 * picker, on this client or, through the socket, on the client of the actor's player (the active GM when no player
 * owner is online).
 *
 * Effects: copied from the Brutal Strike item (the activity's effects, then the PHB effect ids, then the English
 * effect name), or built from our own definition when missing. Each gets a flag (`kind`, `source`, `combatId`) and
 * dnd5e's `sourceStart` expiry. A registry of actor UUID → our effect ids, kept by create / delete hooks, lets the
 * save and attack hooks skip every actor without them. Staggered: Disadvantage on the next save, which then marks
 * the effect (`saveUsed`); the effect itself stays until its expiry (no Opportunity Attacks until then).
 * Sundered: +5 on the next attack against the creature by anyone but its source, then removed. A new Hamstring
 * replaces the old one. Writes go through the owner, or the active GM via the socket.
 */

/**
 * Initialize Brutal Strike. Called once during the "setup" phase from main.js, after Reckless Attack (its hooks
 * must run first). Nothing is registered while the world setting is off; changing it reloads.
 */
export function initBrutalStrike() {
    if (!getSetting("enableBrutalStrike")) return;
    registerRecklessExtension({
        appliesTo: actor => Boolean(_brutal(actor)),
        dialogFields: _dialogFields,
        promptChoice: _promptChoice,
        skippedPrompt: _skippedPrompt
    });
    Hooks.on("dnd5e.preRollAttack", onPreRollAttack);
    Hooks.on("dnd5e.postBuildAttackRollConfig", onPostBuildAttackRollConfig);
    Hooks.on("dnd5e.postAttackRollConfiguration", onPostAttackRollConfiguration);
    Hooks.on("dnd5e.rollAttack", onRollAttack);
    Hooks.on("dnd5e.preRollDamage", onPreRollDamage);
    Hooks.on("dnd5e.rollDamage", onRollDamage);
    Hooks.on("dnd5e.preRollSavingThrow", onPreRollSavingThrow);
    Hooks.on("dnd5e.rollSavingThrow", onRollSavingThrow);
    Hooks.on("createItem", onItemChange);
    Hooks.on("updateItem", onItemChange);
    Hooks.on("deleteItem", onItemChange);
    Hooks.on("createActiveEffect", effect => track(effect, true));
    Hooks.on("deleteActiveEffect", effect => track(effect, false));
    Hooks.on("deleteCombat", onDeleteCombat);
    Hooks.once("ready", scanApplied);
    document.body.classList.add("nd5t-brutal-strike");
    debug("Brutal Strike | Initialized");
}

registerSocketHandlers("Brutal Strike", ["brutalStrikePicker", "brutalStrikeApply", "brutalStrikeStaggerUsed", "brutalStrikeRemove"], brutalStrikeSocketMessage);
