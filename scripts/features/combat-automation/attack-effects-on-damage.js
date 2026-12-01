/**
 * Feature: Apply Attack Effects with Damage
 * Description: Applying the damage of an Attack activity also applies the activity's effect to the same creatures
 *              (e.g. the Giant Centipede's Bite poisons, the Wolf's Bite knocks Prone). The usage card's effect tray
 *              starts collapsed for these attacks.
 *
 * @introduced v14.129.0
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { getUsageCard } from "../../utils/attack-lookup.js";

/*
 * dnd5e (6.1) lists an Attack activity's effects in the effect tray of its usage card, but applying them is a
 * separate click after the damage tray's Apply. Effects on an Attack activity (not a Save) happen on a hit, which is
 * exactly when the damage gets applied.
 *
 * `dnd5e.applyDamage` fires once per damaged actor on the client that applied the damage, for every way of applying
 * it (the damage tray, the chat card's context menu, Player Damage Prompt). Its options carry the damage card (or,
 * from Player Damage Prompt, the usage card) as `origin` or `originatingMessage`; the damage card's `system.origin`
 * is the usage card.
 *
 * The effect data is built by dnd5e's own `EffectApplicationElement#_prepareEffectData`, so the result is the same as
 * clicking Apply in the tray (origin, concentration link, scaling, re-enabling an effect this source already left on
 * the target instead of adding a second one). A detached `<effect-application>` element works for this:
 * `_prepareEffectData` only reads `this.chatMessage`.
 *
 * Which effects: an activity with one effect applies it. With several (they can be alternatives), the ones checked in
 * the usage card's effect tray are applied, which by dnd5e's default is the first; those trays stay open so the
 * choice can be made before the damage is applied.
 */

const TRAY_STATE_KEY = "EFFECT-APPLICATION";

/**
 * Register the hooks. Called once during the "setup" phase from main.js.
 */
export function initAttackEffectsOnDamage() {
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
    // Fires after ChatMessage5e#_collapseTrays has set the trays' open state.
    Hooks.on("dnd5e.renderChatMessage", _onRenderChatMessage);
    debug("Apply Attack Effects with Damage | Initialized");
}

/**
 * Whether the feature should act. midi-qol applies an attack's effects to the creatures it hits itself.
 * @returns {boolean}
 */
function _isActive() {
    return Boolean(getSetting("enableAttackEffectsOnDamage")) && !isMidiActive();
}

/**
 * The attack activity of a usage card, if the card's effects should come with the damage.
 * @param {ChatMessage|null} usage
 * @returns {Activity|null}
 */
function _getAttackActivity(usage) {
    if (!usage || !Array.isArray(usage.system?.effects) || !usage.system.effects.length) return null;
    let activity = null;
    try {
        activity = usage.getAssociatedActivity?.() ?? null;
    } catch {
        return null;
    }
    if (activity?.type !== "attack") return null;
    // Effects meant for the attacker (Self Effect Application handles those)
    if (activity.target?.affects?.type === "self") return null;
    return activity;
}

/**
 * The rendered effect trays of a usage card on this client (chat log, popout, notification).
 * @param {ChatMessage} usage
 * @returns {HTMLElement[]}
 */
function _getEffectTrays(usage) {
    return Array.from(document.querySelectorAll(`[data-message-id="${usage.id}"] effect-application`));
}

/**
 * The effects to apply: the only one, or the ones checked in a rendered tray, or dnd5e's default (the first).
 * @param {ChatMessage} usage
 * @returns {Promise<ActiveEffect5e[]>}
 */
async function _getEffectsToApply(usage) {
    const effects = await usage.system.getEffects?.() ?? [];
    if (effects.length <= 1) return effects;
    for (const tray of _getEffectTrays(usage)) {
        if (!tray.effects?.length || (typeof tray.effectChecked !== "function")) continue;
        const checked = tray.effects.filter(e => tray.effectChecked(e.uuid));
        if (checked.length) return checked;
    }
    return effects.slice(0, 1);
}

/**
 * Hook dnd5e.applyDamage: apply the attack's effects to the actor that just took the damage.
 * @param {Actor5e} actor
 * @param {number} amount
 * @param {object} [options]  Damage application options; `origin` / `originatingMessage` is the damage card.
 */
async function _onApplyDamage(actor, amount, options = {}) {
    try {
        if (!_isActive() || !(actor instanceof Actor)) return;
        // Healing, or damage the applier set to ×0 (how a miss is usually entered)
        if ((amount < 0) || (options.multiplier === 0)) return;
        if (!actor.isOwner) return;

        let message = options.origin ?? options.originatingMessage;
        if (typeof message === "string") message = game.messages.get(message) ?? fromUuidSync(message, { strict: false });
        if (!(message instanceof ChatMessage)) return;

        // A damage card points to its usage card; Player Damage Prompt passes the usage card itself
        const usage = getUsageCard(message) ?? message;
        if (!_getAttackActivity(usage)) return;

        const effects = await _getEffectsToApply(usage);
        if (!effects.length) return;

        const tray = document.createElement("effect-application");
        if (typeof tray._prepareEffectData !== "function") return;
        tray.chatMessage = usage;

        const data = [];
        const updates = [];
        for (const effect of effects) {
            try {
                const operation = await tray._prepareEffectData(effect, actor);
                (operation.action === "create" ? data : updates).push(operation.data);
            } catch (err) {
                Hooks.onError("EffectApplicationElement._prepareEffectData", err, { notify: "warn", log: "warn" });
            }
        }
        const operations = [];
        if (data.length) operations.push({ data, action: "create", documentName: "ActiveEffect", parent: actor });
        if (updates.length) operations.push({ updates, action: "update", documentName: "ActiveEffect", parent: actor });
        if (!operations.length) return;
        await foundry.documents.modifyBatch(operations);
        debug(`Apply Attack Effects with Damage | ${effects.map(e => e.name).join(", ")} → ${actor.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Apply Attack Effects with Damage: could not apply the attack's effects`, err);
    }
}

/**
 * Hook dnd5e.renderChatMessage: start the effect tray of a single-effect attack collapsed.
 *
 * Only the first render on each client collapses it. After that, dnd5e's `_trayStates` (recorded by
 * `ChatLog5e#updateMessage` before every re-render, and seeded here for popouts and notifications) keeps
 * whatever the user chooses.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!_isActive()) return;
    if (message._trayStates?.has(TRAY_STATE_KEY)) return;
    const activity = _getAttackActivity(message);
    if (!activity || (message.system.effects.length !== 1)) return;
    // An attack without damage (e.g. a net) has no damage to apply, so its tray is the only way to the effect
    if (Array.isArray(activity.labels?.damage) && !activity.labels.damage.length) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const trays = root?.querySelectorAll("effect-application");
    if (!trays?.length) return;
    message._trayStates ??= new Map();
    message._trayStates.set(TRAY_STATE_KEY, false);
    for (const tray of trays) tray.removeAttribute("open");
}
