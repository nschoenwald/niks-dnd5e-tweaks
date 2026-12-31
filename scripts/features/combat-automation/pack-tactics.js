/**
 * Feature: Pack Tactics
 * Description: Creatures with Pack Tactics (wolves, kobolds, jackals, Summon Beast's spirit…) have Advantage on an
 *              attack roll against a creature if one of their allies who isn't Incapacitated is within 5 feet of it.
 *
 * @introduced v14.145.0
 * @updated v14.155.1 (feature found through the shared item matcher)
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works
 *  - dnd5e.preRollAttack: the attacker has a feature with the identifier `pack-tactics` (English name "Pack Tactics"
 *    as a fallback for statblocks without one) or the actor flag `flags.niks-dnd5e-tweaks.packTactics`. The attack
 *    needs a single target on the attacker's scene; an ally is a creature on the attacker's side (player characters
 *    are always friendly, others by token disposition, the same rule as Sneak Attack), visible, not dead, not
 *    Incapacitated and not at 0 Hit Points, within 5 feet of the target.
 *  - Summon Beast's "Pack Tactics (Land and Water Only)": skipped while the spirit has a flying speed (Air form).
 *  - midi-qol attacks go through the same hook, so this works there too; midi-qol has no Pack Tactics rule.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getMidiWorkflow } from "../../utils/module-compat.js";
import { attackerToken, singleAttackTarget, addRollModes } from "../../utils/attack-context.js";
import { hasAllyNear } from "../../utils/allies.js";
import { findItem } from "../../utils/item-match.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

const PACK_TACTICS = { identifiers: ["pack-tactics"], names: /^pack tactics\b/i };

/**
 * The Pack Tactics feature of an actor, or true for the actor flag.
 * @param {Actor5e} actor
 * @returns {Item5e|true|null}
 */
function _packTactics(actor) {
    if (actor.getFlag?.(MODULE_ID, "packTactics")) return true;
    const item = findItem(actor, PACK_TACTICS, { types: ["feat"] });
    if (!item) return null;
    // Summon Beast: only the Land and Water forms have it
    if (/land and water/i.test(item.name ?? "") && (Number(actor.system?.attributes?.movement?.fly) > 0)) return null;
    return item;
}

/**
 * dnd5e.preRollAttack: Advantage when an ally stands next to the single target.
 * @param {object} config  Attack roll process configuration.
 */
function _onPreRollAttack(config) {
    try {
        if (!getSetting("enablePackTactics")) return;
        const actor = config.subject?.actor;
        const packTactics = actor ? _packTactics(actor) : null;
        if (!packTactics) return;
        const workflow = getMidiWorkflow(config);
        const target = singleAttackTarget(workflow);
        if (!target) return;
        const attacker = attackerToken(actor, workflow);
        if (attacker && ((attacker === target) || (attacker.document.parent !== target.document.parent))) return;
        if (!hasAllyNear(actor, attacker, [target], 5)) return;
        debug(`Pack Tactics | ${actor.name} has an ally next to ${target.name}: Advantage`);
        addRollModes(config, { advantage: true, source: packTactics?.name ?? game.i18n.localize("ND5T.RollModeSource.PackTactics") });
    } catch (err) {
        console.error(`${MODULE_ID} | Pack Tactics failed`, err);
    }
}

/**
 * Initialize Pack Tactics. Called once during the "setup" phase from main.js.
 */
export function initPackTactics() {
    Hooks.on("dnd5e.preRollAttack", _onPreRollAttack);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enablePackTactics", itemRecognizer(PACK_TACTICS, { types: ["feat"] }), { key: "packTactics" });
