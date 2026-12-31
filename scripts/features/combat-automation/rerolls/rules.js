/**
 * Dice Rerolls: The features that allow a reroll, and who may use them on which card.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * The same checks run twice: on the player's client (which menu entries to show, how many dice to allow) and again
 * on the GM's client before anything is rolled, with the sender the server names.
 */
import { getSetting } from "../../../context.js";
import { findItem } from "../../../utils/item-match.js";
import { isMidiMessage } from "../../../utils/module-compat.js";
import { isFirstTurn } from "../../../utils/initiative-order.js";
import { getAttackForMessage, getAttackD20 } from "../../../utils/attack-lookup.js";
import { newestMessages } from "../../../utils/recent-messages.js";
import { activeFeatureEffects } from "../conditional-damage/feature-helpers.js";
import { getInitiativeCarriers, isInitiativeMessage } from "../initiative-sync.js";
import { getActiveCombat, getCombatTurnKey } from "../conditional-damage/index.js";
import { projectileFlag } from "../projectile-targeting/index.js";
import { listDice } from "./engine.js";
import { undoDeathSave } from "./death-saves.js";
import { findLogs } from "./log.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

/** Cards whose dice can be rerolled. */
const DAMAGE_CARDS = new Set(["damage", "healing"]);
const D20_CARDS = new Set(["attack", "check", "save"]);

/** Matcher for the Piercer feat, also used by its extra critical die. */
export const PIERCER = { identifiers: ["piercer"], names: /^piercer$/i };

const EMPOWERED_SPELL = { identifiers: ["empowered-spell"], names: /^(?:metamagic\s*[:-]\s*)?empowered spell$/i };

/**
 * @typedef {object} RerollOffer
 * @property {number} max               How many dice may be rerolled.
 * @property {string} [info]            A further line for the picker.
 * @property {(die: import("./engine.js").RerollDie) => boolean} [dice]  Which of the card's dice (default: all).
 * @property {{value: number, label: string}} [bonus]  Added to the new roll.
 * @property {string} [mark]            Stored in the log, for limits of the rule's own.
 * @property {() => Promise<boolean>} [pay]  Pays the cost (GM's client); false: not paid, nothing is rolled.
 */

/**
 * @typedef {object} RerollRule
 * @property {string} id
 * @property {string} label             Localization key of the feature's name.
 * @property {string} menu              Localization key of the menu entry.
 * @property {string} icon
 * @property {boolean} [suggest]        Whether the picker preselects dice.
 * @property {(context: {message: ChatMessage, actor: Actor5e|null, user: User}) => RerollOffer|string} check
 *   What the rule allows, or the localization key of why it doesn't.
 */

/** The current turn of the actor's combat, or null outside combat. */
export function turnKeyOf(actor) {
    return getCombatTurnKey(getActiveCombat(actor), actor);
}

/**
 * Whether the attack behind a damage card is known to have missed every target. Targets without a known AC, and
 * damage without an attack roll, count as a hit: the damage was rolled, after all.
 * @param {ChatMessage} message
 * @returns {boolean}
 */
function _attackMissed(message) {
    const projectile = projectileFlag(message);
    const attack = projectile ? (game.messages.get(projectile.attack) ?? null) : getAttackForMessage(message);
    const roll = getAttackD20(attack);
    if (!roll || roll.isCritical) return false;
    const targets = (projectile ? message.system?.targets : attack.system?.targets) ?? [];
    if (!targets.length) return false;
    return targets.every(t => Number.isFinite(t.ac) && (roll.isFumble || (roll.total < t.ac)));
}

/** Piercer, Puncture: one damage die of an attack that deals Piercing damage, once per turn. */
function _checkPiercer({ message, actor }) {
    if (!findItem(actor, PIERCER, { types: ["feat"] })) return "ND5T.Reroll.Refused.Feature";
    const activity = message.system?.activity?.type ?? message.getAssociatedActivity?.()?.type;
    if ((message.type !== "damage") || (activity !== "attack")) return "ND5T.Reroll.Refused.Card";
    if (!message.rolls.some(r => (r.options?.type === "piercing") && (r.total > 0))) return "ND5T.Reroll.Refused.Card";
    if (_attackMissed(message)) return "ND5T.Reroll.Refused.Card";

    const turn = turnKeyOf(actor);
    const used = findLogs(log => (log.feature === "piercer") && (log.actorUuid === actor.uuid)
        && ((log.messageId === message.id) || (turn && (log.turn === turn))));
    return used.length ? "ND5T.Reroll.Refused.Turn" : { max: 1 };
}

/**
 * The item an activity takes its uses from (Font of Magic for Empowered Spell), or null when it consumes none.
 * dnd5e has already replaced the stored identifier or UUID by the id of the actor's item.
 */
function _usesSource(activity, actor) {
    const target = activity?.consumption?.targets?.find(t => t.type === "itemUses");
    if (!target) return null;
    return target.target ? (actor.items.get(target.target) ?? null) : activity.item;
}

/** Empowered Spell: as many of a spell's damage dice as the Charisma modifier, for one Sorcery Point. */
function _checkEmpoweredSpell({ message, actor }) {
    const item = findItem(actor, EMPOWERED_SPELL, { types: ["feat"] });
    if (!item) return "ND5T.Reroll.Refused.Feature";
    const isSpell = (message.getAssociatedItem?.()?.type === "spell") || (message.system?.item?.type === "spell");
    if ((message.type !== "damage") || !isSpell) return "ND5T.Reroll.Refused.Card";
    if (findLogs(log => (log.feature === "empoweredSpell") && (log.messageId === message.id)).length) {
        return "ND5T.Reroll.Refused.Card";
    }
    const activity = item.system.activities?.contents?.[0] ?? null;
    const source = _usesSource(activity, actor);
    const points = source?.system?.uses?.value ?? 0;
    if (points < 1) return "ND5T.Reroll.Refused.Points";
    return {
        max: Math.max(1, actor.system.abilities?.cha?.mod ?? 1),
        info: game.i18n.format("ND5T.Reroll.PointsLeft", { points }),
        // dnd5e's own consumption; the log message takes the place of the feature's usage card
        pay: async () => Boolean(await activity.use({ subsequentActions: false }, { configure: false }, { create: false }))
    };
}

/** Heroic Inspiration (2024 rules): any one die of the character's latest roll. */
function _checkInspiration({ message, actor }) {
    if ((actor?.type !== "character") || (game.settings.get("dnd5e", "rulesVersion") !== "modern")
        || !actor.system.attributes?.inspiration) return "ND5T.Reroll.Refused.Feature";
    // "Immediately after rolling it": only the character's latest roll
    for (const other of newestMessages()) {
        if (other === message) break;
        // Damage rolled for the attack in question doesn't count: that can happen without the player's doing
        if ((other.type === "damage") && (message.type === "attack") && (getAttackForMessage(other) === message)) continue;
        if (other.isRoll && (other.getAssociatedActor?.()?.uuid === actor.uuid)) return "ND5T.Reroll.Refused.Newest";
    }
    return {
        max: 1,
        pay: async () => {
            await actor.update({ "system.attributes.inspiration": false });
            return true;
        }
    };
}

/** Hypervigilance (Survivor, an origin feat): an initiative d20 of 9 or lower, once per roll. */
function _checkHypervigilance({ message, actor }) {
    // The Champion's Survivor has the same name and identifier, but is a class feature
    const isFeat = item => item.system?.type?.value !== "class";
    if (!findItem(actor, SURVIVOR, { types: ["feat"], filter: isFeat })) return "ND5T.Reroll.Refused.Feature";
    if (!isInitiativeMessage(message)) return "ND5T.Reroll.Refused.Card";
    if (_usedOnCard("hypervigilance", message)) return "ND5T.Reroll.Refused.Used";
    const counting = message.rolls[0]?.d20?.results.find(r => r.active);
    return (counting?.result <= 9) ? { max: 1, dice: d => d.test && (d.rolled <= 9) } : "ND5T.Reroll.Refused.Card";
}

// ── Failed saving throws ──────────────────────────────────────────────

const INDOMITABLE = { identifiers: ["indomitable"], names: /^indomitable(?:\s*\(.*\))?$/i };
const DISCIPLINED_SURVIVOR = { identifiers: ["disciplined-survivor"], names: /^(?:disciplined survivor|diamond soul)$/i };
const MONKS_FOCUS = { identifiers: ["monks-focus"], names: /^(?:monk.s focus|ki)$/i };
const FANATICAL_FOCUS = { identifiers: ["fanatical-focus"], names: /^fanatical focus$/i };
const LIVING_LEGEND = { identifiers: ["living-legend"], names: /^living legend$/i };
const FORTUNES_FAVOR = { identifiers: ["boon-of-fortunes-favor"], names: /^boon of fortune.s favor$/i };
const SURVIVOR = { identifiers: ["survivor"], names: /^(?:survivor|hypervigilance)$/i };

/** Whether an item follows the 2014 rules: by its source, else the world's setting. */
function _is2014(item) {
    const rules = item.system?.source?.rules;
    return rules ? (String(rules) === "2014") : (game.settings.get("dnd5e", "rulesVersion") === "legacy");
}

function _usedOnCard(feature, message) {
    return findLogs(log => (log.feature === feature) && (log.messageId === message.id)).length > 0;
}

/**
 * Whether a card is a saving throw that a feature may still reroll: the creature's latest, not known to have
 * succeeded (without a DC nobody knows), and not rerolled with the same feature before.
 * @returns {string|null}  Why not, or null.
 */
function _refuseSave(feature, message, actor) {
    if (message.type !== "save") return "ND5T.Reroll.Refused.Card";
    const roll = message.rolls.find(r => r instanceof CONFIG.Dice.D20Roll);
    if (message.system?.resisted || roll?.isSuccess) return "ND5T.Reroll.Refused.Save";
    if (_usedOnCard(feature, message)) return "ND5T.Reroll.Refused.Used";
    for (const other of newestMessages()) {
        if (other === message) return null;
        if ((other.type === "save") && (other.getAssociatedActor?.()?.uuid === actor.uuid)) break;
    }
    return "ND5T.Reroll.Refused.LatestSave";
}

/**
 * The cost of one use of an item, taken directly from its uses.
 * @param {Item5e} item
 * @returns {{info: string, pay: () => Promise<boolean>}|{}|string}  Nothing for an item without limited uses.
 */
function _useCost(item) {
    const uses = item.system?.uses;
    if (!(Number(uses?.max) > 0)) return {};
    if (!(uses.value > 0)) return "ND5T.Reroll.Refused.Uses";
    return {
        info: game.i18n.format("ND5T.Reroll.UsesLeft", { feature: foundry.utils.escapeHTML(item.name), uses: uses.value }),
        pay: async () => {
            await item.update({ "system.uses.spent": (Number(uses.spent) || 0) + 1 });
            return true;
        }
    };
}

/** An offer for the d20 of a save, with its cost and bonus. */
function _saveOffer(item, cost, { bonus = 0, info = "", mark = null } = {}) {
    if (typeof cost === "string") return cost;
    const lines = [cost.info, bonus ? game.i18n.format("ND5T.Reroll.Bonus", { bonus: bonus.signedString() }) : "", info];
    return {
        max: 1,
        dice: d => d.test,
        info: lines.filter(Boolean).join(" "),
        pay: cost.pay,
        bonus: bonus ? { value: bonus, label: item.name } : null,
        mark
    };
}

/** Indomitable: own uses; 2024 adds the Fighter level. */
function _checkIndomitable({ message, actor }) {
    const item = findItem(actor, INDOMITABLE, { types: ["feat"] });
    if (!item) return "ND5T.Reroll.Refused.Feature";
    const bonus = _is2014(item) ? 0 : (Number(actor.classes?.fighter?.system?.levels) || 0);
    return _refuseSave("indomitable", message, actor) ?? _saveOffer(item, _useCost(item), { bonus });
}

/** Disciplined Survivor, and Diamond Soul as it was called in 2014: one Focus / Ki Point. */
function _checkDisciplinedSurvivor(feature) {
    return ({ message, actor }) => {
        const item = findItem(actor, DISCIPLINED_SURVIVOR, { types: ["feat"] });
        if (!item || ((feature === "diamondSoul") !== _is2014(item))) return "ND5T.Reroll.Refused.Feature";
        const focus = findItem(actor, MONKS_FOCUS, { types: ["feat"] });
        if (!focus) return "ND5T.Reroll.Refused.Uses";
        return _refuseSave(feature, message, actor) ?? _saveOffer(item, _useCost(focus));
    };
}

/**
 * Names the Rage that is active now. Rage usually creates its effect anew each time. An effect that is only switched
 * on and off keeps its id and start, so the spent uses tell those Rages apart.
 */
function _rageMark(actor) {
    const effect = activeFeatureEffects(actor, ["rage"], /^(?:rage|raging)$/i)[0];
    if (!effect) return null;
    const spent = effect.transfer ? (findItem(actor, { identifiers: ["rage"] })?.system.uses?.spent ?? 0) : "";
    return [effect.uuid, effect.start?.time ?? "", effect.start?.round ?? "", spent].join("|");
}

/** Fanatical Focus: once per active Rage; 2024 adds the Rage Damage bonus. */
function _checkFanaticalFocus({ message, actor }) {
    const item = findItem(actor, FANATICAL_FOCUS, { types: ["feat"] });
    const mark = item ? _rageMark(actor) : null;
    if (!mark) return "ND5T.Reroll.Refused.Feature";
    const refused = _refuseSave("fanaticalFocus", message, actor);
    if (refused) return refused;
    if (findLogs(log => (log.feature === "fanaticalFocus") && (log.mark === mark)).length) return "ND5T.Reroll.Refused.Used";
    const damage = actor.system.scale?.barbarian?.["rage-damage"];
    const bonus = _is2014(item) ? 0 : (Number(damage?.value ?? damage) || 0);
    return _saveOffer(item, {}, { bonus, mark });
}

/**
 * Whether a feature was used since the creature's last turn started, when Reactions come back.
 * @param {string} feature
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _usedSinceTurnStart(feature, actor) {
    const combat = getActiveCombat(actor);
    if (!combat?.started) return false;
    const own = combat.turns.findIndex(c => c.actor?.uuid === actor.uuid);
    if (own < 0) return false;
    const round = (combat.turn >= own) ? combat.round : (combat.round - 1);
    return findLogs(log => {
        if ((log.feature !== feature) || (log.actorUuid !== actor.uuid)) return false;
        const at = /^(.+)-r(\d+)-t(\d+)$/.exec(log.turn ?? "");
        if (at?.[1] !== combat.id) return false;
        return (Number(at[2]) > round) || ((Number(at[2]) === round) && (Number(at[3]) >= own));
    }).length > 0;
}

/** Living Legend: a Reaction while its 10 minutes last, recognized by its effect. */
function _checkLivingLegend({ message, actor }) {
    const item = findItem(actor, LIVING_LEGEND, { types: ["feat"] });
    if (!item || !activeFeatureEffects(actor, ["living-legend"], /^living legend\b/i).length) return "ND5T.Reroll.Refused.Feature";
    const refused = _refuseSave("livingLegend", message, actor);
    if (refused) return refused;
    if (_usedSinceTurnStart("livingLegend", actor)) return "ND5T.Reroll.Refused.Used";
    return _saveOffer(item, {}, { info: game.i18n.localize("ND5T.Reroll.Reaction") });
}

/** Boon of Fortune's Favor: its use comes back when a turn starts, so it is only counted during a combat. */
function _checkFortunesFavor({ message, actor }) {
    const item = findItem(actor, FORTUNES_FAVOR, { types: ["feat"] });
    if (!item) return "ND5T.Reroll.Refused.Feature";
    const cost = getActiveCombat(actor)?.started ? _useCost(item) : {};
    return _refuseSave("fortunesFavor", message, actor) ?? _saveOffer(item, cost);
}

// ── The rules ─────────────────────────────────────────────────────────

/** Reroll Dice: no limit and no cost, for what has no rule of its own. */
function _checkManual({ user }) {
    const access = getSetting("manualRerollAccess");
    const allowed = (access === "owners") || ((access === "gm") && user.isGM);
    return allowed ? { max: Infinity } : "ND5T.Reroll.Refused.Feature";
}

/** A rule whose texts are named after its id. */
function _rule(id, icon, check) {
    const key = id.charAt(0).toUpperCase() + id.slice(1);
    return { id, label: `ND5T.Reroll.Feature.${key}`, menu: `ND5T.Reroll.Menu.${key}`, icon, suggest: true, check };
}

/** @type {Record<string, RerollRule>} */
export const RULES = {
    piercer: _rule("piercer", "fa-solid fa-bow-arrow", _checkPiercer),
    empoweredSpell: _rule("empoweredSpell", "fa-solid fa-wand-sparkles", _checkEmpoweredSpell),
    indomitable: _rule("indomitable", "fa-solid fa-shield", _checkIndomitable),
    disciplinedSurvivor: _rule("disciplinedSurvivor", "fa-solid fa-hand-fist", _checkDisciplinedSurvivor("disciplinedSurvivor")),
    diamondSoul: _rule("diamondSoul", "fa-solid fa-gem", _checkDisciplinedSurvivor("diamondSoul")),
    fanaticalFocus: _rule("fanaticalFocus", "fa-solid fa-fire", _checkFanaticalFocus),
    livingLegend: _rule("livingLegend", "fa-solid fa-crown", _checkLivingLegend),
    fortunesFavor: _rule("fortunesFavor", "fa-solid fa-clover", _checkFortunesFavor),
    hypervigilance: _rule("hypervigilance", "fa-solid fa-eye", _checkHypervigilance),
    heroicInspiration: _rule("heroicInspiration", "fa-solid fa-sparkles", _checkInspiration),
    manual: {
        id: "manual",
        label: "ND5T.Reroll.Feature.Manual",
        menu: "ND5T.Reroll.Menu.Manual",
        icon: "fa-solid fa-dice",
        check: _checkManual
    }
};

/**
 * Whether a card's dice can be rerolled at all.
 * Not a death saving throw whose result can't be taken back anymore (see `death-saves.js`), and not an initiative
 * that no longer stands in the combat tracker or whose creature is taking its turn: except on the first turn of a
 * combat, others would lose or repeat their turns.
 * @param {ChatMessage|null} message
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function _isRerollable(message, actor) {
    if (DAMAGE_CARDS.has(message.type)) return true;
    if (!D20_CARDS.has(message.type) || !message.rolls.some(r => r instanceof CONFIG.Dice.D20Roll)) return false;
    if (isInitiativeMessage(message)) {
        const found = getInitiativeCarriers(message);
        if (!found) return false;
        const { combat, carriers } = found;
        return !combat.started || isFirstTurn(combat) || !carriers.includes(combat.combatant);
    }
    return (message.system?.type !== "death") || Boolean(undoDeathSave(message, actor));
}

/**
 * What a user may do with a feature on a chat message.
 * @param {ChatMessage|null} message
 * @param {string} feature  Key of `RULES`.
 * @param {User} user
 * @returns {(RerollOffer & {rule: RerollRule, actor: Actor5e|null, dice: import("./engine.js").RerollDie[]})|string}
 *   The offer, or the localization key of why there is none.
 */
export function getOffer(message, feature, user) {
    const rule = Object.hasOwn(RULES, feature) ? RULES[feature] : null;
    if (!rule || !message) return "ND5T.Reroll.Refused.Card";
    if (!getSetting("enableDiceRerolls") || isMidiMessage(message)) return "ND5T.Reroll.Refused.Card";
    // The roller of a blind roll doesn't see its dice
    if (message.blind && !user.isGM) return "ND5T.Reroll.Refused.Card";

    const actor = message.getAssociatedActor?.() ?? null;
    if (!user.isGM && !actor?.testUserPermission(user, "OWNER")) return "ND5T.Reroll.Refused.Owner";
    if (!_isRerollable(message, actor)) return "ND5T.Reroll.Refused.Card";
    const offer = rule.check({ message, actor, user });
    if (typeof offer === "string") return offer;

    const dice = listDice(message.rolls, { item: message.getAssociatedItem?.() ?? null })
        .filter(offer.dice ?? (() => true));
    if (!dice.length) return "ND5T.Reroll.Refused.Card";
    return { ...offer, max: Math.min(offer.max, dice.length), rule, actor, dice };
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableDiceRerolls", itemRecognizer([
    PIERCER, EMPOWERED_SPELL, INDOMITABLE, DISCIPLINED_SURVIVOR, FANATICAL_FOCUS, LIVING_LEGEND, FORTUNES_FAVOR, SURVIVOR
], { types: ["feat"] }));
registerRecognition("enablePiercerCritical", itemRecognizer(PIERCER, { types: ["feat"] }));
