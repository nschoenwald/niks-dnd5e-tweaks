/**
 * Feature: Automatic Damage Rules
 * Description: Feats and spells that change how damage or healing dice roll, applied automatically like Great Weapon
 *              Fighting (part of Conditional Damage Bonuses, no toggle):
 *              - Tavern Brawler (PHB 2024): Unarmed Strikes deal 1d4 instead of 1 and reroll 1s.
 *              - Fists of Fury, Clean Hits (World of Warcraft): Unarmed Strike and Light weapon damage dice treat 1s as 2s.
 *              - Metamorphosis, Devourer (World of Warcraft): force damage dice treat 1s and 2s as 3s.
 *              - Unholy Rune (World of Warcraft): its extra necrotic damage only on the first hit each turn.
 *              - Vorpal weapons (DMG): their damage ignores Resistance to Slashing damage.
 *
 * @introduced v14.104.0
 * @updated v14.143.1 (Healer's reroll on healing spells removed: Healer Feat Automation does it, behind its own
 *   sub-setting and only for the 2024 feat; Tavern Brawler's reroll only for the 2024 feat, the 2014 feat keeps the d4)
 * @updated v14.144.0 (Vorpal weapons ignore Resistance to Slashing damage)
 * @updated v14.155.1 (Unholy Rune recognized by its feature's identifier first)
 * @updated v14.179.0 (shown in the Automation section)
 */
import { MODULE_ID, isFeatureActive, log, debug } from "../../context.js";
import { getActiveCombat, getCombatTurnKey, hasUsedBonusThisTurn, markBonusUsedThisTurn } from "./conditional-damage/index.js";
import { matchesEffect } from "../../utils/item-match.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

/**
 * Automatic Damage Rules
 * ---------------------------------------------------------------------------
 * The official item handles this only for its own activity: Tavern Brawler's "Enhanced Unarmed Strike"
 * (`1d4r1 + @abilities.str.mod`). The character's regular Unarmed Strike (also a Monk's Martial Arts die) doesn't get
 * it, so it's applied here. (Healer's reroll on healing spells is in `healer-feat.js`.)
 *
 *  - dnd5e.preRollDamage (before the dialog builds the rolls; registered before Conditional Damage so Savage Attacker
 *    copies the changed dice, like Great Weapon Fighting):
 *    - Tavern Brawler: an Unarmed Strike whose base damage has no dice (PHB item: bonus "1 + @mod") gets "1d4"
 *      instead of the flat 1 (2024 Enhanced Unarmed Strike, 2014 "uses a d4"), and with the 2024 feat (its
 *      `source.rules`, else the world's rules version) its dice get "r1" (Damage Rerolls: reroll a 1 once).
 *      The feat is found by identifier `tavern-brawler`; dnd5e also sets `flags.dnd5e.tavernBrawlerFeat`.
 *    - Unholy Rune: the rune's enchantment adds its bonus (a `dnd5e.bonus` rule on "damage", value
 *      "max(1, @abilities.cha.mod)[necrotic]", Heavy weapons only) to every hit through dnd5e's `@ruleBonus`. The rule
 *      text limits it to the first creature hit each turn. preRollDamage decides whether this is a later hit in the
 *      combat turn; dnd5e then rebuilds `ruleBonus` for every roll in `_buildDamageConfig` (dialog and fast-forward,
 *      6.1.0 and 6.1.1), so the rune's value is removed afterwards, in `dnd5e.postBuildDamageRollConfig`.
 *    - Vorpal weapons: "slashing" is added to the roll process's `applicationOptions.ignore.resistance`, the same
 *      option dnd5e's own "Ignore Resistance" effect rule (`dnd5e.damage.ignore.resistance`) fills in
 *      `getDamageConfig`. `DamageRoll.buildPost` stores it on the damage message (`system.applicationOptions`), and
 *      the damage tray and the "Apply Damage" context menu honour it for every target. A weapon counts as vorpal if
 *      its identifier contains "vorpal" (SRD 2014: `vorpal-longsword` …), or an applied enchantment comes from an
 *      item with such an identifier (DMG 2024: the "Vorpal Sword" enchantment on a base weapon, which keeps the base
 *      weapon's identifier); the English names are the fallback. midi-qol applies damage itself and doesn't read
 *      this option (there: the activity's Ignore Traits, Resistance: Slashing).
 *  - dnd5e.postDamageRollConfiguration (final damage types, e.g. picked in the dialog): Die modifiers on the built
 *    rolls, then `resetFormula()`.
 *    - Clean Hits (`fists-of-fury`): attack damage with an Unarmed Strike or a Light weapon, every die "min2".
 *    - Devourer (Metamorphosis, effect "Devourer" from the spell): rolls of type force, every die "min3".
 * Built-roll dice that already have the same kind of modifier are left alone; a reroll and a minimum combine.
 */

/** Literal dice with their modifiers, e.g. "2d6", "1d8r1". Not "@scale…" references. */
const DICE_PATTERN = /\b(\d+d\d+)((?:[a-z]+[<>=]*\d*)*)/gi;

/**
 * Whether the actor has a feat with one of these identifiers (or a matching name).
 * @param {Actor5e} actor
 * @param {string} identifier
 * @param {RegExp} namePattern
 * @returns {boolean}
 */
function _hasFeat(actor, identifier, namePattern) {
    return Boolean(_findFeat(actor, identifier, namePattern));
}

/**
 * The actor's feat with this identifier (or a matching name).
 * @param {Actor5e} actor
 * @param {string} identifier
 * @param {RegExp} namePattern
 * @returns {Item5e|null}
 */
function _findFeat(actor, identifier, namePattern) {
    return actor?.items?.find(item => (item.type === "feat")
        && ((item.system?.identifier === identifier) || namePattern.test(item.name?.trim() ?? ""))) ?? null;
}

/**
 * Whether an item follows the 2024 rules: its own rules version, else the world's rules setting.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isModernItem(item) {
    const rules = item?.system?.source?.rules;
    if (rules) return String(rules) === "2024";
    try {
        return game.settings.get("dnd5e", "rulesVersion") === "modern";
    } catch {
        return false;
    }
}

/**
 * Whether the attack is an Unarmed Strike.
 * @param {Activity} activity
 * @returns {boolean}
 */
function _isUnarmedStrike(activity) {
    const item = activity?.item;
    return (activity?.attack?.type?.classification === "unarmed") || (item?.system?.identifier === "unarmed-strike");
}

/**
 * Append a modifier to every literal die in a formula part, skipping dice that already reroll or have a minimum.
 * @param {string} part
 * @param {string} modifier
 * @returns {string}
 */
function _modifyDice(part, modifier) {
    if (typeof part !== "string") return part;
    return part.replace(DICE_PATTERN, (match, dice, mods) => (/min|r/i.test(mods) ? match : `${dice}${mods}${modifier}`));
}

/**
 * Add a modifier to every Die term of a built roll, skipping dice that already have the same kind (a minimum, or a
 * reroll) or too few faces. A reroll and a minimum combine (Tavern Brawler + Clean Hits: "1d4r1min2").
 * @param {Roll} roll
 * @param {string} modifier
 * @param {number} [minFaces=2]
 * @returns {boolean}  Whether a die was changed.
 */
function _modifyRollDice(roll, modifier, minFaces = 2) {
    let changed = false;
    for (const term of roll?.terms ?? []) {
        if (!(term instanceof foundry.dice.terms.Die) || !(term.faces > minFaces)) continue;
        const modifiers = term.modifiers ?? [];
        // Skip dice that already have this kind of modifier (a minimum, or a reroll); a reroll and a minimum combine
        const sameKind = modifier.startsWith("min") ? (m => /^min/i.test(m)) : (m => /^r/i.test(m));
        if (modifiers.some(sameKind)) continue;
        term.modifiers = [...modifiers, modifier];
        changed = true;
    }
    if (changed) roll.resetFormula?.();
    return changed;
}

/**
 * Whether an active effect with this name comes from the actor's Metamorphosis spell (or has no origin and the
 * actor knows the spell).
 * @param {Actor5e} actor
 * @param {RegExp} pattern
 * @returns {boolean}
 */
function _hasMetamorphosisForm(actor, pattern) {
    for (const effect of actor?.appliedEffects ?? []) {
        if (effect.disabled || !pattern.test(effect.name?.trim() ?? "")) continue;
        let item = null;
        try {
            const origin = effect.origin ? fromUuidSync(effect.origin, { strict: false }) : null;
            item = (origin instanceof Item) ? origin : (origin?.item ?? null);
        } catch {
            item = null;
        }
        if (item ? (item.system?.identifier === "metamorphosis")
            : actor.items?.some(i => i.system?.identifier === "metamorphosis")) return true;
    }
    return false;
}

// ── Before the dialog ────────────────────────────────────────────────

/**
 * dnd5e.preRollDamage: Tavern Brawler, the Unholy Rune limit and vorpal weapons.
 * @param {object} config
 */
function _onPreRollDamage(config) {
    try {
        if (config?.hookNames && !config.hookNames.includes("damage")) return;
        if (!isFeatureActive("enableConditionalDamage", "clientEnableConditionalDamage")) return;
        const activity = config?.subject;
        _applyVorpal(config, activity);
        const actor = activity?.actor;
        if (!actor || (activity.type !== "attack")) return;
        _applyTavernBrawler(config, activity, actor);
        _limitUnholyRune(config, activity, actor);
    } catch (err) {
        console.error(`${MODULE_ID} | Automatic Damage Rules failed`, err);
    }
}

/**
 * Tavern Brawler: 1d4 instead of a flat 1 for the Unarmed Strike (2014 and 2024), and its damage dice reroll 1s
 * (2024 only).
 * @param {object} config
 * @param {Activity} activity
 * @param {Actor5e} actor
 */
function _applyTavernBrawler(config, activity, actor) {
    if ((activity.item?.type !== "weapon") || !_isUnarmedStrike(activity)) return;
    const feat = _findFeat(actor, "tavern-brawler", /^tavern brawler$/i);
    if (!feat) return;
    const baseRoll = config.rolls?.find(r => r.base) ?? config.rolls?.[0];
    if (!baseRoll?.parts?.length || baseRoll.options?.nd5tTavernBrawler) return;

    let first = baseRoll.parts[0];
    // Enhanced Unarmed Strike: "1 + @mod" → "1d4 + @mod" (only when the strike has no damage die of its own)
    if ((typeof first === "string") && !/\d+d\d+/i.test(first)) first = first.replace(/^\s*1(?=\s*(?:[+-]|$))/, "1d4");
    if (_isModernItem(feat)) first = _modifyDice(first, "r1");
    if (first === baseRoll.parts[0]) return;
    baseRoll.parts = [first, ...baseRoll.parts.slice(1)];
    baseRoll.options ??= {};
    baseRoll.options.nd5tTavernBrawler = true;
    debug(`Automatic Damage Rules | Tavern Brawler: ${actor.name}'s Unarmed Strike rolls ${first}`);
}

/** Identifier part and English name fallback of vorpal weapons. */
const VORPAL_IDENTIFIER = "vorpal";
const VORPAL_NAME_PATTERN = /\bvorpal\b/i;

/**
 * Whether an item's identifier marks it as vorpal.
 * @param {Item5e|object} item
 * @returns {boolean}
 */
function _hasVorpalIdentifier(item) {
    const identifier = item?.system?.identifier;
    return (typeof identifier === "string") && identifier.toLowerCase().includes(VORPAL_IDENTIFIER);
}

/**
 * Whether a weapon is vorpal: by its own identifier, by an applied enchantment from a vorpal item (DMG 2024), or by
 * its English name.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isVorpalWeapon(item) {
    if (item?.type !== "weapon") return false;
    if (_hasVorpalIdentifier(item)) return true;
    for (const effect of item.effects ?? []) {
        if (!effect.isAppliedEnchantment || !effect.active) continue;
        let source = null;
        try {
            const origin = effect.origin ? fromUuidSync(effect.origin, { strict: false }) : null;
            source = (origin instanceof Item) ? origin : (origin?.item ?? null);
        } catch {
            source = null;
        }
        if (source ? _hasVorpalIdentifier(source) : VORPAL_NAME_PATTERN.test(effect.name ?? "")) return true;
    }
    return VORPAL_NAME_PATTERN.test(item.name ?? "");
}

/**
 * Vorpal weapons: the damage message ignores Resistance to Slashing damage.
 * @param {object} config
 * @param {Activity} activity
 */
function _applyVorpal(config, activity) {
    const item = activity?.item;
    if (!_isVorpalWeapon(item)) return;
    config.applicationOptions ??= {};
    const options = config.applicationOptions;
    if (options.ignore === true) return;
    options.ignore ??= {};
    if (options.ignore.resistance === true) return;
    if (!(options.ignore.resistance instanceof Set)) options.ignore.resistance = new Set(options.ignore.resistance ?? []);
    if (options.ignore.resistance.has("slashing")) return;
    options.ignore.resistance.add("slashing");
    debug(`Automatic Damage Rules | Vorpal: ${item.name}'s damage ignores Resistance to Slashing damage`);
}

/**
 * Unholy Rune: keep the rune's bonus for the first hit with the weapon each turn only.
 * @param {object} config
 * @param {Activity} activity
 * @param {Actor5e} actor
 */
function _limitUnholyRune(config, activity, actor) {
    const item = activity.item;
    if (item?.type !== "weapon") return;
    // The enchantment comes from the World of Warcraft feature with the identifier "unholy"; English name as fallback
    const rune = item.effects?.find(e => (e.type === "enchantment") && !e.disabled
        && matchesEffect(e, { identifiers: ["unholy"], names: /^unholy rune$/i }));
    if (!rune) return;
    const turnKey = getCombatTurnKey(getActiveCombat(actor), actor);
    if (!turnKey) return;
    const changes = rune.changes ?? rune.system?.changes ?? [];
    const value = changes.find(c => (c.key === "damage") && (c.type === "dnd5e.bonus"))?.value;
    if (!value) return;
    // Only Heavy weapons get the rune's bonus (its own condition)
    if (!item.system?.properties?.has?.("hvy")) return;

    const usageId = `unholyRune:${item.id}`;
    if (!hasUsedBonusThisTurn(actor, usageId, turnKey)) {
        markBonusUsedThisTurn(actor, usageId, turnKey);
        return;
    }
    config._nd5tStripRuleBonus = value;
    debug(`Automatic Damage Rules | Unholy Rune: ${actor.name} already hit with ${item.name} this turn, no extra damage`);
}

/**
 * dnd5e.postBuildDamageRollConfig: remove a rule bonus value (a later Unholy Rune hit) from the roll's `@ruleBonus`,
 * after dnd5e rebuilt it for this roll.
 * @param {object} process  Damage roll process configuration.
 * @param {object} config   Configuration of one roll.
 */
function _onPostBuildDamageRollConfig(process, config) {
    const value = process?._nd5tStripRuleBonus;
    if (!value || (typeof config?.data?.ruleBonus !== "string") || !config.data.ruleBonus.includes(value)) return;
    const rest = config.data.ruleBonus.replace(value, "").replace(/^\s*\+\s*|\s*\+\s*$/g, "").replace(/\+\s*\+/g, "+").trim();
    if (rest) config.data.ruleBonus = rest;
    else {
        delete config.data.ruleBonus;
        config.parts = (config.parts ?? []).filter(p => p !== "@ruleBonus");
    }
}

// ── After the dialog ─────────────────────────────────────────────────

/**
 * dnd5e.postDamageRollConfiguration: Clean Hits and Devourer on the built rolls.
 * @param {Roll[]} rolls
 * @param {object} config
 */
function _onPostDamageRollConfiguration(rolls, config) {
    try {
        if (!isFeatureActive("enableConditionalDamage", "clientEnableConditionalDamage")) return;
        const activity = config?.subject;
        const item = activity?.item;
        const actor = activity?.actor ?? item?.actor;
        if (!actor || !rolls?.length) return;

        // Clean Hits: attacks with an Unarmed Strike or a Light weapon
        if ((activity.type === "attack") && (item?.type === "weapon")
            && (_isUnarmedStrike(activity) || item.system?.properties?.has?.("lgt"))
            && _hasFeat(actor, "fists-of-fury", /^fists of fury$/i)) {
            for (const roll of rolls) {
                if ((roll.options?.type === "healing") || (roll.options?.type === "temphp")) continue;
                if (_modifyRollDice(roll, "min2")) debug(`Automatic Damage Rules | Clean Hits: ${roll.formula}`);
            }
        }

        // Devourer: force damage dice while in the Devourer form
        const forceRolls = rolls.filter(r => r.options?.type === "force");
        if (forceRolls.length && _hasMetamorphosisForm(actor, /^devourer$/i)) {
            for (const roll of forceRolls) {
                if (_modifyRollDice(roll, "min3")) debug(`Automatic Damage Rules | Devourer: ${roll.formula}`);
            }
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Automatic Damage Rules failed`, err);
    }
}

/** Must be called before `initConditionalDamage` (Savage Attacker copies the Unarmed Strike's changed dice). */
export function initAutomaticDamageRules() {
    Hooks.on("dnd5e.preRollDamage", _onPreRollDamage);
    Hooks.on("dnd5e.postDamageRollConfiguration", _onPostDamageRollConfiguration);
    Hooks.on("dnd5e.postBuildDamageRollConfig", _onPostBuildDamageRollConfig);
    log("Automatic Damage Rules | Hooked damage rolls (Tavern Brawler, Clean Hits, Devourer, Unholy Rune, Vorpal).");
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableConditionalDamage", itemRecognizer([
    { identifiers: ["tavern-brawler"], names: /^tavern brawler$/i }, { identifiers: ["fists-of-fury"], names: /^fists of fury$/i }
], { types: ["feat"] }));
registerRecognition("enableConditionalDamage", item => (!(item instanceof Item) || (item.type !== "weapon") ? null
    : _hasVorpalIdentifier(item) ? { by: "identifier", id: item.system.identifier }
        : VORPAL_NAME_PATTERN.test(item.name ?? "") ? { by: "name" } : null));
