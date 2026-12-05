/**
 * Feature: Ammunition Recovery
 * Description: Counts the ammunition each player character spends during a combat. When the combat ends, a card
 *              whispered to its owners offers to recover half of it (rounded down), as the Ammunition property
 *              allows after a fight.
 *
 * @introduced v14.145.0
 *
 * How it works
 *  - dnd5e.rollAttack (on the rolling client, before dnd5e takes the ammunition away) reports the ammunition
 *    update of an attack that used an Ammunition item (`rolls[0].options.ammunition`). Thrown weapons and
 *    returning ammunition aren't counted. Only attacks during a started combat the creature is part of count.
 *    The amount is read after every rollAttack handler has run, since midi-qol changes it in its own handler.
 *  - The count is kept on the actor (`flags.niks-dnd5e-tweaks.ammoSpent`: combat id and, per item id, name, image,
 *    count and a copy of the item for ammunition dnd5e deletes when it runs out). Owners can write it, so no GM is
 *    needed while rolling, and it survives reloads.
 *  - `deleteCombat` on the active GM: one card per player-owned combatant actor with spent ammunition, then the
 *    count is cleared. NPCs aren't offered (their ammunition is rarely tracked).
 *  - The card's button (owners only) adds half of each count back, or recreates a stack that ran out. Done once:
 *    the card's id is stored on the actor (`ammoRecovered`), which the card reads to show it as done.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { getActiveCombat } from "../../utils/combat-lookup.js";

const SPENT_FLAG = "ammoSpent";
const DONE_FLAG = "ammoRecovered";
const CARD_FLAG = "ammoRecovery";

/**
 * dnd5e.rollAttack: count the ammunition an attack is about to spend.
 * @param {D20Roll[]} rolls
 * @param {{subject: Activity|null, ammoUpdate: object|null}} data
 */
function _onRollAttack(rolls, { subject, ammoUpdate } = {}) {
    try {
        if (!getSetting("enableAmmunitionRecovery")) return;
        const ammoId = rolls?.[0]?.options?.ammunition;
        const actor = subject?.actor;
        if (!ammoId || !ammoUpdate || (ammoUpdate.id !== ammoId) || !actor?.isOwner || !subject.item?.isOwner) return;
        const ammo = actor.items.get(ammoId);
        const combat = ammo ? getActiveCombat(actor) : null;
        if (!combat) return;
        // Read before dnd5e takes the ammunition away; midi-qol changes `ammoUpdate.quantity` in its own
        // dnd5e.rollAttack handler, registered later, so the count is taken once every handler has run.
        const before = Number(ammo.system.quantity) || 0;
        const copy = ammo.toObject();
        queueMicrotask(() => _count(actor, combat, ammoId, copy, before, ammoUpdate));
    } catch (err) {
        console.error(`${MODULE_ID} | Ammunition Recovery failed`, err);
    }
}

/**
 * Add an attack's spent ammunition to the actor's count.
 * @param {Actor5e} actor
 * @param {Combat} combat
 * @param {string} ammoId
 * @param {object} copy        The ammunition item's data before the attack.
 * @param {number} before      Its quantity before the attack.
 * @param {object} ammoUpdate  dnd5e's ammunition update, after every rollAttack handler.
 */
function _count(actor, combat, ammoId, copy, before, ammoUpdate) {
    const spentNow = Math.max(0, before - (Number(ammoUpdate.quantity) || 0));
    if (!spentNow) return;
    const current = actor.getFlag(MODULE_ID, SPENT_FLAG);
    const state = (current?.combat === combat.id) ? foundry.utils.deepClone(current) : { combat: combat.id, items: {} };
    const entry = state.items[ammoId] ?? { name: copy.name, img: copy.img, count: 0 };
    entry.count += spentNow;
    // dnd5e deletes ammunition that runs out (auto-destroy): keep a copy to recreate it
    if (ammoUpdate.destroy || (ammoUpdate.quantity <= 0)) {
        delete copy._id;
        copy.system.quantity = 0;
        entry.data = copy;
    }
    state.items[ammoId] = entry;
    actor.setFlag(MODULE_ID, SPENT_FLAG, state)
        .catch(err => console.error(`${MODULE_ID} | Ammunition Recovery: could not count ammunition`, err));
}

/**
 * deleteCombat: offer the recovery to each player character that spent ammunition (active GM).
 * @param {Combat} combat
 */
async function _onDeleteCombat(combat) {
    if (!game.users.activeGM?.isSelf || !getSetting("enableAmmunitionRecovery")) return;
    const seen = new Set();
    for (const combatant of combat.combatants) {
        const actor = combatant.actor;
        if (!actor || seen.has(actor.uuid)) continue;
        seen.add(actor.uuid);
        const state = actor.getFlag(MODULE_ID, SPENT_FLAG);
        if (!state || (state.combat !== combat.id)) continue;
        try {
            await actor.unsetFlag(MODULE_ID, SPENT_FLAG);
            const entries = Object.entries(state.items ?? {})
                .map(([id, e]) => ({ id, name: e.name, img: e.img, spent: e.count, recover: Math.floor(e.count / 2), data: e.data ?? null }))
                .filter(e => e.spent > 0);
            if (!actor.hasPlayerOwner || !entries.some(e => e.recover > 0)) continue;
            await ChatMessage.implementation.create({
                speaker: ChatMessage.implementation.getSpeaker({ actor }),
                whisper: game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id),
                content: `<div class="dnd5e chat-card nd5t-ammo-recovery"><header class="card-header"><h3>${
                    foundry.utils.escapeHTML(game.i18n.localize("ND5T.AmmoRecovery.Title"))}</h3></header>
                    <div class="nd5t-ammo-recovery-body"></div></div>`,
                flags: { [MODULE_ID]: { [CARD_FLAG]: { actorUuid: actor.uuid, entries } } }
            });
            debug(`Ammunition Recovery | ${actor.name}: ${entries.map(e => `${e.spent} ${e.name}`).join(", ")}`);
        } catch (err) {
            console.error(`${MODULE_ID} | Ammunition Recovery: could not offer recovery for ${actor.name}`, err);
        }
    }
}

/**
 * Fill a recovery card from its state.
 * @param {ChatMessage} message
 * @param {HTMLElement} body
 */
function _renderCard(message, body) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    const actor = fromUuidSync(state.actorUuid, { strict: false });
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const rows = state.entries.map(e => `<li>${esc(game.i18n.format("ND5T.AmmoRecovery.Line",
        { name: e.name, spent: e.spent, recover: e.recover }))}</li>`).join("");
    const done = actor?.getFlag(MODULE_ID, DONE_FLAG)?.[message.id];
    let footer;
    if (!actor) footer = `<p>${esc(game.i18n.localize("ND5T.AmmoRecovery.Gone"))}</p>`;
    else if (done) footer = `<p><i class="fa-solid fa-check" inert></i> ${esc(game.i18n.localize("ND5T.AmmoRecovery.Done"))}</p>`;
    else {
        const disabled = actor.isOwner ? "" : " disabled";
        footer = `<div class="card-buttons"><button type="button" data-action="nd5t-ammo-recover"${disabled}>
            <i class="fa-solid fa-arrow-rotate-left" inert></i> ${esc(game.i18n.localize("ND5T.AmmoRecovery.Button"))}</button></div>`;
    }
    body.innerHTML = `<ul>${rows}</ul>${footer}`;
}

/**
 * Add the recovered ammunition back to the actor. Runs on the clicking owner's client.
 * @param {ChatMessage} message
 */
async function _recover(message) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    const actor = fromUuidSync(state?.actorUuid, { strict: false });
    if (!actor?.isOwner || actor.getFlag(MODULE_ID, DONE_FLAG)?.[message.id]) return;
    await actor.setFlag(MODULE_ID, DONE_FLAG, { [message.id]: true });
    const updates = [];
    const creates = [];
    for (const entry of state.entries) {
        if (!(entry.recover > 0)) continue;
        const item = actor.items.get(entry.id);
        if (item) updates.push({ _id: item.id, "system.quantity": (Number(item.system.quantity) || 0) + entry.recover });
        else if (entry.data) {
            const data = foundry.utils.deepClone(entry.data);
            data.system.quantity = entry.recover;
            creates.push(data);
        }
    }
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
    if (creates.length) await actor.createEmbeddedDocuments("Item", creates);
    ui.chat?.updateMessage?.(message);
}

/**
 * renderChatMessageHTML: draw a recovery card and bind its button.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!(html instanceof HTMLElement) || !message.getFlag(MODULE_ID, CARD_FLAG)) return;
    const body = html.querySelector(".nd5t-ammo-recovery-body");
    if (!body) return;
    _renderCard(message, body);
    if (body.dataset.bound) return;
    body.dataset.bound = "true";
    body.addEventListener("click", event => {
        const button = event.target.closest('button[data-action="nd5t-ammo-recover"]');
        if (!button || button.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        _recover(message).catch(err => console.error(`${MODULE_ID} | Ammunition Recovery: could not recover`, err));
    });
}

/**
 * Re-render recovery cards when an actor's recovery state changes (the button turns into "done" everywhere).
 * @param {Actor5e} actor
 * @param {object} changes
 */
function _onUpdateActor(actor, changes) {
    const done = foundry.utils.getProperty(changes, `flags.${MODULE_ID}.${DONE_FLAG}`);
    if (!done) return;
    for (const id of Object.keys(done)) {
        const message = game.messages.get(id);
        if (message) ui.chat?.updateMessage?.(message);
    }
}

/**
 * Initialize Ammunition Recovery. Called once during the "setup" phase from main.js.
 */
export function initAmmunitionRecovery() {
    Hooks.on("dnd5e.rollAttack", _onRollAttack);
    Hooks.on("deleteCombat", combat => {
        _onDeleteCombat(combat).catch(err => console.error(`${MODULE_ID} | Ammunition Recovery failed`, err));
    });
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    Hooks.on("updateActor", _onUpdateActor);
}
