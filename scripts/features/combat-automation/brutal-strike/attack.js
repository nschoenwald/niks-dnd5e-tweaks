/**
 * Brutal Strike: The attack roll dialog checkbox, prompts for skipped dialogs, the extra damage.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { getMidiWorkflow } from "../../../utils/module-compat.js";
import { isActorReckless, RECKLESS_FIELD, setDialogFieldHint } from "../reckless-attack.js";
import { getBrutalStrikeFormula } from "../conditional-damage/index.js";
import { FIELD, PENDING_TTL, _applied, _brutal, _pending, usedTurn } from "./rules.js";
import { brutalHint, combatOf, expectedOffer, _offer, targetsAllowed, turnKey } from "./turns.js";
import { requestPicker } from "./picker.js";
import { addSunderingBonus, removeEffectByUuid } from "./effects.js";

/**
 * dnd5e.preRollAttack: Sundering Blow's +5, the Brutal Strike offer, and the mark from a prompt.
 * Runs after Reckless Attack's hook, so its offer is known.
 * @param {object} config  Attack roll process configuration.
 */
export function onPreRollAttack(config) {
    try {
        const actor = config.subject?.actor;
        if (!actor) return;
        if (_applied.size) addSunderingBonus(config, actor);
        if (!_offer(actor)) return;
        if (config[FIELD]) {
            // Chosen in a prompt before a skipped dialog
            for (const roll of config.rolls ?? []) {
                roll.options ??= {};
                roll.options[FIELD] = true;
            }
            debug(`Brutal Strike | ${actor.name} uses Brutal Strike`);
        } else if (config.nd5tRecklessOffer || isActorReckless(actor)) {
            config.nd5tBrutalOffer = true;
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: preRollAttack failed`, err);
    }
}

/**
 * Reckless extension: the Brutal Strike checkbox in the attack roll dialog.
 * @param {AttackRollConfigurationDialog} app
 * @param {object} context
 */
export function _dialogFields(app, context) {
    if (!app.config?.nd5tBrutalOffer) return;
    const feature = _brutal(app.config.subject?.actor);
    if (!feature) return;
    const checked = app.form?.querySelector(`input[name="${FIELD}"]`)?.checked ?? false;
    context.fields ??= [];
    context.fields.push({
        field: new foundry.data.fields.BooleanField({
            label: feature.item.name || game.i18n.localize("ND5T.BrutalStrike.Label"),
            hint: app.nd5tBrutalHint ?? game.i18n.localize("ND5T.BrutalStrike.DialogHint")
        }),
        name: FIELD,
        value: checked
    });
}

/**
 * The advantage mode the dialog shows without Brutal Strike.
 * @param {object} process
 * @param {object} rollConfig
 * @param {boolean} reckless  Reckless Attack ticked on this roll.
 * @returns {number}
 */
function _advantageMode(process, rollConfig, reckless) {
    const ADV = CONFIG.Dice.D20Roll.ADV_MODE;
    const advantage = Boolean(rollConfig.options?.advantage || process.advantage || reckless);
    const disadvantage = Boolean(rollConfig.options?.disadvantage || process.disadvantage);
    if (advantage && !disadvantage) return ADV.ADVANTAGE;
    if (!advantage && disadvantage) return ADV.DISADVANTAGE;
    return ADV.NORMAL;
}

/** Dialog → the Brutal Strike / Reckless Attack checkbox states of its last build. */
const _dialogState = new WeakMap();

/**
 * dnd5e.postBuildAttackRollConfig: follow the checkbox when the dialog (re)builds a roll. Runs after Reckless Attack's.
 * Brutal Strike needs Reckless Attack: ticking it also ticks Reckless Attack (when that is offered on this roll), and
 * unticking Reckless Attack unticks it.
 * @param {object} process
 * @param {object} config
 * @param {number} index
 * @param {object} [options]
 * @param {RollConfigurationDialog} [options.app]
 * @param {FormDataExtended} [options.formData]
 */
export function onPostBuildAttackRollConfig(process, config, index, { app, formData } = {}) {
    try {
        if (!app || !process?.nd5tBrutalOffer) return;
        const actor = process.subject?.actor;
        const rollConfig = process.rolls?.[index];
        const ability = config.options?.ability ?? process.ability;
        const recklessInput = app.form?.querySelector(`input[name="${RECKLESS_FIELD}"]`) ?? null;
        const recklessOffered = Boolean(process.nd5tRecklessOffer && recklessInput && !recklessInput.disabled);
        const alreadyReckless = !process.nd5tRecklessOffer && isActorReckless(actor);
        const disadvantage = Boolean(rollConfig?.options?.disadvantage || process.disadvantage);
        // Never disabled: the reasons the rules don't expect it go into the hint, and a tick is the player's call
        if (index === 0) {
            const reasons = brutalHint(process, { ability, reckless: alreadyReckless || recklessOffered, disadvantage });
            app.nd5tBrutalHint = [game.i18n.localize("ND5T.BrutalStrike.DialogHint"), reasons].filter(Boolean).join(" ");
            setDialogFieldHint(app, FIELD, app.nd5tBrutalHint);
        }
        const input = app.form?.querySelector(`input[name="${FIELD}"]`);

        let checked = formData?.object?.[FIELD] === true;
        let recklessTicked = recklessOffered && (formData?.object?.[RECKLESS_FIELD] === true);
        if (checked && recklessOffered && !recklessTicked) {
            // Reckless Attack was just unticked while Brutal Strike stayed ticked: Brutal Strike goes too.
            // Otherwise Brutal Strike was just ticked: Reckless Attack comes with it.
            const previous = _dialogState.get(app);
            if (previous?.brutal && previous.reckless) {
                checked = false;
                if (input) input.checked = false;
            } else {
                recklessTicked = true;
                recklessInput.checked = true;
                // Reckless Attack's hook already ran for this build without the tick: mark the roll here
                config.options ??= {};
                config.options[RECKLESS_FIELD] = true;
            }
        }
        if (index === 0) _dialogState.set(app, { brutal: checked, reckless: recklessTicked });

        config.options ??= {};
        if (checked) config.options[FIELD] = true;
        else delete config.options[FIELD];

        if (!rollConfig) return;
        rollConfig.options ??= {};
        // Brutal Strike forgoes Advantage; Disadvantage from elsewhere stays
        const mode = checked
            ? (disadvantage ? CONFIG.Dice.D20Roll.ADV_MODE.DISADVANTAGE : CONFIG.Dice.D20Roll.ADV_MODE.NORMAL)
            : _advantageMode(process, rollConfig, recklessTicked);
        if (rollConfig.options.advantageMode === mode) return;
        rollConfig.options.advantageMode = mode;
        const isOpen = () => app.state === foundry.applications.api.ApplicationV2.RENDER_STATES.RENDERED;
        if (isOpen()) queueMicrotask(() => isOpen() && app.render({ parts: ["buttons"] }));
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: postBuildAttackRollConfig failed`, err);
    }
}

/**
 * Remember a Brutal Strike attack for its damage roll, before it is evaluated. dnd5e creates the attack's chat card
 * before `dnd5e.rollAttack`, and Prompt / Auto-Roll Attack Damage (or another module) can start the damage roll
 * from that card, so waiting for `dnd5e.rollAttack` is too late.
 * @param {AttackActivity|null} activity
 * @param {D20Roll} roll
 */
function _remember(activity, roll) {
    const actor = activity?.actor;
    if (!actor) return;
    _pending.set(actor.uuid, {
        activityUuid: activity.uuid,
        roll,
        targets: Array.from(game.user.targets, t => t.document?.uuid).filter(Boolean),
        time: Date.now(),
        damage: false
    });
}

/**
 * dnd5e.postAttackRollConfiguration: a Brutal Strike roll forgoes Advantage, whatever button was clicked. A roll
 * with Disadvantage keeps it (and the choice: the player ticked it knowingly).
 * @param {D20Roll[]} rolls
 */
export function onPostAttackRollConfiguration(rolls, config) {
    try {
        const ADV = CONFIG.Dice.D20Roll.ADV_MODE;
        for (const roll of rolls ?? []) {
            if (!roll.options?.[FIELD]) continue;
            roll.options.advantage = false;
            const disadvantage = (roll.options.advantageMode === ADV.DISADVANTAGE) || roll.options.disadvantage;
            if (!disadvantage && (roll.options.advantageMode !== ADV.NORMAL)) {
                roll.options.advantageMode = ADV.NORMAL;
                roll.d20?.applyAdvantage(ADV.NORMAL);
                roll.resetFormula();
            }
            _remember(config?.subject, roll);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: postAttackRollConfiguration failed`, err);
    }
}

// ── Prompts for skipped dialogs ───────────────────────────────────────

/**
 * Reckless extension: "Reckless + Brutal Strike" in the Reckless prompt of a first attack.
 * @param {Actor5e} actor
 * @param {AttackActivity} activity
 * @param {{ability: string}} choices
 * @returns {object|null}
 */
export function _promptChoice(actor, activity, choices) {
    if ((choices.ability !== "str") || !expectedOffer(actor) || !targetsAllowed({})) return null;
    return {
        action: "brutalStrike",
        label: game.i18n.localize("ND5T.BrutalStrike.PromptRecklessAndBrutal"),
        icon: "fa-solid fa-hammer-crash",
        apply: config => { config[FIELD] = true; }
    };
}

/**
 * Reckless extension: on a later attack of the turn with a skipped dialog, ask whether to use Brutal Strike.
 * @param {AttackActivity} activity
 * @param {object} config
 * @param {{ability: string}} choices
 */
export async function _skippedPrompt(activity, config, choices) {
    if (config[FIELD] || (choices.ability !== "str")) return;
    const actor = activity.actor;
    // Out of combat there are no turns, so a "No" would be asked on every attack
    if (!combatOf(actor) || !getSetting("brutalStrikeFollowPrompt")) return;
    const feature = expectedOffer(actor);
    if (!feature || !isActorReckless(actor) || !targetsAllowed(config)) return;
    const result = await foundry.applications.api.DialogV2.confirm({
        window: { title: feature.item.name || game.i18n.localize("ND5T.BrutalStrike.Label"), icon: "fa-solid fa-hammer-crash" },
        content: `<p>${game.i18n.format("ND5T.BrutalStrike.Prompt", { name: foundry.utils.escapeHTML(actor.name) })}</p>`,
        rejectClose: false,
        modal: true
    });
    if (result === true) config[FIELD] = true;
}

// ── After the attack ──────────────────────────────────────────────────

/**
 * dnd5e.rollAttack: use up Sundered, count the turn, and remember the attack for its damage roll, hit or miss.
 * @param {D20Roll[]} rolls
 * @param {object} data
 * @param {AttackActivity|null} data.subject
 */
export function onRollAttack(rolls, { subject } = {}) {
    try {
        const roll = rolls?.[0];
        if (!roll) return;
        if (roll.options?.nd5tSundered) removeEffectByUuid(roll.options.nd5tSundered);
        const actor = subject?.actor;
        if (!actor) return;
        if (!roll.options?.[FIELD]) {
            // A new attack without Brutal Strike: its damage must not pick up an earlier Brutal Strike
            _pending.delete(actor.uuid);
            return;
        }
        const combat = combatOf(actor);
        if (combat) usedTurn.set(actor.uuid, turnKey(combat));

        // No hit check: the attack may hit although Foundry thinks it missed (cover, forgotten bonuses)
        // Remembered in postAttackRollConfiguration; a damage roll may already have used it (auto-rolled damage)
        const pending = _pending.get(actor.uuid);
        if (pending?.activityUuid === subject.uuid) pending.roll = roll;
        else _remember(subject, roll);
        debug(`Brutal Strike | ${actor.name} attacked${pending?.damage ? ", extra damage already added" : ": waiting for the damage roll"}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: rollAttack failed`, err);
    }
}

/**
 * The pending Brutal Strike of a damage roll's activity, or null.
 * @param {Activity} activity
 * @returns {object|null}
 */
function _pendingFor(activity) {
    const actor = activity?.actor;
    const pending = actor ? _pending.get(actor.uuid) : null;
    if (!pending || (pending.activityUuid !== activity.uuid)) return null;
    if ((Date.now() - pending.time) > PENDING_TTL) {
        _pending.delete(actor.uuid);
        return null;
    }
    return pending;
}

/**
 * dnd5e.preRollDamage: add the extra damage to the damage roll of a Brutal Strike attack (hit or not by Foundry's count).
 * @param {object} config  Damage roll process configuration.
 */
export function onPreRollDamage(config) {
    try {
        if (!_pending.size || (config.hookNames && !config.hookNames.includes("damage"))) return;
        const activity = config.subject;
        const pending = _pendingFor(activity);
        if (!pending || pending.damage) return;
        const actor = activity.actor;

        // midi-qol's hit targets when it has any; otherwise the attack's targets (damage rolled on a "miss")
        const workflow = getMidiWorkflow(config);
        if (workflow) {
            const hits = Array.from(workflow.hitTargets ?? [], t => (t?.document ?? t)?.uuid).filter(Boolean);
            if (hits.length) pending.targets = hits;
        }

        const base = config.rolls?.[0];
        if (!base || config.rolls.some(r => r.options?.[FIELD])) return;
        const feature = _brutal(actor);
        const formula = getBrutalStrikeFormula(actor) || ((feature?.tier ?? 1) >= 3 ? "2d10" : "1d10");
        const flavor = (feature?.item.name || game.i18n.localize("ND5T.BrutalStrike.Label")).replace(/[[\]]/g, "");
        const type = base.options?.type ?? base.options?.types?.[0] ?? null;
        const types = base.options?.types?.length ? [...base.options.types] : (type ? [type] : []);
        const options = {
            type,
            types,
            flavor,
            properties: [...(base.options?.properties ?? [])],
            critical: { bonusDice: 0 },
            _nd5tTypedBonus: true,
            [FIELD]: true
        };
        if (config.isCritical) options.isCritical = true;
        // Own copy of the roll data: dnd5e writes this roll's damage type into `data.roll.damage`, which a shallow
        // copy would share with the weapon's roll
        config.rolls.push({ parts: [`${formula}[${flavor}]`], data: foundry.utils.deepClone(base.data ?? {}), options });
        pending.damage = true;
        debug(`Brutal Strike | +${formula} ${type ?? ""} damage for ${actor.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: preRollDamage failed`, err);
    }
}

/**
 * dnd5e.rollDamage: after the damage of a Brutal Strike attack, ask for the effect(s).
 * @param {DamageRoll[]} rolls
 * @param {object} data
 * @param {Activity|null} data.subject
 */
export function onRollDamage(rolls, { subject } = {}) {
    try {
        const marked = Boolean(rolls?.some(r => r.options?.[FIELD]));
        const pending = _pending.size ? _pendingFor(subject) : null;
        if (!pending) {
            if (marked) debug(`Brutal Strike | Damage with Brutal Strike for ${subject?.actor?.name}, but no remembered attack for ${subject?.uuid}`);
            return;
        }
        debug(`Brutal Strike | Damage rolled for ${subject.actor.name}: extra damage added ${pending.damage}, marked roll ${marked}`);
        if (!pending.damage || !marked) return;
        _pending.delete(subject.actor.uuid);
        requestPicker(subject.actor, pending.targets);
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: rollDamage failed`, err);
    }
}

// ── Picker ────────────────────────────────────────────────────────────
