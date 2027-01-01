/**
 * Feature: Damage Hooks
 * Description: Rules that happen when damage is applied: Hit Point Maximum Reduction (Life Drain and ≈20 more monster
 *              attacks, Harm), Lifesteal (Vampiric Touch, the Vampire's Bite…), Retaliation Damage (Armor of Agathys,
 *              Fire Shield) and Effects That End on Damage (Sleep, Hypnotic Pattern, Drow Poison…). Each has its own
 *              setting.
 *
 * @introduced v14.146.0
 * @updated v14.147.0 (Answered-prompt lookup cached instead of scanning the chat log)
 * @updated v14.150.0 (maximum reduction as an Active Effect that ends on a Long Rest)
 * @updated v14.151.0 (shorter effect name; applied roll cards render with the apply tray collapsed)
 * @updated v14.155.1 (apply requests sent only to the active GM)
 * @updated v14.179.0 (shown in the Automation section)
 * @updated v14.181.0 (maximum reductions from different sources combine in one effect)
 *
 * Overview
 *  - `dnd5e.calculateDamage` (source.js): the damage per type after resistances is remembered, for rules that only
 *    count one type ("equal to the Necrotic damage taken").
 *  - `dnd5e.preApplyDamage` (applying client; midi-qol calls it too, on the GM): the creature's Hit Points before the
 *    damage are kept, and current Hit Points are lowered to the reduced maximum in the same update (drain.js).
 *  - `dnd5e.applyDamage` (applying client, once the update is saved): the maximum reduction effect, the attacker's
 *    healing roll, Armor of Agathys
 *    tracking and the retaliation damage roll of Fire Shield and Armor of Agathys (retaliation.js).
 *  - `dnd5e.damageActor` (every client; acts on the active GM): effects that end when the creature takes damage
 *    (end-on-damage.js). Fires for every loss of Hit Points, also from the sheet or the token bar.
 *  - Healing and retaliation damage are never applied directly: they are rolls on D&D 5e damage / healing cards that
 *    target the creature, prompted with a Roll button or rolled automatically (setting `damageHooksRollMode`,
 *    rolls.js), and applied from the card's tray.
 *
 * Which items: known identifiers, otherwise English rules text (rules.js); this module's item flags `maxHpDrain`,
 * `lifesteal`, effect flags `retaliation`, `endOnDamage` for homebrew. Items automated by midi-qol (`maxHpDrain`
 * flag) or CAT (macros) are left to them.
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { damageSource, isLeftToMidi, rememberCalculation } from "./source.js";
import { finishDrain, prepareDrain } from "./drain.js";
import { AGATHYS_FLAG, checkAgathysEnded, checkRetaliation, trackAgathys } from "./retaliation.js";
import { initRollCards } from "./rolls.js";
import { endEffectsOnDamage } from "./end-on-damage.js";

/** Per damage application (options object), per creature uuid: its state before and what to do after. */
const _applications = new WeakMap();

/**
 * dnd5e.preApplyDamage: keep the creature's state and lower its maximum.
 * @param {Actor5e} actor
 * @param {number} amount
 * @param {object} updates
 * @param {object} options
 */
function _onPreApplyDamage(actor, amount, updates, options) {
    try {
        if (!actor?.system?.attributes?.hp || !options || (typeof options !== "object")) return;
        const retaliationOn = getSetting("enableRetaliationDamage");
        if (!retaliationOn && !getSetting("enableMaxHpReduction") && !getSetting("enableLifesteal")) return;
        const source = damageSource(options);
        if (!source?.item || isLeftToMidi(source.item)) return;
        const hp = actor.system.attributes.hp;
        const context = {
            source,
            tempBefore: Number(hp.temp) || 0,
            agathys: actor.getFlag(MODULE_ID, AGATHYS_FLAG) ?? null,
            drain: (amount > 0) ? prepareDrain(actor, updates, options, source) : null
        };
        if (!_applications.has(options)) _applications.set(options, new Map());
        _applications.get(options).set(actor.uuid, context);
    } catch (err) {
        console.error(`${MODULE_ID} | Damage Hooks: could not prepare the damage`, err);
    }
}

/**
 * dnd5e.applyDamage: heal the attacker, track Armor of Agathys, retaliate.
 * @param {Actor5e} actor
 * @param {number} amount
 * @param {object} options
 */
async function _onApplyDamage(actor, amount, options) {
    const context = _applications.get(options)?.get(actor?.uuid);
    if (!context) return;
    _applications.get(options).delete(actor.uuid);
    try {
        if (context.drain) await finishDrain(actor, context.drain, context.source);
        if (getSetting("enableRetaliationDamage")) {
            await trackAgathys(actor, context.source, context.tempBefore);
            if (amount > 0) await checkRetaliation(actor, options, context.source, context);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Damage Hooks failed`, err);
    }
}

/**
 * dnd5e.damageActor: effects that end on damage (active GM).
 * @param {Actor5e} actor
 * @param {{total: number}} changes
 */
function _onDamageActor(actor, changes) {
    if (!game.user.isActiveGM || !getSetting("enableEndOnDamage") || !(changes?.total < 0)) return;
    endEffectsOnDamage(actor).catch(err => console.error(`${MODULE_ID} | Damage Hooks: could not end effects`, err));
}

/**
 * updateActor: Armor of Agathys ends when its Temporary Hit Points are gone (active GM).
 * @param {Actor5e} actor
 * @param {object} changes
 */
function _onUpdateActor(actor, changes) {
    if (!game.user.isActiveGM || !foundry.utils.hasProperty(changes, "system.attributes.hp.temp")) return;
    checkAgathysEnded(actor).catch(err => console.error(`${MODULE_ID} | Damage Hooks: Armor of Agathys`, err));
}

/**
 * Initialize Damage Hooks. Called once during the "setup" phase from main.js.
 */
export function initDamageHooks() {
    Hooks.on("dnd5e.calculateDamage", rememberCalculation);
    Hooks.on("dnd5e.preApplyDamage", _onPreApplyDamage);
    Hooks.on("dnd5e.applyDamage", (actor, amount, options) => {
        _onApplyDamage(actor, amount, options).catch(err => console.error(`${MODULE_ID} | Damage Hooks failed`, err));
    });
    Hooks.on("dnd5e.damageActor", _onDamageActor);
    Hooks.on("updateActor", _onUpdateActor);
    initRollCards();
    debug("Damage Hooks | Initialized");
}

