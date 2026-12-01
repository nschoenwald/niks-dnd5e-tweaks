/**
 * Feature: Apply Attack Effects with Damage
 * Description: Applying the damage of an Attack activity also applies the activity's effect to the same creatures
 *              (e.g. the Giant Centipede's Bite poisons, the Wolf's Bite knocks Prone). The usage card's effect tray
 *              starts collapsed for these attacks. A whispered chat card reports each application with an Undo
 *              button; after undoing, "Don't Apply Again" stops this effect from this source being applied again.
 *
 * @introduced v14.129.0
 * @updated v14.131.0 (notification card with Undo, Don't Apply Again / Allow Again)
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { getUsageCard } from "../../utils/attack-lookup.js";
import { deleteEffect } from "../../utils/effect-deletion.js";
import { registerSocketHandlers } from "../../utils/socket-router.js";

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
 *
 * Notification card: one whispered card per damaged actor (to the applier, the target's owners and the GMs), one row
 * per effect. Row state lives in the card's flags (`rows[].status`: applied → undone → blocked) and the buttons are
 * drawn from it on every render. Undo is done by the clicking client (GM or target owner); flag writes and the block
 * list (internal world setting `attackEffectsOnDamageBlocked`) go through the active GM when the clicker can't write
 * them.
 *
 * Block keys: the source is `<attacker actor id>.<item id>.<effect id>`. A token's synthetic actor and its items keep
 * the base actor's ids, so a block covers every creature made from the same actor ("Giant Centipede's Bite"). The
 * target is the damaged actor's UUID (an unlinked token's own actor), or null for every target (GM only).
 */

const TRAY_STATE_KEY = "EFFECT-APPLICATION";
const BLOCK_SETTING = "attackEffectsOnDamageBlocked";
const CARD_FLAG = "attackEffectCard";

/**
 * Register the hooks. Called once during the "setup" phase from main.js.
 */
export function initAttackEffectsOnDamage() {
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
    // Fires after ChatMessage5e#_collapseTrays has set the trays' open state.
    Hooks.on("dnd5e.renderChatMessage", _onRenderUsageCard);
    Hooks.on("renderChatMessageHTML", _onRenderNotificationCard);
    debug("Apply Attack Effects with Damage | Initialized");
}

/**
 * Whether the feature should act. midi-qol applies an attack's effects to the creatures it hits itself.
 * @returns {boolean}
 */
function _isActive() {
    return Boolean(getSetting("enableAttackEffectsOnDamage")) && !isMidiActive();
}

/* -------------------------------------------- */
/*  Usage card                                  */
/* -------------------------------------------- */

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
 * The effects to apply: the only one, or the ones checked in a rendered tray, or dnd5e's default (the first).
 * @param {ChatMessage} usage
 * @returns {Promise<ActiveEffect5e[]>}
 */
async function _getEffectsToApply(usage) {
    const effects = await usage.system.getEffects?.() ?? [];
    if (effects.length <= 1) return effects;
    const trays = document.querySelectorAll(`[data-message-id="${usage.id}"] effect-application`);
    for (const tray of trays) {
        if (!tray.effects?.length || (typeof tray.effectChecked !== "function")) continue;
        const checked = tray.effects.filter(e => tray.effectChecked(e.uuid));
        if (checked.length) return checked;
    }
    return effects.slice(0, 1);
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
function _onRenderUsageCard(message, html) {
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

/* -------------------------------------------- */
/*  Applying                                    */
/* -------------------------------------------- */

/**
 * Block key of an effect from an attack.
 * @param {Activity} activity
 * @param {ActiveEffect5e} effect
 * @returns {string}
 */
function _sourceKey(activity, effect) {
    return [activity.actor?.id ?? "", activity.item?.id ?? "", effect.id].join(".");
}

/**
 * The stored blocks.
 * @returns {{id: string, source: string, target: string|null, sourceLabel: string, effectName: string, targetName: string|null}[]}
 */
function _getBlocks() {
    const value = getSetting(BLOCK_SETTING);
    return Array.isArray(value) ? value : [];
}

/**
 * Whether an effect from a source must not be applied to a target.
 * @param {string} source
 * @param {string} targetUuid
 * @returns {boolean}
 */
function _isBlocked(source, targetUuid) {
    return _getBlocks().some(b => (b.source === source) && ((b.target === null) || (b.target === targetUuid)));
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
        const activity = _getAttackActivity(usage);
        if (!activity) return;

        const effects = (await _getEffectsToApply(usage)).filter(e => {
            if (!_isBlocked(_sourceKey(activity, e), actor.uuid)) return true;
            debug(`Apply Attack Effects with Damage | ${e.name} → ${actor.name} is blocked`);
            return false;
        });
        if (!effects.length) return;

        const tray = document.createElement("effect-application");
        if (typeof tray._prepareEffectData !== "function") return;
        tray.chatMessage = usage;

        const creates = [];   // { effect, data }
        const updates = [];   // { effect, data, previous }
        for (const effect of effects) {
            try {
                const operation = await tray._prepareEffectData(effect, actor);
                if (operation.action === "create") creates.push({ effect, data: operation.data });
                else {
                    const existing = actor.effects.get(operation.data._id);
                    const previous = existing ? {
                        _id: existing.id,
                        disabled: existing.disabled,
                        start: existing.toObject().start ?? null,
                        duration: existing.toObject().duration ?? {}
                    } : null;
                    updates.push({ effect, data: operation.data, previous });
                }
            } catch (err) {
                Hooks.onError("EffectApplicationElement._prepareEffectData", err, { notify: "warn", log: "warn" });
            }
        }

        const rows = [];
        if (creates.length) {
            const created = await actor.createEmbeddedDocuments("ActiveEffect", creates.map(c => c.data));
            created.forEach((doc, i) => rows.push(_row(activity, creates[i].effect, actor, doc.id, "create", null)));
        }
        if (updates.length) {
            await actor.updateEmbeddedDocuments("ActiveEffect", updates.map(u => u.data));
            for (const u of updates) rows.push(_row(activity, u.effect, actor, u.data._id, "update", u.previous));
        }
        if (!rows.length) return;
        debug(`Apply Attack Effects with Damage | ${rows.map(r => r.effectName).join(", ")} → ${actor.name}`);

        if (getSetting("attackEffectsOnDamageCard")) await _postCard(activity, actor, rows);
    } catch (err) {
        console.error(`${MODULE_ID} | Apply Attack Effects with Damage: could not apply the attack's effects`, err);
    }
}

/**
 * One row of a notification card.
 * @param {Activity} activity
 * @param {ActiveEffect5e} effect  The source effect.
 * @param {Actor5e} actor          The target.
 * @param {string} effectId        Id of the created or re-enabled effect on the target.
 * @param {"create"|"update"} action
 * @param {object|null} previous   For "update": the fields to restore on undo.
 * @returns {object}
 */
function _row(activity, effect, actor, effectId, action, previous) {
    return {
        source: _sourceKey(activity, effect),
        effectName: effect.name,
        img: effect.img ?? "icons/svg/aura.svg",
        targetUuid: actor.uuid,
        effectId,
        action,
        previous,
        status: "applied",
        blockId: null
    };
}

/* -------------------------------------------- */
/*  Notification card                           */
/* -------------------------------------------- */

/**
 * The users to whisper a card to: the applier, the target's owners and the GMs.
 * @param {Actor5e} actor
 * @returns {string[]}
 */
function _getWhisperTargets(actor) {
    const owners = game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER")).map(u => u.id);
    const gms = game.users.filter(u => u.isGM).map(u => u.id);
    return [...new Set([game.user.id, ...owners, ...gms])];
}

/**
 * Post the whispered card reporting an application.
 * @param {Activity} activity
 * @param {Actor5e} actor
 * @param {object[]} rows
 */
async function _postCard(activity, actor, rows) {
    const esc = foundry.utils.escapeHTML;
    const attacker = activity.actor;
    const sourceLabel = attacker ? `${attacker.name}: ${activity.item?.name ?? activity.name}` : (activity.item?.name ?? activity.name);
    const intro = game.i18n.format("ND5T.AttackEffectsOnDamage.Intro", {
        item: `<strong>${esc(activity.item?.name ?? activity.name)}</strong>`,
        target: `<strong>${esc(actor.name)}</strong>`
    });
    const items = rows.map((row, index) => `
        <li class="nd5t-attack-effect-row" data-index="${index}">
            <img class="nd5t-effect-icon" src="${esc(row.img)}" alt="">
            <span class="nd5t-attack-effect-name">${esc(row.effectName)}</span>
            <span class="nd5t-attack-effect-status"></span>
            <span class="nd5t-attack-effect-actions"></span>
        </li>`).join("");
    const content = `
        <div class="dnd5e chat-card nd5t-attack-effect-card">
            <p class="nd5t-attack-effect-intro">${intro}</p>
            <ul class="nd5t-attack-effect-rows unlist">${items}</ul>
        </div>`.trim();
    const token = attacker?.token ?? attacker?.getActiveTokens?.(false, true)?.[0] ?? null;
    await ChatMessage.create({
        content,
        speaker: ChatMessage.getSpeaker({ actor: attacker, token }),
        whisper: _getWhisperTargets(actor),
        flags: { [MODULE_ID]: { [CARD_FLAG]: { sourceLabel, targetName: actor.name, rows } } }
    });
}

/**
 * Whether the current user may act on a row: a GM, or an owner of the target.
 * @param {object} row
 * @param {User} [user]
 * @returns {boolean}
 */
function _canControl(row, user = game.user) {
    if (user.isGM) return true;
    const doc = fromUuidSync(row.targetUuid, { strict: false });
    const actor = doc?.actor ?? doc;
    return Boolean(actor?.testUserPermission?.(user, "OWNER"));
}

/**
 * Hook renderChatMessageHTML: draw each row's status and buttons from the card's flags.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderNotificationCard(message, html) {
    const card = message.flags?.[MODULE_ID]?.[CARD_FLAG];
    if (!card) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const list = root?.querySelector(".nd5t-attack-effect-card");
    if (!list) return;
    for (const li of list.querySelectorAll(".nd5t-attack-effect-row")) {
        const index = Number(li.dataset.index);
        const row = card.rows?.[index];
        if (!row) continue;
        const status = li.querySelector(".nd5t-attack-effect-status");
        const actions = li.querySelector(".nd5t-attack-effect-actions");
        const block = (row.status === "blocked") ? _getBlocks().find(b => b.id === row.blockId) : null;
        const forEveryone = block?.target === null;
        status.textContent = game.i18n.localize(`ND5T.AttackEffectsOnDamage.Status.${forEveryone ? "blockedAll" : row.status}`);
        li.dataset.status = row.status;
        actions.replaceChildren();
        if (!_canControl(row)) continue;
        // A block for every target can only be lifted by a GM
        if (forEveryone && !game.user.isGM) continue;
        const action = { applied: "undo", undone: "block", blocked: "allow" }[row.status];
        if (!action) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.action = `nd5t-attack-effect-${action}`;
        const icon = { undo: "fa-rotate-left", block: "fa-ban", allow: "fa-check" }[action];
        button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
        button.append(game.i18n.localize(`ND5T.AttackEffectsOnDamage.Action.${action}`));
        button.addEventListener("click", async event => {
            event.preventDefault();
            event.stopPropagation();
            button.disabled = true;
            try {
                if (action === "undo") await _undo(message, index);
                else if (action === "block") await _block(message, index);
                else await _allow(message, index);
            } catch (err) {
                console.error(`${MODULE_ID} | Apply Attack Effects with Damage: ${action} failed`, err);
                ui.notifications.error(game.i18n.localize("ND5T.AttackEffectsOnDamage.Error"));
            } finally {
                button.disabled = false;
            }
        });
        actions.append(button);
    }
}

/**
 * Undo a row: remove the created effect, or put a re-enabled one back the way it was.
 * @param {ChatMessage} message
 * @param {number} index
 */
async function _undo(message, index) {
    const row = message.flags[MODULE_ID][CARD_FLAG].rows[index];
    const doc = await fromUuid(row.targetUuid);
    const actor = doc?.actor ?? doc;
    const effect = actor?.effects?.get(row.effectId);
    if (effect) {
        if ((row.action === "update") && row.previous) await effect.update(row.previous);
        else await deleteEffect(effect);
    }
    await _request({ op: "status", messageId: message.id, index, status: "undone" });
}

/**
 * "Don't Apply Again": ask for the scope, then store the block.
 * @param {ChatMessage} message
 * @param {number} index
 */
async function _block(message, index) {
    const card = message.flags[MODULE_ID][CARD_FLAG];
    const row = card.rows[index];
    const esc = foundry.utils.escapeHTML;
    const buttons = [{
        action: "target",
        label: game.i18n.format("ND5T.AttackEffectsOnDamage.Dialog.OnlyTarget", { target: card.targetName }),
        icon: "fa-solid fa-user",
        default: true
    }];
    if (game.user.isGM) {
        buttons.push({ action: "all", label: game.i18n.localize("ND5T.AttackEffectsOnDamage.Dialog.AllTargets"), icon: "fa-solid fa-users" });
    }
    buttons.push({ action: "cancel", label: game.i18n.localize("Cancel"), icon: "fa-solid fa-xmark" });
    const scope = await foundry.applications.api.DialogV2.wait({
        window: { title: game.i18n.localize("ND5T.AttackEffectsOnDamage.Dialog.Title"), icon: "fa-solid fa-ban" },
        position: { width: 420 },
        content: `<p>${game.i18n.format("ND5T.AttackEffectsOnDamage.Dialog.Content", {
            effect: `<strong>${esc(row.effectName)}</strong>`,
            source: `<strong>${esc(card.sourceLabel)}</strong>`
        })}</p>`,
        buttons
    });
    if ((scope !== "target") && (scope !== "all")) return;
    await _request({ op: "block", messageId: message.id, index, all: scope === "all" });
}

/**
 * "Allow Again": remove the block made from this row.
 * @param {ChatMessage} message
 * @param {number} index
 */
async function _allow(message, index) {
    await _request({ op: "allow", messageId: message.id, index });
}

/**
 * Run a card / block list change here when this user may write it, otherwise ask the active GM.
 * @param {{op: "status"|"block"|"allow", messageId: string, index: number, status?: string, all?: boolean}} request
 */
async function _request(request) {
    const message = game.messages.get(request.messageId);
    const needsGM = (request.op !== "status") || !message?.isOwner;
    if (!needsGM || game.user.isGM) return _execute(request, game.user);
    if (!game.users.activeGM) {
        ui.notifications.warn(game.i18n.localize("ND5T.AttackEffectsOnDamage.NoGM"));
        return;
    }
    game.socket.emit(`module.${MODULE_ID}`, { action: "attackEffectCard", ...request });
}

/**
 * Change a row and, for block / allow, the block list. Runs on the requesting user's client when it may write
 * both, otherwise on the active GM's.
 * @param {{op: string, messageId: string, index: number, status?: string, all?: boolean}} request
 * @param {User} user  The user who asked (authorized against the row's target).
 */
async function _execute({ op, messageId, index, status, all }, user) {
    const message = game.messages.get(messageId);
    const rows = foundry.utils.deepClone(message?.flags?.[MODULE_ID]?.[CARD_FLAG]?.rows);
    const row = rows?.[index];
    if (!row || !_canControl(row, user)) return;
    const card = message.flags[MODULE_ID][CARD_FLAG];

    if (op === "status") {
        if ((status !== "undone") || (row.status !== "applied")) return;
        row.status = "undone";
    } else if (op === "block") {
        if (row.status !== "undone") return;
        const target = (all && user.isGM) ? null : row.targetUuid;
        const blocks = _getBlocks().filter(b => !((b.source === row.source) && (b.target === target)));
        const id = foundry.utils.randomID();
        blocks.push({
            id, source: row.source, target,
            sourceLabel: card.sourceLabel, effectName: row.effectName, targetName: target ? card.targetName : null
        });
        await game.settings.set(MODULE_ID, BLOCK_SETTING, blocks);
        Object.assign(row, { status: "blocked", blockId: id });
    } else if (op === "allow") {
        if (row.status !== "blocked") return;
        const block = _getBlocks().find(b => b.id === row.blockId);
        // A block for every target can only be lifted by a GM
        if (block && (block.target === null) && !user.isGM) return;
        await game.settings.set(MODULE_ID, BLOCK_SETTING, _getBlocks().filter(b => b.id !== row.blockId));
        Object.assign(row, { status: "undone", blockId: null });
    } else return;

    await message.update({ [`flags.${MODULE_ID}.${CARD_FLAG}.rows`]: rows });
}

/**
 * Socket handler: card changes requested by players. Only the active GM acts.
 * @param {object} data
 * @param {string} senderId
 */
function _onSocketMessage(data, senderId) {
    if (!game.users.activeGM?.isSelf) return;
    const user = game.users.get(senderId);
    if (!user) return;
    return _execute(data, user);
}

registerSocketHandlers("Apply Attack Effects with Damage", ["attackEffectCard"], _onSocketMessage);
