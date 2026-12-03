/**
 * Feature: Remove Areas When Concentration Ends
 * Description: When a creature stops concentrating on a spell, the spell's areas (Fog Cloud, Darkness, Silence,
 *              Entangle…) are removed from every scene. A whispered chat card can restore the areas, the
 *              concentration and the effects that depended on it, in case concentration was ended by accident.
 *
 * @introduced v14.142.0
 * @updated v14.144.0 (Regions dnd5e deletes as dependents are recognised by id: no "Region … does not exist" error
 *   when one is linked under its MeasuredTemplate uuid, e.g. by midi-qol)
 *
 * dnd5e (6.1) deletes a concentration effect's dependents (effects, activities, items, actors) when it ends, but its
 * placed areas are Regions, which it never links to the effect. They carry `flags.dnd5e.item` (the item's UUID) and
 * `flags.dnd5e.activity`; the concentration effect carries `flags.dnd5e.item.id` (as in Area Spell Automation's own
 * cleanup, which steps aside while this feature is on).
 *
 * `deleteActiveEffect` on the active GM: Foundry calls the hook before `ActiveEffect5e._onDeleteOperation`, where
 * dnd5e deletes the dependents, so they can still be read here. The regions of the same item on every scene are
 * matched (`<actor uuid>.Item.<id>`, so unlinked tokens work) and their data, the concentration effect's data and
 * the data of its dependent Active Effects (e.g. Hold Person's Paralyzed on the targets) are stored in the card's
 * flags. Then the regions are deleted (except those dnd5e deletes itself as dependents, e.g. linked by midi-qol's
 * `addDependent`). Only when at least one area was removed is a card posted (to the caster's
 * owners and the GMs; sub-setting `concentrationAreasCard`).
 *
 * Restore (button; the active GM does it, a player's click goes through socket `restoreConcentrationAreas`, sender
 * must own the caster): regions are recreated with their ids and behaviors (`keepId`; dnd5e's activity behaviors
 * aren't added again, `dnd5e.createActivityBehaviors: false`; Area Spell Automation treats tokens already inside as
 * not entering), the concentration effect with its id (so the dependents' `dependentOn` links hold) unless the
 * creature concentrates on the same spell again, and the dependent effects on their actors or items that still
 * exist. Dependent items, activities and actors (summons, transformations) aren't restored. Anything that already
 * exists again is skipped.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { registerSocketHandlers } from "../../utils/socket-router.js";

const CARD_FLAG = "concentrationAreas";
const SOCKET_ACTION = "restoreConcentrationAreas";

/** Cards being restored on this client. */
const _restoring = new Set();

// ── Removing ──────────────────────────────────────────────────────────

/**
 * Active GM: remove the areas of the spell a creature stopped concentrating on.
 * @param {ActiveEffect5e} effect
 * @param {object} options
 */
function _onDeleteActiveEffect(effect, options) {
    if (!game.user.isActiveGM || !getSetting("enableConcentrationAreas")) return;
    if (!effect.statuses?.has(CONFIG.specialStatusEffects.CONCENTRATING) || options?.nd5tRestoring) return;
    const actor = effect.parent;
    const itemId = effect.getFlag("dnd5e", "item")?.id;
    if (!(actor instanceof Actor) || !itemId) return;
    const itemUuid = `${actor.uuid}.Item.${itemId}`;
    const flagItem = effect.getFlag("dnd5e", "item")?.uuid;

    // Collected now: dnd5e deletes the dependents right after this hook
    const regions = game.scenes.contents.flatMap(scene => scene.regions.contents.filter(r => {
        const item = r.getFlag("dnd5e", "item");
        const activity = r.getFlag("dnd5e", "activity");
        return (item === itemUuid) || (flagItem && (item === flagItem))
            || (typeof activity === "string" && activity.startsWith(`${itemUuid}.`));
    }));
    if (!regions.length) return;
    let dependents = [];
    let linked = new Set();
    try {
        const docs = effect.getDependents();
        // By id, not uuid: V14's MeasuredTemplate compatibility layer shares the region's id but has its own uuid
        // (`Scene.x.MeasuredTemplate.y`), and dependents can be linked under either. Deleting such a region here
        // too made dnd5e's own batch delete fail with "Region … does not exist"
        linked = new Set(docs.map(d => d?.id).filter(Boolean));
        dependents = docs.filter(d => d instanceof ActiveEffect && d.parent)
            .map(d => ({ parentUuid: d.parent.uuid, data: d.toObject() }));
    } catch (err) {
        console.warn(`${MODULE_ID} | Concentration Areas: could not read the dependent effects`, err);
    }
    const saved = {
        actorUuid: actor.uuid,
        name: effect.getFlag("dnd5e", "item")?.data?.name ?? actor.items.get(itemId)?.name ?? effect.name,
        effect: effect.toObject(),
        regions: regions.map(r => ({ sceneId: r.parent.id, data: r.toObject() })),
        dependents,
        restored: false
    };
    // Regions linked as dependents (midi-qol's addDependent) are deleted by dnd5e itself
    _remove(actor, regions.filter(r => !linked.has(r.id)), saved).catch(err => console.error(`${MODULE_ID} | Concentration Areas: could not remove the areas`, err));
}

/**
 * Delete the regions and post the restore card.
 * @param {Actor5e} actor
 * @param {RegionDocument[]} regions
 * @param {object} saved  Card state.
 */
async function _remove(actor, regions, saved) {
    const byScene = new Map();
    for (const region of regions) {
        if (!byScene.has(region.parent)) byScene.set(region.parent, []);
        byScene.get(region.parent).push(region.id);
    }
    for (const [scene, ids] of byScene) {
        const existing = ids.filter(id => scene.regions.has(id));
        if (existing.length) await scene.deleteEmbeddedDocuments("Region", existing);
    }
    debug(`Concentration Areas | ${actor.name} stopped concentrating on ${saved.name}: removed ${saved.regions.length} area(s)`);
    if (!getSetting("concentrationAreasCard")) return;

    const whisper = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor }),
        whisper,
        content: `<div class="dnd5e chat-card nd5t-concentration-areas"><div class="nd5t-concentration-areas-body"></div></div>`,
        flags: { [MODULE_ID]: { [CARD_FLAG]: saved } }
    });
}

// ── Card ──────────────────────────────────────────────────────────────

/**
 * Fill a card from its state.
 * @param {ChatMessage} message
 * @param {HTMLElement} body
 */
function _renderCard(message, body) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const actor = fromUuidSync(state.actorUuid, { strict: false });
    const text = game.i18n.format("ND5T.ConcentrationAreas.Removed", {
        name: actor?.name ?? "", spell: state.name, count: state.regions.length
    });
    if (state.restored) {
        body.innerHTML = `<p>${esc(text)}</p><p class="nd5t-concentration-areas-restored"><i class="fa-solid fa-rotate-left" inert></i> ${
            esc(game.i18n.localize("ND5T.ConcentrationAreas.Restored"))}</p>`;
        return;
    }
    const canRestore = Boolean(actor) && (game.user.isGM || actor.isOwner);
    body.innerHTML = `<p>${esc(text)}</p><div class="card-buttons"><button type="button" data-action="nd5t-restore-concentration"${
        canRestore ? "" : " disabled"} data-tooltip="${esc(game.i18n.localize("ND5T.ConcentrationAreas.RestoreHint"))}">
        <i class="fa-solid fa-rotate-left" inert></i> ${esc(game.i18n.localize("ND5T.ConcentrationAreas.Restore"))}</button></div>`;
}

/**
 * renderChatMessageHTML: fill the card and handle its button.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!(html instanceof HTMLElement) || !message.getFlag(MODULE_ID, CARD_FLAG)) return;
    const body = html.querySelector(".nd5t-concentration-areas-body");
    if (!body) return;
    _renderCard(message, body);
    if (body.dataset.bound) return;
    body.dataset.bound = "true";
    body.addEventListener("click", event => {
        const button = event.target.closest('button[data-action="nd5t-restore-concentration"]');
        if (!button || button.disabled) return;
        event.preventDefault();
        button.disabled = true;
        if (game.user.isActiveGM) {
            _restore(message, game.user).catch(err => console.error(`${MODULE_ID} | Concentration Areas: restore failed`, err));
            return;
        }
        const gm = game.users.activeGM;
        if (!gm) {
            ui.notifications.warn("ND5T.ConcentrationAreas.NoGM", { localize: true });
            button.disabled = false;
            return;
        }
        game.socket.emit(`module.${MODULE_ID}`, { action: SOCKET_ACTION, userId: gm.id, messageId: message.id });
    });
}

// ── Restoring ─────────────────────────────────────────────────────────

/**
 * Active GM: recreate the areas, the concentration and its dependent effects.
 * @param {ChatMessage} message
 * @param {User} user  Who asked for it.
 */
async function _restore(message, user) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    if (!state || state.restored || _restoring.has(message.id)) return;
    const doc = fromUuidSync(state.actorUuid, { strict: false });
    const actor = doc?.actor ?? doc;
    if (!(actor instanceof Actor) || !(user.isGM || actor.testUserPermission(user, "OWNER"))) return;
    _restoring.add(message.id);
    try {
        // Concentration first, so the dependents' links point at an existing effect
        const effectData = foundry.utils.deepClone(state.effect);
        const itemId = effectData.flags?.dnd5e?.item?.id;
        const concentrating = actor.effects.some(e => e.statuses?.has(CONFIG.specialStatusEffects.CONCENTRATING)
            && (e.getFlag("dnd5e", "item")?.id === itemId));
        if (!actor.effects.has(effectData._id) && !concentrating) {
            await actor.createEmbeddedDocuments("ActiveEffect", [effectData], { keepId: true, nd5tRestoring: true });
        }

        for (const { parentUuid, data } of state.dependents ?? []) {
            const parent = fromUuidSync(parentUuid, { strict: false });
            if (!parent?.effects || parent.effects.has(data._id)) continue;
            await parent.createEmbeddedDocuments("ActiveEffect", [foundry.utils.deepClone(data)], { keepId: true });
        }

        const byScene = new Map();
        for (const { sceneId, data } of state.regions) {
            if (!byScene.has(sceneId)) byScene.set(sceneId, []);
            byScene.get(sceneId).push(foundry.utils.deepClone(data));
        }
        for (const [sceneId, datas] of byScene) {
            const scene = game.scenes.get(sceneId);
            const missing = datas.filter(d => scene && !scene.regions.has(d._id));
            if (missing.length) {
                await scene.createEmbeddedDocuments("Region", missing, { keepId: true, dnd5e: { createActivityBehaviors: false } });
            }
        }
        await message.setFlag(MODULE_ID, `${CARD_FLAG}.restored`, true);
        debug(`Concentration Areas | Restored ${state.name} for ${actor.name}`);
    } finally {
        _restoring.delete(message.id);
    }
}

/**
 * Socket: the active GM restores a card for the caster's owner.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM) return;
    const sender = game.users.get(senderId);
    const message = game.messages.get(data.messageId);
    if (sender && message) await _restore(message, sender);
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initConcentrationAreas() {
    Hooks.on("deleteActiveEffect", _onDeleteActiveEffect);
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
}

registerSocketHandlers("Concentration Areas", [SOCKET_ACTION], _onSocketMessage);
