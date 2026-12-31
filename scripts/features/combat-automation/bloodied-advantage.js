/**
 * Feature: Bloodied Fury & Blood Frenzy
 * Description: Advantage from the Hit Points of the attacker or the target: Bloodied Fury (boars, quaggoths) and
 *              Bloodied Frenzy (berserkers; also on saving throws) while the creature is Bloodied, and Blood Frenzy
 *              (sahuagin, sharks) against a creature that doesn't have all its Hit Points.
 *
 * @introduced v14.178.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works
 *  - `dnd5e.preRollAttack`: Bloodied Fury / Frenzy need no target. Blood Frenzy needs a single one; the 2014 version
 *    only counts for melee attacks, read from the feature's text or its rules version.
 *  - `dnd5e.preRollSavingThrow`: Bloodied Frenzy, unless its text only names attack rolls.
 *  - Bloodied is read from the Hit Points, so it works with the system's Bloodied status turned off.
 *  - Features are found by identifier (English name as fallback), or the actor flags `bloodiedFury` / `bloodFrenzy`.
 *  - midi-qol rolls go through the same hooks; it has no rule of its own for these features.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getMidiWorkflow } from "../../utils/module-compat.js";
import { addRollModes, singleAttackTarget } from "../../utils/attack-context.js";
import { findItem } from "../../utils/item-match.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

const FURY = { identifiers: ["bloodied-fury"], names: /^bloodied fury\b/i };
const BLOODIED_FRENZY = { identifiers: ["bloodied-frenzy"], names: /^bloodied frenzy\b/i };
const BLOOD_FRENZY = { identifiers: ["blood-frenzy"], names: /^blood frenzy\b/i };
const FEATS = { types: ["feat"] };

/**
 * Whether a creature is Bloodied, by its Hit Points.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isBloodied(actor) {
    const hp = actor.system?.attributes?.hp;
    return Boolean(hp?.effectiveMax > 0) && (hp.pct < 100) && (hp.pct <= (hp.bloodied ?? 50));
}

/**
 * An item's description as plain text.
 * @param {Item5e} item
 * @returns {string}
 */
function _text(item) {
    return String(item.system?.description?.value ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

/**
 * Whether a Blood Frenzy only counts for melee attacks (2014 rules).
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isMeleeOnly(item) {
    return (item.system?.source?.rules === "2014") || /advantage on melee attack rolls/i.test(_text(item));
}

/**
 * Name of the feature that gives an attacker Advantage, or null.
 * @param {Actor5e} actor
 * @param {object} config  Attack roll process configuration.
 * @returns {string|null}
 */
function _attackSource(actor, config) {
    const fury = findItem(actor, FURY, FEATS) ?? findItem(actor, BLOODIED_FRENZY, FEATS);
    if ((fury || actor.getFlag(MODULE_ID, "bloodiedFury")) && _isBloodied(actor)) {
        return fury?.name ?? game.i18n.localize("ND5T.RollModeSource.BloodiedFury");
    }

    const frenzy = findItem(actor, BLOOD_FRENZY, FEATS);
    if (!frenzy && !actor.getFlag(MODULE_ID, "bloodFrenzy")) return null;
    const target = singleAttackTarget(getMidiWorkflow(config))?.actor;
    const hp = target?.system?.isCreature ? target.system.attributes?.hp : null;
    if (!hp || (hp.value >= (hp.effectiveMax ?? hp.max))) return null;
    if (frenzy && _isMeleeOnly(frenzy) && !["mwak", "msak"].includes(config.subject.getActionType(config.attackMode))) return null;
    return frenzy?.name ?? game.i18n.localize("ND5T.RollModeSource.BloodFrenzy");
}

/**
 * dnd5e.preRollAttack
 * @param {object} config  Attack roll process configuration.
 */
function _onPreRollAttack(config) {
    try {
        const actor = config.subject?.actor;
        if (!actor || !getSetting("enableBloodiedAdvantage")) return;
        const source = _attackSource(actor, config);
        if (!source) return;
        debug(`Bloodied Fury & Blood Frenzy | ${actor.name}: Advantage (${source})`);
        addRollModes(config, { advantage: true, source });
    } catch (err) {
        console.error(`${MODULE_ID} | Bloodied Fury & Blood Frenzy failed`, err);
    }
}

/**
 * dnd5e.preRollSavingThrow: Bloodied Frenzy covers saving throws too.
 * @param {object} config  Saving throw process configuration.
 */
function _onPreRollSavingThrow(config) {
    try {
        const actor = config.subject;
        if (!actor?.items || !getSetting("enableBloodiedAdvantage")) return;
        const frenzy = findItem(actor, BLOODIED_FRENZY, FEATS);
        if (!frenzy || !_isBloodied(actor)) return;
        // World of Warcraft's version for characters is about attack rolls only
        const text = _text(frenzy);
        if (/attack rolls/i.test(text) && !/saving throws/i.test(text)) return;
        addRollModes(config, { advantage: true, source: frenzy.name });
    } catch (err) {
        console.error(`${MODULE_ID} | Bloodied Frenzy failed`, err);
    }
}

/** Initialize Bloodied Fury & Blood Frenzy (setup hook). */
export function initBloodiedAdvantage() {
    Hooks.on("dnd5e.preRollAttack", _onPreRollAttack);
    Hooks.on("dnd5e.preRollSavingThrow", _onPreRollSavingThrow);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableBloodiedAdvantage", itemRecognizer([FURY, BLOODIED_FRENZY], FEATS), { key: "bloodiedFury" });
registerRecognition("enableBloodiedAdvantage", itemRecognizer(BLOOD_FRENZY, FEATS), { key: "bloodFrenzy" });
