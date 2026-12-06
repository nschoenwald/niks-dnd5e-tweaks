/**
 * Damage Hooks: the healing roll of Lifesteal and the damage roll of Retaliation Damage.
 *
 * The roll is posted as a D&D 5e damage or healing card (message type `damage` / `healing`) whose `system.targets`
 * holds the creature that gains the healing or takes the damage, so the card's apply tray starts on that creature and
 * anyone allowed to use the tray applies it.
 *
 * Setting `damageHooksRollMode`:
 *  - "prompt" (default): a card whispered to the roller's owners and the GMs with a Roll button. The button opens
 *    dnd5e's damage roll dialog (situational bonus, critical) on the clicking client. The card shows "rolled" once a
 *    roll card for it exists (its flag `damageHooksRollFor`), so it needs no writes by the clicking user.
 *  - "auto": the roll card is posted right away, without a dialog.
 *  - "autoApply": as "auto", and the roll is applied to the creature right away, the way the tray would
 *    (`applyDamage` with the roll card as `originatingMessage`). A client that doesn't own the creature asks the active
 *    GM (socket `damageHooksApply`); the GM only applies a roll card with this module's flag, written by the sender,
 *    to the creature in its targets.
 *    An applied card gets the flag `damageHooksApplied` and its apply tray renders collapsed on every client.
 *
 * The roller is the attacker for Lifesteal and the protected creature for Retaliation Damage. No `config.event` is
 * passed to dnd5e's roll workflow: it would make the prompt card the roll's origin.
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { registerSocketHandlers } from "../../../utils/socket-router.js";
import { DAMAGE_TRAY, collapseTrayOnce } from "../../../utils/tray-state.js";
import { tokenOf, whisperTargets } from "./source.js";

const PROMPT_FLAG = "damageHooksPrompt";
const ROLL_FLAG = "damageHooksRollFor";
const APPLY_ACTION = "damageHooksApply";
const APPLIED_FLAG = "damageHooksApplied";

/**
 * The target descriptor of a creature for a card's tray.
 * @param {Actor5e} actor
 * @returns {object[]}
 */
function _targets(actor) {
    const token = tokenOf(actor);
    const TargetsField = dnd5e.dataModels.chatMessage.fields.TargetsField;
    if (token) return TargetsField.getDescriptors([token]);
    return [{ name: actor.name, img: actor.img, actor: actor.uuid }];
}

/**
 * Post a Lifesteal healing or Retaliation damage roll: the prompt card or, with "auto", the roll card.
 * @param {object} spec
 * @param {"lifesteal"|"retaliation"} spec.kind
 * @param {string} spec.formula
 * @param {string} spec.type        Damage or healing type.
 * @param {Actor5e} spec.roller     Who rolls (speaker).
 * @param {Actor5e} spec.target     Who gains the healing or takes the damage.
 * @param {string} spec.label       The spell or ability.
 */
export async function postRoll({ kind, formula, type, roller, target, label }) {
    const data = { kind, formula, type, rollerUuid: roller.uuid, targetUuid: target.uuid, label };
    const mode = getSetting("damageHooksRollMode");
    if ((mode === "auto") || (mode === "autoApply")) {
        const message = await rollFromSpec(data, null, { configure: false });
        if (message && (mode === "autoApply")) await _requestApply(message, target);
        return;
    }
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const typeLabel = CONFIG.DND5E.damageTypes[type]?.label ?? CONFIG.DND5E.healingTypes[type]?.label ?? type;
    const text = game.i18n.format(`ND5T.DamageHooks.Prompt.${kind === "lifesteal" ? "Lifesteal" : "Retaliation"}`, {
        source: esc(label), roller: esc(roller.name), target: esc(target.name), formula: esc(formula), type: esc(typeLabel)
    });
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor: roller, token: tokenOf(roller)?.document }),
        whisper: whisperTargets(roller),
        content: `<div class="dnd5e chat-card nd5t-damage-hooks-prompt"><p>${text}</p><div class="card-buttons">
            <button type="button" data-action="nd5t-damage-hooks-roll"><i class="fa-solid fa-dice-d20" inert></i>
            ${esc(game.i18n.localize(kind === "lifesteal" ? "ND5T.DamageHooks.RollHealing" : "ND5T.DamageHooks.RollDamage"))}
            </button></div></div>`,
        flags: { [MODULE_ID]: { [PROMPT_FLAG]: data } }
    });
}

/**
 * Roll and post the card.
 * @param {object} data            The roll's specification (see postRoll).
 * @param {string|null} promptId   The prompt card it answers.
 * @param {{configure?: boolean}} [dialog]
 * @returns {Promise<ChatMessage|null>}  The roll card.
 */
export async function rollFromSpec(data, promptId, { configure = true } = {}) {
    const roller = fromUuidSync(data.rollerUuid, { strict: false });
    const target = fromUuidSync(data.targetUuid, { strict: false });
    if (!(roller instanceof Actor) || !(target instanceof Actor)) return null;
    const healing = data.kind === "lifesteal";
    const flavor = game.i18n.format(healing ? "ND5T.DamageHooks.HealingFlavor" : "ND5T.DamageHooks.DamageFlavor", {
        source: data.label, target: target.name
    });
    const messageConfig = {
        create: true,
        data: {
            type: healing ? "healing" : "damage",
            flavor,
            speaker: ChatMessage.implementation.getSpeaker({ actor: roller, token: tokenOf(roller)?.document }),
            system: { targets: _targets(target) },
            flags: { [MODULE_ID]: { [ROLL_FLAG]: promptId ?? true } }
        }
    };
    const rolls = await CONFIG.Dice.DamageRoll.build({
        rolls: [{
            parts: [String(data.formula)],
            data: roller.getRollData(),
            options: { type: data.type, types: [data.type], properties: healing ? [] : ["mgc"] }
        }]
    }, { configure }, messageConfig);
    if (rolls?.length) debug(`Damage Hooks | ${data.label}: ${rolls[0].total} ${data.type} for ${target.name}`);
    return (messageConfig.document instanceof ChatMessage) ? messageConfig.document : null;
}

/**
 * Apply a roll card to its creature, as its tray would.
 * @param {ChatMessage} message
 * @param {Actor5e} actor
 * @returns {Promise<void>}
 */
async function _apply(message, actor) {
    const damages = message.rolls.map(r => ({
        value: Number(r.total) || 0, type: r.options?.type, properties: new Set(r.options?.properties ?? [])
    }));
    await actor.applyDamage(damages, { originatingMessage: message });
    // Already applied: the tray starts collapsed everywhere
    if (message.isOwner) await message.setFlag(MODULE_ID, APPLIED_FLAG, true).catch(() => {});
}

/**
 * Apply a roll card here when this client owns the creature, else through the active GM.
 * @param {ChatMessage} message
 * @param {Actor5e} actor
 * @returns {Promise<void>}
 */
async function _requestApply(message, actor) {
    if (actor.isOwner) return _apply(message, actor);
    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications?.warn(game.i18n.format("ND5T.DamageHooks.NoGM", { name: actor.name }));
        return;
    }
    game.socket.emit(`module.${MODULE_ID}`, { action: APPLY_ACTION, userId: gm.id, messageId: message.id, actorUuid: actor.uuid });
}

/**
 * Socket handler (active GM): apply a roll card for its author. Only cards with this module's flag, and only to the
 * creature the card targets.
 * @param {object} data
 * @param {string} senderId
 */
async function _onApplySocket(data, senderId) {
    if ((data?.action !== APPLY_ACTION) || (data.userId !== game.user.id) || !game.user.isActiveGM) return;
    const message = game.messages.get(data.messageId);
    if (!message?.getFlag(MODULE_ID, ROLL_FLAG) || (message.author?.id !== senderId)) return;
    const actor = fromUuidSync(data.actorUuid, { strict: false });
    if (!(actor instanceof Actor)) return;
    const targeted = (message.system?.targets ?? []).some(t => (t.actor === actor.uuid)
        || (t.token && (fromUuidSync(t.token, { strict: false })?.actor === actor)));
    if (!targeted) return;
    await _apply(message, actor).catch(err => console.error(`${MODULE_ID} | Damage Hooks: could not apply the roll`, err));
}

/**
 * renderChatMessageHTML: show a prompt card's button, or that it was rolled.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    const data = message.getFlag(MODULE_ID, PROMPT_FLAG);
    if (!data || !(html instanceof HTMLElement)) return;
    const button = html.querySelector('button[data-action="nd5t-damage-hooks-roll"]');
    if (!button) return;
    const rolled = _answeredPrompts().has(message.id);
    if (rolled) {
        const done = document.createElement("p");
        done.innerHTML = `<i class="fa-solid fa-check" inert></i> ${foundry.utils.escapeHTML(game.i18n.localize("ND5T.DamageHooks.Rolled"))}`;
        button.closest(".card-buttons")?.replaceWith(done);
        return;
    }
    const roller = fromUuidSync(data.rollerUuid, { strict: false });
    button.disabled = !(game.user.isGM || roller?.isOwner);
    button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        rollFromSpec(data, message.id)
            .catch(err => console.error(`${MODULE_ID} | Damage Hooks: could not roll`, err))
            .finally(() => { button.disabled = false; });
    });
}

/** @type {Set<string>|null} Ids of prompt cards a roll card answers; built on first use, kept up to date by hooks. */
let _answered = null;

/**
 * Prompt cards that a roll card answers. Scans the chat log once, instead of on every render of a prompt card.
 * @returns {Set<string>}
 */
function _answeredPrompts() {
    if (_answered) return _answered;
    _answered = new Set();
    for (const m of game.messages) {
        const promptId = m.getFlag(MODULE_ID, ROLL_FLAG);
        if (typeof promptId === "string") _answered.add(promptId);
    }
    return _answered;
}

/**
 * createChatMessage: redraw the prompt card a new roll card answers.
 * @param {ChatMessage} message
 */
function _onCreateChatMessage(message) {
    const promptId = message.getFlag(MODULE_ID, ROLL_FLAG);
    if (typeof promptId !== "string") return;
    _answered?.add(promptId);
    const prompt = game.messages.get(promptId);
    if (prompt) ui.chat?.updateMessage?.(prompt);
}

/**
 * Register the card hooks. Called from the feature's init.
 */
export function initRollCards() {
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    // Fires after ChatMessage5e#_collapseTrays. The flag write re-renders the card with its tray recorded as open,
    // so the recorded state isn't respected here.
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        if (message.getFlag(MODULE_ID, APPLIED_FLAG)) collapseTrayOnce(message, html, DAMAGE_TRAY, { respectRecorded: false });
    });
    Hooks.on("createChatMessage", _onCreateChatMessage);
    // A deleted roll card makes its prompt rollable again; rebuilt lazily
    Hooks.on("deleteChatMessage", message => {
        if (typeof message.getFlag(MODULE_ID, ROLL_FLAG) === "string") _answered = null;
    });
}

registerSocketHandlers("Damage Hooks", [APPLY_ACTION], _onApplySocket);
