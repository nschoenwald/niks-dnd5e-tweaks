/**
 * Feature: Life Domain Automation
 * Description: Supreme Healing maximizes the healing dice of spells cast with a spell slot, and Blessed Healer heals
 * the cleric after a slot-cast healing spell on others.
 *
 * @introduced v14.138.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * The PHB items leave both to the players (Supreme Healing has no automation, Blessed Healer a self-heal activity whose
 * scaling must be set by hand). Disciple of Life is a Conditional Damage Bonus (`conditional-damage/spell-bonuses.js`).
 * Features are found by identifier (`supreme-healing`, `blessed-healer`), the English name as fallback; the 2014 and
 * 2024 versions work the same way here.
 *
 * - Supreme Healing (`dnd5e.postDamageRollConfiguration`, after the roll dialog): the healing rolls of a spell cast with
 *   a spell slot by a creature with the feature get `min<faces>` on every die, so each shows its highest number, as
 *   Perfect Poisoner does. Temporary Hit Points and the rolls added by Conditional Damage Bonuses stay as they are.
 *   Limited to slot-cast spells on request (the 2024 text also names Channel Divinity).
 * - Blessed Healer (`dnd5e.postUseActivity`, on the casting client): a heal activity restoring Hit Points of a spell
 *   cast with a spell slot, whose card targets (or the user's targets) include a creature other than the caster, heals
 *   the caster by 2 + the slot's level once, with a short chat card. The cast spell's item is already scaled to the
 *   slot there.
 */
import { MODULE_ID, debug, getSetting, isFeatureActive } from "../../context.js";
import { castWithSlot } from "../../utils/spell-casting.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

// ── Recognition ───────────────────────────────────────────────────────

/**
 * A feature of the actor by identifier, or English name as fallback.
 * @param {Actor5e|null} actor
 * @param {string} identifier
 * @param {RegExp} name
 * @returns {Item5e|null}
 */
function _feature(actor, identifier, name) {
    return actor?.items?.find(i => (i.type === "feat")
        && ((i.system?.identifier === identifier) || name.test((i.name ?? "").replace(/[‘’`]/g, "'").trim()))) ?? null;
}

// ── Supreme Healing ───────────────────────────────────────────────────

/**
 * Maximize the healing dice of a slot-cast spell.
 * @param {DamageRoll[]} rolls  The configured rolls, not yet evaluated.
 * @param {object} config       Roll process configuration (`subject` is the activity).
 */
function _onPostDamageRollConfiguration(rolls, config) {
    try {
        const activity = config?.subject;
        const item = activity?.item;
        if (!castWithSlot(item, activity) || !getSetting("lifeDomainSupremeHealing")) return;
        if (!isFeatureActive("enableLifeDomain", "clientEnableLifeDomain")) return;
        if (!_feature(activity.actor, "supreme-healing", /^supreme healing$/i)) return;
        let count = 0;
        for (const roll of rolls ?? []) {
            if ((roll.options?.type !== "healing") || roll.options?._nd5tConditionalId || roll.options?._nd5tInactive) continue;
            let changed = false;
            for (const term of roll.terms ?? []) {
                if (!(term instanceof foundry.dice.terms.Die) || !(term.faces > 1)) continue;
                term.modifiers = [...(term.modifiers ?? []), `min${term.faces}`];
                changed = true;
            }
            if (changed) {
                roll.resetFormula?.();
                roll.options.nd5tSupremeHealing = true;
                count++;
            }
        }
        if (count) debug(`Life Domain | Supreme Healing maximized ${count} healing roll(s) of ${item.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Life Domain: Supreme Healing failed`, err);
    }
}

// ── Blessed Healer ────────────────────────────────────────────────────

/**
 * Whether an activity restores Hit Points (not only temporary ones).
 * @param {Activity} activity
 * @returns {boolean}
 */
function _restoresHitPoints(activity) {
    if ((activity?.type !== "heal") || !activity.healing?.formula) return false;
    const types = activity.healing.types ?? new Set();
    return types.has?.("healing") ?? Array.from(types).includes("healing");
}

/**
 * The actors a usage card targets, else the user's targets.
 * @param {ChatMessage|null} message
 * @returns {Actor5e[]}
 */
function _targets(message) {
    const descriptors = message?.system?.targets ?? [];
    if (descriptors.length) return descriptors.map(t => fromUuidSync(t.uuid, { strict: false })).filter(Boolean);
    return Array.from(game.user.targets ?? []).map(t => t.actor).filter(Boolean);
}

/**
 * After a slot-cast healing spell on someone else, heal the caster by 2 + the slot's level.
 * @param {Activity} activity  The used activity, its item scaled to the slot.
 * @param {object} usageConfig
 * @param {object} results
 */
async function _onPostUseActivity(activity, usageConfig, results) {
    try {
        const actor = activity?.actor;
        const item = activity?.item;
        if (!actor?.isOwner || !castWithSlot(item, activity) || !_restoresHitPoints(activity)) return;
        if (!getSetting("lifeDomainBlessedHealer") || !isFeatureActive("enableLifeDomain", "clientEnableLifeDomain")) return;
        const feature = _feature(actor, "blessed-healer", /^blessed healer$/i);
        if (!feature) return;
        const others = _targets(results?.message).filter(a => a.uuid !== actor.uuid);
        if (!others.length) return;

        const level = Number(item.system.level) || 1;
        const amount = 2 + level;
        const hp = actor.system?.attributes?.hp;
        if (!hp) return;
        const before = hp.value;
        await actor.applyDamage([{ value: amount, type: "healing" }]);
        const gained = Math.max(0, (actor.system.attributes.hp.value ?? before) - before);

        await ChatMessage.implementation.create({
            speaker: ChatMessage.implementation.getSpeaker({ actor, token: activity.getUsageToken?.() }),
            content: `<div class="dnd5e chat-card nd5t-blessed-healer"><p>${foundry.utils.escapeHTML(game.i18n.format(
                "ND5T.LifeDomain.BlessedHealer", { name: actor.name, amount, gained, spell: item.name }))}</p></div>`
        });
        debug(`Life Domain | Blessed Healer: ${actor.name} regains ${gained} of ${amount} HP after ${item.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Life Domain: Blessed Healer failed`, err);
    }
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initLifeDomain() {
    Hooks.on("dnd5e.postDamageRollConfiguration", _onPostDamageRollConfiguration);
    Hooks.on("dnd5e.postUseActivity", _onPostUseActivity);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableLifeDomain", itemRecognizer([
    { identifiers: ["supreme-healing"], names: /^supreme healing$/i }, { identifiers: ["blessed-healer"], names: /^blessed healer$/i }
], { types: ["feat"] }));
