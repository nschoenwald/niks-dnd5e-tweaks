/**
 * Feature: Combat Marks
 * Description: Official effects that only mark a creature (Faerie Fire's "Outlined", Vow of Enmity, Vicious Mockery,
 *              Goading Attack, Blur, Protection from Evil and Good…) get their Advantage and Disadvantage on attack
 *              rolls, saving throws and ability checks. Marks the rules use up after one roll are removed by it.
 *
 * @introduced v14.145.0
 * @updated v14.155.1 (socket requests sent only to the active GM; a notice when no GM is connected)
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * The official modules give these features an Active Effect without changes ("can be used for tracking but does
 * not automate the Advantage", in their Foundry Notes), because dnd5e's effect changes only see the roller's own
 * data, never who attacks whom. This feature reads them from a table (MARKS) and adds the roll modes in dnd5e's
 * pre-roll hooks, so the roll dialog opens with the right button selected (Disadvantage still cancels Advantage).
 *
 * Recognition (`_markRule`): this module's flag `flags.niks-dnd5e-tweaks.combatMark` (a rule id, for homebrew), else
 * the identifier of the item the effect came from (`system.origin.activity` / `item`, or `origin`) together with the
 * effect's id on that item (`system.origin.profile`, the last id of `_stats.duplicateSource` / `compendiumSource`,
 * or the effect's own id) or, for items with one rule, any of its effects. When the source item can't be found, the
 * English effect name is the fallback, only for names no other official effect uses ("Protected" and "Distracted"
 * are left out).
 *
 * Where a mark counts (`scope`):
 *  - "target": an effect put on another creature (an Actor effect, not one transferred from the bearer's own item,
 *    and its source isn't the bearer). The PHB's Crusher and Goading Attack keep their marker as an enabled,
 *    transferred effect on the feature itself; it must not count against their owner.
 *  - "applied": an Actor effect, also when the source is the bearer (Protection from Evil and Good cast on oneself).
 *  - "self": any active effect on the bearer, transferred ones included (Blur's effect is enabled on the spell).
 *
 * Rules (MarkRule):
 *  - `against`: attack rolls against the bearer, by `any` attacker, only the `source`, or anyone `notSource`.
 *  - `own`: the bearer's own attack rolls, against `any` target, only the `source`, or anyone `notSource`.
 *  - `saves` / `checks`: the bearer's saving throws or ability checks (`abilities` limits them), optionally only
 *    against the source's spells (`from`).
 *  - `consume`: the first roll the rule applies to uses the mark up (dnd5e.rollAttack / rollSavingThrow): deleted by
 *    the rolling client when it owns the bearer, otherwise by the active GM through the socket.
 *  - `when(ctx)`: extra conditions (sight for Faerie Fire, senses for Blur, 5 ft for Protection, creature types for
 *    Protection from Evil and Good).
 *
 * Rules that depend on the other creature (anything but `any`) need a single target, like the other roll mode
 * features. Faerie Fire and Starry Wisp also stop a creature from benefiting from Invisible (`creature-sight.js`
 * through `setInvisibilityOverride`), which Condition Advantage & Disadvantage and Ranged Attacks in Close Combat use.
 *
 * midi-qol: its attack and save workflows go through the same dnd5e hooks; midi-qol has no rules for these markers.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getMidiWorkflow } from "../../utils/module-compat.js";
import { addRollModes, attackerToken, singleAttackTarget } from "../../utils/attack-context.js";
import { canSee, senseRange, setInvisibilityOverride } from "../../utils/creature-sight.js";
import { areTokensWithin, tokenDistance } from "../../utils/token-distance.js";
import { deleteEffect } from "../../utils/effect-deletion.js";
import { registerSocketHandlers, emitToActiveGM } from "../../utils/socket-router.js";
import { resolveSaveSource } from "./magic-resistance.js";
import { registerRecognition } from "../../utils/automation-registry.js";

const FLAG = "combatMark";
const ROLL_OPTION = "nd5tCombatMarks";
const SOCKET_ACTION = "combatMarkRemove";

/** Creature types Protection from Evil and Good protects against. */
const PFEG_TYPES = new Set(["aberration", "celestial", "elemental", "fey", "fiend", "undead"]);

/**
 * @typedef {object} MarkRule
 * @property {string} id                       Rule id (also the value of the homebrew flag).
 * @property {string} label                    Name for log messages.
 * @property {string[]} identifiers            Identifiers of the items the effect comes from.
 * @property {string[]} [effectIds]            The effect's id on the official item, when the item has other effects.
 * @property {string[]} [names]                Unambiguous English effect names (fallback without a source item).
 * @property {"target"|"applied"|"self"} scope
 * @property {{mode: string, who: string, consume?: boolean}} [against]
 * @property {{mode: string, versus: string, consume?: boolean, exemptTarget?: Function}} [own]
 * @property {{mode: string, abilities?: string[], from?: string, consume?: boolean}} [saves]
 * @property {{mode: string, abilities?: string[]}} [checks]
 * @property {(ctx: object) => boolean} [when]  Extra condition for `against` (attack context).
 * @property {boolean} [revealsInvisible]      The bearer can't benefit from Invisible.
 */

/** @type {MarkRule[]} */
const MARKS = [
    // ── Attack rolls against the marked creature have Advantage ──
    {
        id: "faerie-fire", label: "Faerie Fire", identifiers: ["faerie-fire"], effectIds: ["Y2i0OvwOixxag0ed"],
        names: ["Outlined"], scope: "target", revealsInvisible: true,
        against: { mode: "advantage", who: "any" },
        // "if the attacker can see it": Outlined creatures can't be Invisible, so only a Blinded attacker misses out
        when: ({ attacker, target, distance }) => !attacker || !target || canSee(attacker, target, distance)
    },
    {
        id: "starry-wisp", label: "Starry Wisp", identifiers: ["starry-wisp"], effectIds: ["T9kBIL7LS3j0Upwz"],
        names: ["Illuminated"], scope: "target", revealsInvisible: true
    },
    {
        id: "vow-of-enmity", label: "Vow of Enmity", identifiers: ["vow-of-enmity"], effectIds: ["Cp4OlZdH4oTZEDMA"],
        names: ["Vow of Enmity"], scope: "target",
        against: { mode: "advantage", who: "source" }
    },
    {
        id: "crusher", label: "Crusher (Enhanced Critical)", identifiers: ["crusher"], effectIds: ["CTjreObHWTe57h75"],
        names: ["Crushed"], scope: "target",
        against: { mode: "advantage", who: "any" }
    },
    {
        id: "distracting-strike", label: "Distracting Strike", identifiers: ["distracting-strike"],
        effectIds: ["GrJWQnC7ueEa7U4l"], scope: "target",
        against: { mode: "advantage", who: "notSource", consume: true }
    },
    {
        id: "feinting-attack", label: "Feinting Attack", identifiers: ["feinting-attack"], effectIds: ["O7ho6H0UL2rg3Mz9"],
        names: ["Feinting Attack"], scope: "target",
        against: { mode: "advantage", who: "source", consume: true }
    },
    {
        id: "lords-alliance-agent", label: "Lords' Alliance Agent (Reassert Honor)", identifiers: ["lords-alliance-agent"],
        effectIds: ["9vVPWs4q46EpcJ18"], names: ["Adv. Next Attack"], scope: "target",
        against: { mode: "advantage", who: "source", consume: true }
    },
    {
        id: "clairvoyant-combatant", label: "Clairvoyant Combatant", identifiers: ["clairvoyant-combatant"],
        effectIds: ["HMegeL0quWtCaUFV"], names: ["Clairvoyant Combatant"], scope: "target",
        against: { mode: "advantage", who: "source" },
        own: { mode: "disadvantage", versus: "source" }
    },

    // ── The marked creature's own attack rolls ──
    {
        id: "vicious-mockery", label: "Vicious Mockery", identifiers: ["vicious-mockery"], effectIds: ["suEeAQQXl0X2JqzF"],
        names: ["Mocked"], scope: "target",
        own: { mode: "disadvantage", versus: "any", consume: true }
    },
    {
        id: "boon-of-bloodshed", label: "Killer's Fortune", identifiers: ["boon-of-bloodshed"], effectIds: ["ocEMVTgsH9KIajRG"],
        names: ["Killer's Fortune (Attack Advantage)"], scope: "self",
        own: { mode: "advantage", versus: "any", consume: true }
    },
    {
        id: "goading-attack", label: "Goading Attack", identifiers: ["goading-attack"], effectIds: ["bJjBbuJ2PZKby1Nt"],
        names: ["Goaded"], scope: "target",
        own: { mode: "disadvantage", versus: "notSource" }
    },
    {
        id: "compelled-duel", label: "Compelled Duel", identifiers: ["compelled-duel"], effectIds: ["FqWUxRHs4LAj7IIb"],
        names: ["Compelled"], scope: "target",
        own: { mode: "disadvantage", versus: "notSource" }
    },
    {
        id: "steps-of-the-fey", label: "Steps of the Fey (Taunting Step)", identifiers: ["steps-of-the-fey"],
        effectIds: ["sERUxQRn17lzEQbl"], names: ["Taunted"], scope: "target",
        own: { mode: "disadvantage", versus: "notSource" }
    },
    {
        id: "thunder-pulse", label: "Thunder Pulse", identifiers: ["thunder-pulse"], effectIds: ["HzXl6XoPn0VqbCC7"],
        names: ["Thunderous Disadvantage"], scope: "target",
        own: { mode: "disadvantage", versus: "notSource" }
    },
    {
        id: "panache", label: "Panache (Goad)", identifiers: ["panache"], effectIds: ["vsa5iQea0NQD13VL"],
        names: ["Cunning Strike: Goaded"], scope: "target",
        own: { mode: "disadvantage", versus: "notSource" }
    },
    {
        id: "spiritual-protectors", label: "Spiritual Protectors (Distract)", identifiers: ["spiritual-protectors"],
        effectIds: ["DXRLgtmqXBGrfwMT"], scope: "target",
        // "…other than you or another Barbarian who has this feature"
        own: { mode: "disadvantage", versus: "notSource", exemptTarget: actor => _hasItem(actor, "spiritual-protectors") }
    },
    {
        id: "lightning-launcher", label: "Lightning Launcher", identifiers: ["lightning-launcher"],
        effectIds: ["jY1fOn8NeIJy51Q2"], names: ["Glimmering"], scope: "target",
        own: { mode: "disadvantage", versus: "source" }
    },
    {
        id: "defensive-tactics", label: "Multiattack Defense", identifiers: ["defensive-tactics"],
        effectIds: ["oviiTMxQRTnne9oc"], names: ["Multiattack Defense"], scope: "target",
        own: { mode: "disadvantage", versus: "source" }
    },

    // ── Attack rolls against the marked creature have Disadvantage ──
    {
        id: "blur", label: "Blur", identifiers: ["blur"], effectIds: ["PsuBObX6WLcNEvUw"], names: ["Blurred"], scope: "self",
        against: { mode: "disadvantage", who: "any" },
        // An attacker that perceives the creature with Blindsight or Truesight is immune
        when: ({ attacker, distance }) => !attacker || !Number.isFinite(distance) || (Math.max(
            senseRange(attacker, attacker.actor, "blindsight", "blindsight"),
            senseRange(attacker, attacker.actor, "truesight", "seeAll")
        ) + 1e-6 < distance)
    },
    {
        id: "protection", label: "Protection", identifiers: ["protection"], effectIds: ["oSby0tJpvySxGrjY"], scope: "target",
        against: { mode: "disadvantage", who: "any" },
        // "…if you remain within 5 feet of the target"
        when: ({ target, sourceActor }) => _sourceWithin(sourceActor, target, 5)
    },
    {
        id: "protection-from-evil-and-good", label: "Protection from Evil and Good",
        identifiers: ["protection-from-evil-and-good"], effectIds: ["0WW6DMPuabIZh1Tv"], scope: "applied",
        against: { mode: "disadvantage", who: "any" },
        when: ({ attackerActor }) => PFEG_TYPES.has(attackerActor?.system?.details?.type?.value)
    },
    {
        id: "spirit-lantern", label: "Spirit Lantern (Ward Ally)", identifiers: ["spirit-lantern"],
        effectIds: ["QaUMr6W5LmvlKejb"], names: ["Ward Ally"], scope: "applied",
        against: { mode: "disadvantage", who: "any" }
    },
    {
        id: "tyro-of-the-gauntlet", label: "Tyro of the Gauntlet (Vigilant)", identifiers: ["tyro-of-the-gauntlet"],
        effectIds: ["zpSGM6XvTaDTCMFw"], names: ["Vigilant"], scope: "self",
        against: { mode: "disadvantage", who: "any", consume: true }
    },

    // ── Saving throws and ability checks ──
    {
        id: "eldritch-strike", label: "Eldritch Strike", identifiers: ["eldritch-strike"], effectIds: ["iB6bLenNNGu4VNuQ"],
        names: ["Struck"], scope: "target",
        saves: { mode: "disadvantage", from: "sourceSpell", consume: true }
    },
    {
        id: "elder-champion", label: "Elder Champion (Diminish Defiance)", identifiers: ["elder-champion"],
        effectIds: ["icwuRQMyuPVsjMpZ"], names: ["Diminished Defiance"], scope: "target",
        saves: { mode: "disadvantage", from: "sourceSpellOrChannelDivinity" }
    },
    {
        id: "staff-of-withering", label: "Staff of Withering", identifiers: ["staff-of-withering"],
        effectIds: ["x0R9R2vD4quIgYy2"], names: ["Withered"], scope: "target",
        saves: { mode: "disadvantage", abilities: ["str", "con"] },
        checks: { mode: "disadvantage", abilities: ["str", "con"] }
    },
    {
        id: "fool", label: "Deck of Many Things (Fool)", identifiers: ["fool"], effectIds: ["BkChhqAw5emn7aQp"],
        names: ["Fool Card: Disadvantage"], scope: "applied",
        own: { mode: "disadvantage", versus: "any" },
        saves: { mode: "disadvantage" },
        checks: { mode: "disadvantage" }
    }
];

const RULES_BY_ID = new Map(MARKS.map(r => [r.id, r]));
const RULES_BY_IDENTIFIER = new Map();
for (const rule of MARKS) {
    for (const identifier of rule.identifiers) {
        if (!RULES_BY_IDENTIFIER.has(identifier)) RULES_BY_IDENTIFIER.set(identifier, []);
        RULES_BY_IDENTIFIER.get(identifier).push(rule);
    }
}
const RULES_BY_NAME = new Map(MARKS.flatMap(r => (r.names ?? []).map(n => [n.toLowerCase(), r])));

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Whether an actor has an item with an identifier.
 * @param {Actor5e|null} actor
 * @param {string} identifier
 * @returns {boolean}
 */
function _hasItem(actor, identifier) {
    return Boolean(actor?.items?.some(i => (i.system?.identifier ?? i.identifier) === identifier));
}

/**
 * Resolve a UUID synchronously, null on errors.
 * @param {string} uuid
 * @returns {foundry.abstract.Document|object|null}
 */
function _fromUuid(uuid) {
    if (!uuid || (typeof uuid !== "string")) return null;
    try {
        return fromUuidSync(uuid, { strict: false });
    } catch {
        return null;
    }
}

/**
 * The item an applied effect came from.
 * @param {ActiveEffect} effect
 * @returns {Item5e|null}
 */
function _sourceItem(effect) {
    if (effect.parent instanceof Item) return effect.parent;
    const o = effect.system?.origin ?? {};
    for (const uuid of [o.activity, o.item, effect.origin]) {
        const doc = _fromUuid(uuid);
        const item = (doc instanceof Item) ? doc : (doc?.item ?? null);
        if (item instanceof Item) return item;
    }
    return null;
}

/**
 * Ids the effect can have on its source item.
 * @param {ActiveEffect} effect
 * @returns {Set<string>}
 */
function _effectIds(effect) {
    const stats = effect._stats ?? {};
    const ids = [effect.id, effect.system?.origin?.profile, stats.duplicateSource, stats.compendiumSource]
        .filter(v => typeof v === "string").map(v => v.split(".").pop());
    return new Set(ids);
}

/**
 * The mark rule of an effect, or null.
 * @param {ActiveEffect} effect
 * @returns {MarkRule|null}
 */
function _markRule(effect) {
    const flag = effect.getFlag?.(MODULE_ID, FLAG);
    if (flag) return RULES_BY_ID.get(flag) ?? null;
    const item = _sourceItem(effect);
    const identifier = item ? (item.system?.identifier ?? item.identifier) : null;
    if (identifier) {
        const rules = RULES_BY_IDENTIFIER.get(identifier);
        if (!rules) return null;
        const ids = _effectIds(effect);
        const byId = rules.find(r => r.effectIds?.some(id => ids.has(id)));
        if (byId) return byId;
        // Homebrew copies of an item with one rule: any of its effects. Items with several effects need the id.
        if ((rules.length === 1) && ((item.effects?.size ?? 0) <= 1)) return rules[0];
        const byName = RULES_BY_NAME.get((effect.name ?? "").trim().toLowerCase());
        return byName?.identifiers.includes(identifier) ? byName : null;
    }
    if (item) return null;
    return RULES_BY_NAME.get((effect.name ?? "").trim().toLowerCase()) ?? null;
}

/**
 * Whether two actors are the same creature.
 * @param {Actor5e|null} a
 * @param {Actor5e|null} b
 * @returns {boolean}
 */
function _same(a, b) {
    return Boolean(a && b) && ((a === b) || (a.uuid === b.uuid));
}

/**
 * The active combat marks on a creature.
 * @param {Actor5e|null} actor
 * @returns {{effect: ActiveEffect, rule: MarkRule, source: Actor5e|null}[]}
 */
function _marks(actor) {
    if (!actor) return [];
    const found = [];
    const seen = new Set();
    const consider = (effect, fromActor) => {
        if (seen.has(effect.uuid) || !effect.active || effect.duration?.expired) return;
        seen.add(effect.uuid);
        const rule = _markRule(effect);
        if (!rule) return;
        if ((rule.scope !== "self") && !fromActor) return;
        const source = (effect.parent instanceof Item) ? actor : (effect.getSourceActor?.() ?? null);
        if ((rule.scope === "target") && _same(source, actor)) return;
        found.push({ effect, rule, source });
    };
    for (const effect of actor.effects ?? []) consider(effect, true);
    for (const effect of actor.appliedEffects ?? []) {
        if (effect.parent !== actor) consider(effect, false);
    }
    return found;
}

/**
 * Whether a token of the source actor on the target's scene is within some feet of the target. True when the
 * source or its token can't be found (nothing to check against).
 * @param {Actor5e|null} sourceActor
 * @param {Token|null} target
 * @param {number} feet
 * @returns {boolean}
 */
function _sourceWithin(sourceActor, target, feet) {
    if (!sourceActor || !target) return true;
    const tokens = sourceActor.getActiveTokens?.() ?? [];
    const onScene = tokens.filter(t => t.document?.parent === target.document?.parent);
    if (!onScene.length) return true;
    return onScene.some(t => areTokensWithin(t, target, feet));
}

/**
 * Whether a creature can't benefit from Invisible because of a mark (Faerie Fire, Starry Wisp).
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function _revealed(actor) {
    if (!getSetting("enableCombatMarks")) return false;
    return _marks(actor).some(m => m.rule.revealsInvisible);
}

// ── Attack rolls ──────────────────────────────────────────────────────

/**
 * Whether a rule's "who" / "versus" matches the other creature of the attack.
 * @param {string} who            "any" | "source" | "notSource"
 * @param {Actor5e|null} source   Source of the mark.
 * @param {Actor5e|null} other    The other creature (attacker or target), null without a single target.
 * @returns {boolean|null}         null when it can't be decided (no single target).
 */
function _matchesOther(who, source, other) {
    if (who === "any") return true;
    if (!other) return null;
    if (!source) return null;
    return (who === "source") ? _same(source, other) : !_same(source, other);
}

/**
 * Store the marks a roll uses up on its rolls.
 * @param {object} config
 * @param {ActiveEffect[]} effects
 */
function _rememberConsumed(config, effects) {
    if (!effects.length) return;
    for (const roll of config.rolls ?? []) {
        roll.options ??= {};
        roll.options[ROLL_OPTION] = Array.from(new Set([...(roll.options[ROLL_OPTION] ?? []), ...effects.map(e => e.uuid)]));
    }
}

/**
 * dnd5e.preRollAttack: Advantage and Disadvantage from marks on the target and on the attacker.
 * @param {object} config  Attack roll process configuration.
 */
function _onPreRollAttack(config) {
    try {
        if (!getSetting("enableCombatMarks")) return;
        const actor = config.subject?.actor;
        if (!actor) return;
        const workflow = getMidiWorkflow(config);
        let target = singleAttackTarget(workflow);
        const attacker = target ? attackerToken(actor, workflow) : null;
        if (target && attacker && ((attacker === target) || (attacker.document.parent !== target.document.parent))) target = null;
        const targetActor = target?.actor ?? null;
        const distance = (target && attacker) ? tokenDistance(attacker, target) : Infinity;

        const modes = { advantage: [], disadvantage: [] };
        const consumed = [];

        // Marks on the target
        for (const { effect, rule, source } of _marks(targetActor)) {
            const r = rule.against;
            if (!r || (_matchesOther(r.who, source, actor) !== true)) continue;
            if (rule.when && !rule.when({ attacker, attackerActor: actor, target, targetActor, distance, sourceActor: source })) continue;
            modes[r.mode].push(game.i18n.format("ND5T.RollModeSource.Target", { condition: effect.name || rule.label }));
            if (r.consume) consumed.push(effect);
        }

        // Marks on the attacker
        for (const { effect, rule, source } of _marks(actor)) {
            const r = rule.own;
            if (!r) continue;
            let match = _matchesOther(r.versus, source, targetActor);
            if (match && (r.versus === "notSource") && r.exemptTarget?.(targetActor)) match = false;
            if (match !== true) continue;
            modes[r.mode].push(game.i18n.format("ND5T.RollModeSource.Attacker", { condition: effect.name || rule.label }));
            if (r.consume) consumed.push(effect);
        }

        if (!modes.advantage.length && !modes.disadvantage.length) return;
        addRollModes(config, {
            advantage: modes.advantage.length > 0, disadvantage: modes.disadvantage.length > 0,
            advantageSource: modes.advantage, disadvantageSource: modes.disadvantage
        });
        _rememberConsumed(config, consumed);
        debug(`Combat Marks | ${actor.name} attacks${target ? ` ${target.name}` : ""}`, modes);
    } catch (err) {
        console.error(`${MODULE_ID} | Combat Marks: preRollAttack failed`, err);
    }
}

// ── Saving throws and ability checks ─────────────────────────────────

/**
 * The actor of a roll configuration's subject.
 * @param {object} config
 * @returns {Actor5e|null}
 */
function _subjectActor(config) {
    const subject = config?.subject;
    return (subject instanceof Actor) ? subject : (subject?.actor ?? null);
}

/**
 * Whether an item is one of the source's Channel Divinity options: the Channel Divinity feature itself, or an item
 * whose activities spend its uses.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isChannelDivinity(item) {
    const isCd = i => String(i?.system?.identifier ?? i?.identifier ?? "").startsWith("channel-divinity");
    if (isCd(item)) return true;
    for (const activity of item.system?.activities ?? []) {
        for (const target of activity.consumption?.targets ?? []) {
            if ((target.type === "itemUses") && target.target && isCd(item.actor?.items?.get(target.target))) return true;
        }
    }
    return false;
}

/**
 * Whether a save's source matches a rule's `from`.
 * @param {string|undefined} from
 * @param {Actor5e|null} markSource
 * @param {{item: Item5e|null, itemType: string|null}} saveSource
 * @returns {boolean}
 */
function _saveFromMatches(from, markSource, saveSource) {
    if (!from) return true;
    const item = saveSource.item;
    if (!markSource || !item?.actor || !_same(item.actor, markSource)) return false;
    const isSpell = (saveSource.itemType ?? item.type) === "spell";
    if (from === "sourceSpell") return isSpell;
    if (from === "sourceSpellOrChannelDivinity") return isSpell || _isChannelDivinity(item);
    return false;
}

/**
 * dnd5e.preRollSavingThrow (also concentration and death saves, which dnd5e rolls through rollSavingThrow): marks on
 * the creature making the save.
 * @param {object} config   Saving throw process configuration.
 * @param {object} _dialog
 * @param {object} message  Message configuration.
 */
function _onPreRollSave(config, _dialog, message) {
    try {
        if (!getSetting("enableCombatMarks")) return;
        const actor = _subjectActor(config);
        const marks = _marks(actor).filter(m => m.rule.saves);
        if (!marks.length) return;
        const ability = config.ability ?? null;
        let saveSource = null;
        const modes = { advantage: [], disadvantage: [] };
        const consumed = [];
        for (const { effect, rule, source } of marks) {
            const r = rule.saves;
            if (r.abilities && !r.abilities.includes(ability)) continue;
            if (r.from) {
                saveSource ??= resolveSaveSource(config, message);
                if (!_saveFromMatches(r.from, source, saveSource)) continue;
            }
            modes[r.mode].push(effect.name || rule.label);
            if (r.consume) consumed.push(effect);
        }
        if (!modes.advantage.length && !modes.disadvantage.length) return;
        addRollModes(config, {
            advantage: modes.advantage.length > 0, disadvantage: modes.disadvantage.length > 0,
            advantageSource: modes.advantage, disadvantageSource: modes.disadvantage
        });
        _rememberConsumed(config, consumed);
        debug(`Combat Marks | ${actor.name} saves${ability ? ` (${ability})` : ""}`, modes);
    } catch (err) {
        console.error(`${MODULE_ID} | Combat Marks: preRollSavingThrow failed`, err);
    }
}

/**
 * dnd5e.preRollAbilityCheck (checks, skills, tools, initiative): marks on the creature making the check.
 * @param {object} config  Ability check process configuration.
 */
function _onPreRollAbilityCheck(config) {
    try {
        if (!getSetting("enableCombatMarks")) return;
        const actor = _subjectActor(config);
        const modes = { advantage: [], disadvantage: [] };
        for (const { effect, rule } of _marks(actor)) {
            const r = rule.checks;
            if (!r || (r.abilities && !r.abilities.includes(config.ability))) continue;
            modes[r.mode].push(effect.name || rule.label);
        }
        if (!modes.advantage.length && !modes.disadvantage.length) return;
        addRollModes(config, {
            advantage: modes.advantage.length > 0, disadvantage: modes.disadvantage.length > 0,
            advantageSource: modes.advantage, disadvantageSource: modes.disadvantage
        });
        debug(`Combat Marks | ${actor.name} makes a check${config.ability ? ` (${config.ability})` : ""}`, modes);
    } catch (err) {
        console.error(`${MODULE_ID} | Combat Marks: preRollAbilityCheck failed`, err);
    }
}

// ── Used up ───────────────────────────────────────────────────────────

/**
 * dnd5e.rollAttack / rollSavingThrow: the roll uses up the marks remembered on it.
 * @param {D20Roll[]} rolls
 */
function _onRolled(rolls) {
    const uuids = rolls?.[0]?.options?.[ROLL_OPTION];
    if (!Array.isArray(uuids)) return;
    for (const uuid of uuids) {
        _removeMark(uuid).catch(err => console.error(`${MODULE_ID} | Combat Marks: could not remove a used mark`, err));
    }
}

/**
 * Remove a used mark: here when this client owns it, otherwise through the active GM.
 * @param {string} uuid
 */
async function _removeMark(uuid) {
    const effect = _fromUuid(uuid);
    if (!(effect instanceof ActiveEffect)) return;
    if (effect.isOwner) {
        debug(`Combat Marks | ${effect.name} on ${effect.parent?.name} is used up`);
        await deleteEffect(effect);
        return;
    }
    emitToActiveGM({ action: SOCKET_ACTION, uuid }, { notify: "ND5T.NoGMConnected" });
}

/**
 * Socket handler: the active GM removes a used mark. Only marks the rules use up can be removed this way, and only
 * at the request of a connected user.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if (!game.user.isActiveGM || !game.users.get(senderId)?.active) return;
    const effect = _fromUuid(data?.uuid);
    if (!(effect instanceof ActiveEffect) || !(effect.parent instanceof Actor)) return;
    const rule = _markRule(effect);
    if (!(rule?.against?.consume || rule?.own?.consume || rule?.saves?.consume)) return;
    await deleteEffect(effect);
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initCombatMarks() {
    setInvisibilityOverride(_revealed);
    Hooks.on("dnd5e.preRollAttack", _onPreRollAttack);
    Hooks.on("dnd5e.preRollSavingThrow", _onPreRollSave);
    Hooks.on("dnd5e.preRollAbilityCheck", _onPreRollAbilityCheck);
    Hooks.on("dnd5e.rollAttack", _onRolled);
    Hooks.on("dnd5e.rollSavingThrow", _onRolled);
}

registerSocketHandlers("Combat Marks", [SOCKET_ACTION], _onSocketMessage);

// ── Automation section: what this feature recognizes ──────────────────

/** The mark rules, for choosing one for a homebrew effect. @returns {MarkRule[]} */
export function getMarkRules() {
    return MARKS;
}

registerRecognition("enableCombatMarks", doc => {
    if (doc instanceof Item) {
        // Items only name the rule: their effects carry the mark
        const rules = doc.effects?.size ? RULES_BY_IDENTIFIER.get(doc.system?.identifier) : null;
        return rules ? { by: "identifier", id: doc.system.identifier, as: rules[0].label } : null;
    }
    const rule = (doc instanceof ActiveEffect) ? _markRule(doc) : null;
    if (!rule) return null;
    const item = _sourceItem(doc);
    return { by: item ? "source" : "name", as: rule.label, values: { mark: rule.id }, customizable: true };
}, { key: "combatMark" });
