/**
 * Feature: Weapon Mastery Automation (Slow, Sap, Topple & Vex)
 * Description: Automates weapon masteries when the attacker rolls weapon damage with the required mastery.
 *              Applies to player characters, and to NPCs that Nik's NPC Weapon Masteries gives masteries to.
 *              - Sap: Target creature gains Disadvantage on its next attack roll before the start of the attacker's next turn.
 *                     Expires after the creature makes an attack or at the start of the attacker's next turn.
 *              - Slow: Reduces target creature's Speed by 10 ft until the start of the attacker's next turn.
 *                      Uses system movement bonus to cleanly reduce active speeds without negative values.
 *              - Topple: When the damage of the hit is applied, the target makes a Constitution saving throw
 *                        (DC 8 + the attack's ability modifier + the attacker's Proficiency Bonus) or has the
 *                        Prone condition. The save is a prompt card for the target's owners that also
 *                        opens the roll dialog for its player (or the GM), a prompt card only, or rolled
 *                        automatically (setting "masteryToppleSaveMode"). Spending a Legendary Resistance
 *                        on the failed save (dnd5e's Resist button) removes the Prone condition again.
 *              - Vex: After hitting a creature and dealing damage, the attacker has Advantage on its next attack roll
 *                     against that creature before the end of its next turn. Stored as a marker effect on the
 *                     attacker (the attacker's owner can create it without a GM), keyed by the target's token.
 *              - Duplicate prevention: A creature can only be sapped or slowed once at a time.
 *              - Expiry: dnd5e's own `sourceStart` expiry ends Sap and Slow at the start of the attacker's
 *                next turn (out of combat: when game time advances). Expired effects that core only marks
 *                as expired don't count as present, and lingering ones are removed when combat is deleted.
 *
 * midi-qol: midi rolls attacks and damage inside its workflow card without creating separate
 * attack / damage roll messages, so Sap and Slow are applied from midi's DamageRollComplete hook
 * to the workflow's hit targets instead. Topple uses dnd5e.applyDamage, which midi also fires
 * (on the GM, with the item card as origin) for the hit targets when it applies damage.
 *
 * Automated Masteries 5e (wm5e): wm5e automates every mastery itself, Sap and Slow included, under
 * its own effect names. This feature stands down while wm5e is active so creatures aren't sapped or
 * slowed twice.
 *
 * @introduced v14.42.0
 * @updated v14.51.0 (midi-qol workflow support)
 * @updated v14.57.0 (Active GM check uses the V14 API)
 * @updated v14.60.0 (Topple)
 * @updated v14.60.1 (Legendary Resistance on the Topple save removes Prone)
 * @updated v14.80.1 (Sap and Slow end through dnd5e's own "start of the source's next turn" expiry)
 * @updated v14.86.0 (Vex; Sap, Slow, Topple and Vex step aside for characters set up with midi-qol's own weapon
 *   mastery automation)
 * @updated v14.106.1 (Finds the attack roll of a damage roll through dnd5e's message index before searching the chat)
 * @updated v14.118.1 (Socket requests are checked against the sender; the GM builds Sap and Slow itself;
 *   the chat search for an attack roll stops after the last 100 messages)
 * @updated v14.120.0 (socket messages registered with the socket router)
 * @updated v14.120.2 (attack lookup through the shared attack-lookup helper)
 * @updated v14.121.1 (Legendary Resistance against Topple waits for Prone instead of a fixed delay; Topple triggers forgotten when a combat ends)
 * @updated v14.130.0 (NPCs with masteries from Nik's NPC Weapon Masteries)
 * @updated v14.147.0 (Shared responsible-user rule; dropped pre-6.0 flag reads)
 * @updated v14.155.1 (split into a folder; socket requests sent only to the user who handles them)
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.167.0 (a Topple save that a reroll or Retroactive Advantage turns into a success removes Prone)
 *
 * Files: `effects.js` (Sap and Slow effects), `vex.js` (Vex), `damage.js` (which mastery a damage roll triggers),
 *   `topple.js` (Topple), `socket.js` (combat cleanup, GM requests), `index.js` (hooks)
 */
import { log } from "../../../context.js";
import { isMidiActive, isWm5eActive } from "../../../utils/module-compat.js";
import { registerSocketHandlers } from "../../../utils/socket-router.js";
import { toppleTriggered } from "./effects.js";
import { onPreRollAttackVex } from "./vex.js";
import { onCreateChatMessage, onMidiDamageRollComplete, onRollAttack } from "./damage.js";
import { onApplyDamage, onPreRollSavingThrow, onPreUpdateToppleSave, onRenderTopplePrompt, onRollSavingThrow, onUpdateToppleSave } from "./topple.js";
import { onDeleteCombat, weaponMasterySocketMessage } from "./socket.js";

/**
 * Initialize Weapon Mastery automation hooks.
 * Called once during init/setup from main.js.
 */
export function initWeaponMasteries() {
    if (isWm5eActive()) {
        log("Weapon Mastery automation | Automated Masteries 5e (wm5e) is active — feature disabled");
        return;
    }
    Hooks.on("createChatMessage", onCreateChatMessage);
    Hooks.on("dnd5e.preRollAttack", onPreRollAttackVex);
    Hooks.on("dnd5e.rollAttack", onRollAttack);
    Hooks.on("deleteCombat", onDeleteCombat);
    // Attacks already checked for Topple: only needed while their cards are fresh, so forget them with the combat
    Hooks.on("deleteCombat", () => toppleTriggered.clear());
    if (isMidiActive()) Hooks.on("midi-qol.DamageRollComplete", onMidiDamageRollComplete);
    Hooks.on("dnd5e.applyDamage", onApplyDamage);
    Hooks.on("dnd5e.preRollSavingThrow", onPreRollSavingThrow);
    Hooks.on("dnd5e.rollSavingThrow", onRollSavingThrow);
    Hooks.on("preUpdateChatMessage", onPreUpdateToppleSave);
    Hooks.on("updateChatMessage", onUpdateToppleSave);
    Hooks.on("renderChatMessageHTML", onRenderTopplePrompt);

    log("Weapon Mastery automation initialized (Slow, Sap, Topple & Vex)");
}

registerSocketHandlers("Weapon Masteries", ["applyWeaponMasteryEffect", "removeWeaponMasteryEffect", "resolveToppleSave", "openToppleSaveDialog"], weaponMasterySocketMessage);
