/**
 * Feature: Guiding Bolt Automation
 * Description: The next attack roll against a creature hit by Guiding Bolt has Advantage, which uses up the mark.
 *              The target is marked when the spell's damage is applied, if nothing else applies the spell's effect.
 *
 * @introduced v14.140.0
 * @updated v14.147.0 (the GM only removes a mark for a user who targets the marked creature)
 * @updated v14.155.1 (socket requests sent only to the active GM; a notice when no GM is connected)
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * The PHB spell (identifier `guiding-bolt`, 2014 and 2024 alike here) has an effect "Guiding Bolt" on its attack
 * activity: no changes, the Marked status, expiry `sourceEnd` (dnd5e ends it at the end of the caster's next turn, or
 * when time passes out of combat). The Advantage itself isn't automated by dnd5e.
 *
 * - Marking (`dnd5e.applyDamage`, applying client, which owns the target): the spell's effect is applied with the
 *   damage by Apply Attack Effects with Damage, by midi-qol (its item effects setting), or by hand from the effect
 *   tray. When none of those would do it (the feature off, midi-qol not applying effects, or a spell without an
 *   effect, e.g. homebrew), this feature applies a copy of the spell's effect (or its own, with the same expiry).
 *   Not on a recorded miss, healing or damage applied at ×0. A mark from the same caster is replaced.
 * - Advantage (`dnd5e.preRollAttack`, attacker's client): an attack with a single target that has an active Guiding
 *   Bolt mark gets Advantage (dnd5e's roll dialog then defaults to it; Disadvantage still cancels it). Marks are
 *   recognized by this module's flag, by the spell they came from (`system.origin` item or activity, or `origin`),
 *   or by the English effect name as fallback.
 * - Used up (`dnd5e.rollAttack`): that attack roll removes the mark, hit or miss, whichever button was clicked.
 *   The attacker's client deletes it when it owns the target, otherwise the active GM through the socket.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getMidiWorkflow, isMidiActive, midiAppliesItemEffects } from "../../utils/module-compat.js";
import { addRollModes, singleAttackTarget } from "../../utils/attack-context.js";
import { getAttackForMessage, getUsageCard } from "../../utils/attack-lookup.js";
import { deleteEffect } from "../../utils/effect-deletion.js";
import { registerSocketHandlers, emitToActiveGM } from "../../utils/socket-router.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

const FLAG = "guidingBolt";
const ROLL_OPTION = "nd5tGuidingBolt";
const SOCKET_ACTION = "guidingBoltRemove";
const IDENTIFIER = "guiding-bolt";
const NAME = /^guiding bolt$/i;
const DEFAULT_ICON = "icons/magic/light/beam-rays-yellow.webp";

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Whether an item is Guiding Bolt.
 * @param {Item5e|null} item
 * @returns {boolean}
 */
function _isGuidingBolt(item) {
    if (item?.type !== "spell") return false;
    return (item.system?.identifier === IDENTIFIER) || NAME.test((item.name ?? "").trim());
}

/**
 * The item an effect came from, if it can be found.
 * @param {ActiveEffect} effect
 * @returns {Item5e|null}
 */
function _sourceItem(effect) {
    const o = effect.system?.origin ?? {};
    for (const uuid of [o.item, o.activity, effect.origin]) {
        if (!uuid || (typeof uuid !== "string")) continue;
        const doc = fromUuidSync(uuid, { strict: false });
        const item = (doc instanceof Item) ? doc : (doc?.item ?? doc?.parent ?? null);
        if (item instanceof Item) return item;
    }
    return null;
}

/**
 * Whether an effect is a Guiding Bolt mark.
 * @param {ActiveEffect} effect
 * @returns {boolean}
 */
function _isMark(effect) {
    if (effect.getFlag?.(MODULE_ID, FLAG)) return true;
    if (NAME.test((effect.name ?? "").trim())) return true;
    return _isGuidingBolt(_sourceItem(effect));
}

/**
 * The creature's active Guiding Bolt mark.
 * @param {Actor5e|null} actor
 * @returns {ActiveEffect|null}
 */
function _activeMark(actor) {
    if (!actor?.effects?.size) return null;
    return actor.effects.find(e => e.active && !e.duration?.expired && _isMark(e)) ?? null;
}

// ── Advantage ─────────────────────────────────────────────────────────

/**
 * dnd5e.preRollAttack: Advantage against a creature marked by Guiding Bolt.
 * @param {object} config  Attack roll process configuration.
 */
function _onPreRollAttack(config) {
    try {
        if (!getSetting("enableGuidingBolt")) return;
        const target = singleAttackTarget(getMidiWorkflow(config));
        const mark = _activeMark(target?.actor);
        if (!mark) return;
        addRollModes(config, { advantage: true, source: mark.name });
        for (const roll of config.rolls ?? []) {
            roll.options ??= {};
            roll.options[ROLL_OPTION] = mark.uuid;
        }
        debug(`Guiding Bolt | ${target.name} is marked: Advantage for ${config.subject?.actor?.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Guiding Bolt: could not add Advantage`, err);
    }
}

/**
 * dnd5e.rollAttack: the attack roll uses up the mark, hit or miss.
 * @param {D20Roll[]} rolls
 */
function _onRollAttack(rolls) {
    const uuid = rolls?.[0]?.options?.[ROLL_OPTION];
    if (uuid) _removeMark(uuid).catch(err => console.error(`${MODULE_ID} | Guiding Bolt: could not remove the mark`, err));
}

/**
 * Remove a mark: here when this client owns the creature, otherwise through the active GM.
 * @param {string} uuid
 */
async function _removeMark(uuid) {
    const effect = fromUuidSync(uuid, { strict: false });
    if (!effect) return;
    if (effect.isOwner) {
        await deleteEffect(effect);
        return;
    }
    emitToActiveGM({ action: SOCKET_ACTION, userId: game.users.activeGM?.id, uuid }, { notify: "ND5T.NoGMConnected" });
}

/**
 * Socket handler: the active GM removes a used-up mark. Only Guiding Bolt marks can be removed this way, and only
 * by a user who targets the marked creature (the attack that used the mark was rolled against their target).
 * @param {object} data
 * @param {string} senderId  Set by the server.
 */
async function _onSocketMessage(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM) return;
    const sender = game.users.get(senderId);
    const effect = fromUuidSync(data.uuid, { strict: false });
    if (!sender || !(effect instanceof ActiveEffect) || !(effect.parent instanceof Actor) || !_isMark(effect)) return;
    const targetsCreature = sender.isGM || [...sender.targets].some(t => t.actor === effect.parent);
    if (!targetsCreature) {
        debug(`Guiding Bolt | Ignored removal of ${effect.parent.name}'s mark from ${sender.name}: not their target`);
        return;
    }
    await deleteEffect(effect);
}

// ── Marking ───────────────────────────────────────────────────────────

/**
 * Whether something else applies the spell's effect with the damage.
 * @param {ChatMessage} usage
 * @returns {boolean}
 */
function _effectAppliedElsewhere(usage) {
    if (!Array.isArray(usage.system?.effects) || !usage.system.effects.length) return false;
    if (isMidiActive()) return midiAppliesItemEffects();
    return Boolean(getSetting("enableAttackEffectsOnDamage"));
}

/**
 * Whether the attack roll behind a damage card recorded a miss against the creature (only with a known AC).
 * @param {ChatMessage} message
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isMiss(message, actor) {
    const attack = getAttackForMessage(message);
    const roll = attack?.rolls?.[0];
    if (!roll) return false;
    const descriptor = (attack.system?.targets ?? []).find(t => (t.actor === actor.uuid)
        || (t.token && (fromUuidSync(t.token, { strict: false })?.actor === actor)));
    return Boolean(descriptor) && Number.isFinite(descriptor.ac) && !roll.isCritical
        && (roll.isFumble || (roll.total < descriptor.ac));
}

/**
 * The mark's effect data: the spell's own effect when it has one, else this module's.
 * @param {ChatMessage} usage
 * @param {Activity} activity
 * @param {Actor5e} caster
 * @returns {object}
 */
function _markData(usage, activity, caster) {
    const item = activity.item;
    const uuid = usage.system?.effects?.[0];
    let source = uuid ? fromUuidSync(uuid, { relative: item, strict: false }) : null;
    if (!(source instanceof ActiveEffect) && uuid) {
        const { id, type } = foundry.utils.parseUuid(uuid, { relative: item }) ?? {};
        source = (type === "ActiveEffect") ? (item.effects.get(id) ?? null) : null;
    }
    const data = source ? source.toObject() : {
        name: item.name,
        img: item.img || DEFAULT_ICON,
        description: game.i18n.localize("ND5T.GuidingBolt.EffectDescription"),
        statuses: CONFIG.statusEffects.some(s => s.id === "marked") ? ["marked"] : []
    };
    delete data._id;
    return foundry.utils.mergeObject(data, {
        transfer: false,
        disabled: false,
        origin: item.uuid,
        duration: { value: null, units: "seconds", expiry: "sourceEnd" },
        system: { origin: { actor: caster.uuid, item: item.uuid, activity: activity.uuid, message: usage.uuid } },
        flags: { [MODULE_ID]: { [FLAG]: { source: caster.uuid } } }
    });
}

/**
 * dnd5e.applyDamage: mark the creature hit by Guiding Bolt when nothing else applies the spell's effect.
 * @param {Actor5e} actor
 * @param {number} amount
 * @param {object} [options]  Damage application options; `origin` / `originatingMessage` is the damage or usage card.
 */
async function _onApplyDamage(actor, amount, options = {}) {
    try {
        if (!getSetting("enableGuidingBolt") || !(actor instanceof Actor) || !actor.isOwner) return;
        if ((amount < 0) || (options.multiplier === 0)) return;
        let message = options.origin ?? options.originatingMessage;
        if (typeof message === "string") message = game.messages.get(message) ?? fromUuidSync(message, { strict: false });
        if (!(message instanceof ChatMessage)) return;
        const usage = getUsageCard(message) ?? message;
        const activity = usage.getAssociatedActivity?.() ?? null;
        if ((activity?.type !== "attack") || !_isGuidingBolt(activity.item)) return;
        if (_effectAppliedElsewhere(usage) || _isMiss(message, actor)) return;
        const caster = activity.actor ?? usage.getAssociatedActor?.();
        if (!caster || (caster.uuid === actor.uuid)) return;

        const old = actor.effects.filter(e => _isMark(e) && (e.getSourceActor?.()?.uuid === caster.uuid)).map(e => e.id);
        if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old.filter(id => actor.effects.has(id)));
        await ActiveEffect.implementation.create(_markData(usage, activity, caster), { parent: actor });
        debug(`Guiding Bolt | ${caster.name} marked ${actor.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Guiding Bolt: could not mark the target`, err);
    }
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initGuidingBolt() {
    Hooks.on("dnd5e.preRollAttack", _onPreRollAttack);
    Hooks.on("dnd5e.rollAttack", _onRollAttack);
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
}

registerSocketHandlers("Guiding Bolt", [SOCKET_ACTION], _onSocketMessage);

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableGuidingBolt", itemRecognizer({ identifiers: [IDENTIFIER], names: NAME }, { types: ["spell"] }));
