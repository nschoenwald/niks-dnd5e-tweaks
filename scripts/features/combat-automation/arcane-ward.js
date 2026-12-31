/**
 * Feature: Arcane Ward Automation
 * Description: The Abjurer's Arcane Ward is created and recharged by Abjuration spells cast with a spell slot,
 * absorbs the wizard's damage, and Projected Ward offers to absorb damage a nearby creature took.
 *
 * @introduced v14.139.0
 * @updated v14.155.1 (sends through the socket router's emitToActiveGM)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * The PHB item (identifier `arcane-ward`, 2014 and 2024 alike here) keeps the ward's Hit Points as its uses (maximum
 * `2 × wizard level + Int`, emptied on a Long Rest) and has buttons for creating, damaging and restoring it. This
 * feature uses those uses:
 *
 * - Create / recharge (`dnd5e.postUseActivity`, casting client): an Abjuration spell cast with a spell slot creates
 *   the ward at full Hit Points if it wasn't created since the last Long Rest (the item's "Create Ward" activity use,
 *   or this module's flag for items without one), otherwise it regains 2 × the slot's level. A short chat card.
 * - Absorb (`dnd5e.preApplyDamage`, applying client, which owns the wizard): resistances and vulnerabilities are
 *   already applied there. The ward takes the damage first (before temporary Hit Points), up to its Hit Points; the
 *   Hit Point and temporary Hit Point updates are recalculated for the rest. midi-qol applies damage with the same
 *   hook and uses the changed updates. Deductions still being saved are counted, so damage applied twice in a row
 *   can't use the same ward Hit Points.
 * - Projected Ward (`dnd5e.applyDamage`, applying client): when a creature loses Hit Points or temporary Hit Points,
 *   each Abjurer with Projected Ward and ward Hit Points left, within 30 ft (on the viewed scene), who can see it, isn't
 *   Incapacitated and has its Reaction gets a whispered card. Its button (wizard's owner) has the active GM give back
 *   the damage up to the ward's Hit Points (Hit Points first, then temporary ones) and take it off the ward. The
 *   Reaction counts as used until the wizard's next turn starts (flag `projectedWardUsed`, cleared by the active GM);
 *   with midi-qol, its Reaction marker counts too. Outside combat there is no limit.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { registerSocketHandlers, emitToActiveGM } from "../../utils/socket-router.js";
import { castWithSlot } from "../../utils/spell-casting.js";
import { areTokensWithin, tokenDistance } from "../../utils/token-distance.js";
import { canSee } from "../../utils/creature-sight.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

const CREATED_FLAG = "arcaneWardCreated";
const REACTION_FLAG = "projectedWardUsed";
const CARD_FLAG = "projectedWard";
const SOCKET_ACTION = "projectedWard";
const INCAPACITATING = ["incapacitated", "unconscious", "paralyzed", "petrified", "stunned", "dead"];

/** Ward Hit Points taken but not yet saved, by ward item uuid. */
const _pending = new Map();
/** Damage a ward absorbed, by the update object of the damage application. */
const _absorbed = new WeakMap();

/**
 * Damage the creature's Arcane Ward took off a damage application, for later `dnd5e.preApplyDamage` handlers.
 * @param {object} updates  The hook's update object.
 * @returns {number}
 */
export function wardAbsorbed(updates) {
    return _absorbed.get(updates) ?? 0;
}

/** Hit Points before damage, by actor uuid, from preApplyDamage to applyDamage. */
const _before = new Map();
/** Cards being resolved on this (GM) client. */
const _resolving = new Set();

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
        && ((i.system?.identifier === identifier) || name.test((i.name ?? "").trim()))) ?? null;
}

/**
 * The actor's Arcane Ward item.
 * @param {Actor5e|null} actor
 * @returns {Item5e|null}
 */
function _wardItem(actor) {
    return _feature(actor, "arcane-ward", /^arcane ward$/i);
}

/**
 * The ward's current Hit Points, minus deductions still being saved.
 * @param {Item5e} ward
 * @returns {number}
 */
function _wardHP(ward) {
    const value = Number(ward?.system?.uses?.value) || 0;
    return Math.max(0, value - (_pending.get(ward.uuid) ?? 0));
}

/**
 * The "Create Ward" activity: the one with uses of its own that it spends.
 * @param {Item5e} ward
 * @returns {Activity|null}
 */
function _createActivity(ward) {
    return ward.system.activities?.find(a => (Number(a.uses?.max) > 0)
        && a.consumption?.targets?.some(t => t.type === "activityUses")) ?? null;
}

/**
 * Whether the ward was created since the last Long Rest.
 * @param {Item5e} ward
 * @returns {boolean}
 */
function _isCreated(ward) {
    const create = _createActivity(ward);
    if (create) return Number(create.uses.value) < Number(create.uses.max);
    return Boolean(ward.getFlag(MODULE_ID, CREATED_FLAG));
}

/**
 * Whether an actor is Incapacitated or has a condition that includes it.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isIncapacitated(actor) {
    return INCAPACITATING.some(s => actor?.statuses?.has(s));
}

// ── Chat ──────────────────────────────────────────────────────────────

/**
 * Users who see the ward's notes: the wizard's owners and the GMs.
 * @param {Actor5e} actor
 * @returns {string[]}
 */
function _whisperTo(actor) {
    return game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
}

/**
 * Post a short whispered note about the ward.
 * @param {Actor5e} actor
 * @param {string} key
 * @param {object} data
 */
async function _note(actor, key, data) {
    const text = foundry.utils.escapeHTML(game.i18n.format(key, data));
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor }),
        whisper: _whisperTo(actor),
        content: `<div class="dnd5e chat-card nd5t-arcane-ward"><p><i class="fa-solid fa-shield-halved" inert></i> ${text}</p></div>`
    });
}

// ── Create / recharge ─────────────────────────────────────────────────

/**
 * An Abjuration spell cast with a spell slot creates or recharges the ward.
 * @param {Activity} activity  The used activity, its item scaled to the slot.
 * @param {object} usageConfig
 */
async function _onPostUseActivity(activity, usageConfig) {
    try {
        const item = activity?.item;
        const actor = activity?.actor;
        if (!getSetting("enableArcaneWard") || !actor?.isOwner) return;
        if ((item?.system?.school !== "abj") || !castWithSlot(item, activity)) return;
        if (usageConfig?.consume?.spellSlot === false) return;
        const ward = _wardItem(actor);
        if (!ward) return;
        const max = Number(ward.system.uses?.max) || 0;
        if (!max) return;

        if (!_isCreated(ward)) {
            const update = { "system.uses.spent": 0 };
            const create = _createActivity(ward);
            if (create) update[`system.activities.${create.id}.uses.spent`] = Number(create.uses.spent ?? 0) + 1;
            else update[`flags.${MODULE_ID}.${CREATED_FLAG}`] = true;
            await ward.update(update);
            await _note(actor, "ND5T.ArcaneWard.Created", { name: actor.name, hp: max, spell: item.name });
            return;
        }
        const level = Number(item.system.level) || 1;
        const spent = Number(ward.system.uses.spent) || 0;
        const gained = Math.min(spent, 2 * level);
        if (!gained) return;
        await ward.update({ "system.uses.spent": spent - gained });
        await _note(actor, "ND5T.ArcaneWard.Recharged", { name: actor.name, gained, hp: max - spent + gained, max, spell: item.name });
    } catch (err) {
        console.error(`${MODULE_ID} | Arcane Ward: could not create or recharge the ward`, err);
    }
}

/**
 * Forget the module's "created" flag on a Long Rest (items without a "Create Ward" activity).
 * @param {Actor5e} actor
 * @param {object} result
 * @param {object} config
 */
function _onRestCompleted(actor, result, config) {
    if (!(config?.type === "long" || result?.longRest || config?.longRest)) return;
    const ward = _wardItem(actor);
    if (ward?.getFlag(MODULE_ID, CREATED_FLAG) && ward.isOwner) ward.unsetFlag(MODULE_ID, CREATED_FLAG);
}

// ── Absorb ────────────────────────────────────────────────────────────

/**
 * Read a Hit Point update written as a flat or a nested key.
 * @param {object} updates
 * @param {string} key  E.g. "system.attributes.hp.value".
 * @returns {number|undefined}
 */
function _getUpdate(updates, key) {
    return (key in updates) ? updates[key] : foundry.utils.getProperty(updates, key);
}

/**
 * Write a Hit Point update the way it was given.
 * @param {object} updates
 * @param {string} key
 * @param {number} value
 */
function _setUpdate(updates, key, value) {
    if ((key in updates) || (foundry.utils.getProperty(updates, key) === undefined)) updates[key] = value;
    else foundry.utils.setProperty(updates, key, value);
}

/**
 * Before damage is applied: the wizard's ward absorbs it, and every creature's Hit Points are remembered for
 * Projected Ward.
 * @param {Actor5e} actor
 * @param {number} amount   Damage after resistances (negative for healing).
 * @param {object} updates  Actor updates about to be made.
 * @param {object} options
 */
function _onPreApplyDamage(actor, amount, updates, options) {
    try {
        if (!getSetting("enableArcaneWard") || !(amount > 0)) return;
        const hp = actor.system?.attributes?.hp;
        if (!hp) return;
        _before.set(actor.uuid, { value: hp.value, temp: hp.temp || 0, options });

        const ward = _wardItem(actor);
        const wardHP = ward ? _wardHP(ward) : 0;
        if (!wardHP) return;
        const absorbed = Math.min(wardHP, amount);
        const remaining = amount - absorbed;
        _absorbed.set(updates, absorbed);

        const valueKey = "system.attributes.hp.value";
        const tempKey = "system.attributes.hp.temp";
        const newValue = _getUpdate(updates, valueKey);
        const hpLoss = Number.isFinite(newValue) ? Math.max(0, hp.value - newValue) : 0;
        const tempLoss = Math.min(hp.temp || 0, remaining);
        _setUpdate(updates, tempKey, (hp.temp || 0) - tempLoss);
        _setUpdate(updates, valueKey, hp.value - Math.min(hpLoss, Math.max(0, remaining - tempLoss)));

        _pending.set(ward.uuid, (_pending.get(ward.uuid) ?? 0) + absorbed);
        const left = wardHP - absorbed;
        ward.update({ "system.uses.spent": (Number(ward.system.uses.spent) || 0) + absorbed })
            .catch(err => console.error(`${MODULE_ID} | Arcane Ward: could not update the ward`, err))
            .finally(() => {
                const pending = (_pending.get(ward.uuid) ?? 0) - absorbed;
                if (pending > 0) _pending.set(ward.uuid, pending);
                else _pending.delete(ward.uuid);
            });
        _note(actor, "ND5T.ArcaneWard.Absorbed", { name: actor.name, absorbed, left })
            .catch(err => console.error(`${MODULE_ID} | Arcane Ward: could not post the note`, err));
        debug(`Arcane Ward | ${actor.name}'s ward absorbed ${absorbed} of ${amount} (${left} left)`);
    } catch (err) {
        console.error(`${MODULE_ID} | Arcane Ward: could not absorb the damage`, err);
    }
}

// ── Projected Ward ────────────────────────────────────────────────────

/**
 * Whether the wizard's Reaction is still free: unused since its last turn started (in a running combat).
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _hasReaction(actor) {
    if (isMidiActive() && globalThis.MidiQOL?.hasUsedReaction?.(actor)) return false;
    const used = actor.getFlag(MODULE_ID, REACTION_FLAG);
    if (!used) return true;
    const combat = game.combats?.get(used.combatId);
    return !(combat?.started);
}

/**
 * Whether a wizard can project its ward to a creature now.
 * @param {Actor5e} wizard
 * @returns {boolean}
 */
function _canProject(wizard) {
    const ward = _wardItem(wizard);
    return Boolean(ward && (_wardHP(ward) > 0) && _feature(wizard, "projected-ward", /^projected ward$/i)
        && !_isIncapacitated(wizard) && _hasReaction(wizard));
}

/**
 * After damage was applied: offer Projected Ward to Abjurers who could have absorbed it.
 * @param {Actor5e} actor
 * @param {number} amount
 */
function _onApplyDamage(actor, amount) {
    const before = _before.get(actor.uuid);
    _before.delete(actor.uuid);
    try {
        if (!before || !(amount > 0) || !getSetting("enableArcaneWard") || !getSetting("arcaneWardProjectedPrompt")) return;
        if (!canvas?.ready) return;
        const hp = actor.system.attributes.hp;
        const lostHP = Math.max(0, before.value - hp.value);
        const lostTemp = Math.max(0, before.temp - (hp.temp || 0));
        if (!(lostHP + lostTemp)) return;
        const target = actor.getActiveTokens(false, false).find(t => t.scene === canvas.scene) ?? null;
        if (!target) return;

        for (const token of canvas.tokens.placeables) {
            const wizard = token.actor;
            if (!wizard || (wizard === actor) || (wizard.uuid === actor.uuid) || !_canProject(wizard)) continue;
            if (!areTokensWithin(token, target, 30)) continue;
            if (!canSee(token, target, tokenDistance(token, target))) continue;
            _postProjectCard(wizard, actor, { lostHP, lostTemp })
                .catch(err => console.error(`${MODULE_ID} | Arcane Ward: could not offer Projected Ward`, err));
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Arcane Ward: could not check Projected Ward`, err);
    }
}

/**
 * Whisper the Projected Ward card to the wizard's owners.
 * @param {Actor5e} wizard
 * @param {Actor5e} target
 * @param {{lostHP: number, lostTemp: number}} lost
 */
async function _postProjectCard(wizard, target, lost) {
    const total = lost.lostHP + lost.lostTemp;
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor: wizard }),
        whisper: _whisperTo(wizard),
        content: `<div class="dnd5e chat-card nd5t-projected-ward">
            <header class="card-header"><h3>${foundry.utils.escapeHTML(game.i18n.localize("ND5T.ArcaneWard.ProjectTitle"))}</h3></header>
            <div class="nd5t-projected-ward-body"></div></div>`,
        flags: { [MODULE_ID]: { [CARD_FLAG]: {
            wizard: wizard.uuid, target: target.uuid, lostHP: lost.lostHP, lostTemp: lost.lostTemp, total, result: null
        } } }
    });
}

/**
 * Fill a Projected Ward card from its state.
 * @param {ChatMessage} message
 * @param {HTMLElement} body
 */
function _renderProjectCard(message, body) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    const wizard = fromUuidSync(state.wizard, { strict: false });
    const target = fromUuidSync(state.target, { strict: false });
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const p = (key, data) => `<p>${esc(game.i18n.format(key, data))}</p>`;
    if (!wizard || !target) {
        body.innerHTML = p("ND5T.ArcaneWard.ProjectGone", {});
        return;
    }
    if (state.result) {
        body.innerHTML = p("ND5T.ArcaneWard.Projected", { name: wizard.name, target: target.name, absorbed: state.result.absorbed });
        return;
    }
    const ward = _wardItem(wizard);
    const wardHP = ward ? _wardHP(ward) : 0;
    const intro = p("ND5T.ArcaneWard.ProjectIntro", { target: target.name, damage: state.total, ward: wardHP });
    if (!_canProject(wizard)) {
        body.innerHTML = intro + p(_hasReaction(wizard) ? "ND5T.ArcaneWard.ProjectUnavailable" : "ND5T.ArcaneWard.ReactionUsed", {});
        return;
    }
    const absorb = Math.min(wardHP, state.total);
    const disabled = wizard.isOwner ? "" : " disabled";
    body.innerHTML = `${intro}<div class="card-buttons"><button type="button" data-action="nd5t-projected-ward"${disabled}>
        <i class="fa-solid fa-shield-halved" inert></i> ${esc(game.i18n.format("ND5T.ArcaneWard.ProjectButton", { absorb }))}
        </button></div>`;
}

/**
 * Prepare a rendered Projected Ward card.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!(html instanceof HTMLElement) || !message.getFlag(MODULE_ID, CARD_FLAG)) return;
    const body = html.querySelector(".nd5t-projected-ward-body");
    if (!body) return;
    _renderProjectCard(message, body);
    if (body.dataset.bound) return;
    body.dataset.bound = "true";
    body.addEventListener("click", event => {
        const button = event.target.closest('button[data-action="nd5t-projected-ward"]');
        if (!button || button.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        _requestProject(message);
    });
}

/**
 * Ask for the projection: done here by a GM, otherwise by the active GM.
 * @param {ChatMessage} message
 */
function _requestProject(message) {
    if (game.user.isGM) {
        _resolveProject(message, game.user).catch(err => console.error(`${MODULE_ID} | Arcane Ward: Projected Ward failed`, err));
        return;
    }
    emitToActiveGM({ action: SOCKET_ACTION, userId: game.users.activeGM?.id, messageId: message.id },
        { notify: "ND5T.ArcaneWard.NoGM" });
}

/**
 * Absorb the damage of a Projected Ward card: give the target its Hit Points back and take them off the ward.
 * Runs on a GM client.
 * @param {ChatMessage} message
 * @param {User} user  The user who clicked.
 */
async function _resolveProject(message, user) {
    const state = message.getFlag(MODULE_ID, CARD_FLAG);
    if (!state || state.result || _resolving.has(message.id)) return;
    const wizard = fromUuidSync(state.wizard, { strict: false });
    const target = fromUuidSync(state.target, { strict: false });
    if (!wizard || !target || !(user.isGM || wizard.testUserPermission(user, "OWNER")) || !_canProject(wizard)) return;
    _resolving.add(message.id);
    try {
        const ward = _wardItem(wizard);
        const absorbed = Math.min(_wardHP(ward), state.total);
        if (!absorbed) return;
        const hp = target.system.attributes.hp;
        const hpBack = Math.min(absorbed, state.lostHP);
        const tempBack = Math.min(absorbed - hpBack, state.lostTemp);
        await target.update({
            "system.attributes.hp.value": Math.min(hp.value + hpBack, hp.effectiveMax ?? hp.max ?? (hp.value + hpBack)),
            "system.attributes.hp.temp": (hp.temp || 0) + tempBack
        });
        await ward.update({ "system.uses.spent": (Number(ward.system.uses.spent) || 0) + absorbed });

        const combat = game.combats?.find(c => c.started && c.combatants.some(cb => cb.actor?.uuid === wizard.uuid));
        if (combat) {
            await wizard.setFlag(MODULE_ID, REACTION_FLAG, { combatId: combat.id, round: combat.round, turn: combat.turn });
        }
        await message.setFlag(MODULE_ID, CARD_FLAG, { ...state, result: { absorbed } });
        debug(`Arcane Ward | ${wizard.name} projected the ward to ${target.name}, absorbing ${absorbed}`);
    } finally {
        _resolving.delete(message.id);
    }
}

/**
 * Socket handler: the active GM resolves a Projected Ward card for the wizard's owner.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM || !getSetting("enableArcaneWard")) return;
    const user = game.users.get(senderId);
    const message = game.messages.get(data.messageId);
    if (user && message) await _resolveProject(message, user);
}

/**
 * Active GM: the Reaction comes back when the wizard's turn starts, or when its combat ends.
 * @param {Combat} combat
 * @param {object} changed
 */
async function _onUpdateCombat(combat, changed) {
    if (!game.user.isActiveGM || !(("turn" in changed) || ("round" in changed))) return;
    const actor = combat.combatant?.actor;
    if (actor?.getFlag(MODULE_ID, REACTION_FLAG)) await actor.unsetFlag(MODULE_ID, REACTION_FLAG);
}

/**
 * Active GM: clear the Reaction marks of a deleted combat.
 * @param {Combat} combat
 */
async function _onDeleteCombat(combat) {
    if (!game.user.isActiveGM) return;
    for (const c of combat.combatants) {
        if (c.actor?.getFlag(MODULE_ID, REACTION_FLAG)?.combatId === combat.id) await c.actor.unsetFlag(MODULE_ID, REACTION_FLAG);
    }
}

/** Re-render open Projected Ward cards when a ward or a Reaction changes. */
const _refreshCards = foundry.utils.debounce(() => {
    for (const body of document.querySelectorAll(".nd5t-projected-ward-body")) {
        const id = body.closest("[data-message-id]")?.dataset.messageId;
        const message = game.messages.get(id);
        if (message?.getFlag(MODULE_ID, CARD_FLAG)) _renderProjectCard(message, body);
    }
}, 100);

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initArcaneWard() {
    Hooks.on("dnd5e.postUseActivity", _onPostUseActivity);
    Hooks.on("dnd5e.restCompleted", _onRestCompleted);
    Hooks.on("dnd5e.preApplyDamage", _onPreApplyDamage);
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    Hooks.on("updateCombat", _onUpdateCombat);
    Hooks.on("deleteCombat", _onDeleteCombat);
    for (const hook of ["updateItem", "updateActor", "updateCombat", "createActiveEffect", "deleteActiveEffect"]) {
        Hooks.on(hook, () => _refreshCards());
    }
}

registerSocketHandlers("Arcane Ward", [SOCKET_ACTION], _onSocketMessage);

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableArcaneWard", itemRecognizer([
    { identifiers: ["arcane-ward"], names: /^arcane ward$/i }, { identifiers: ["projected-ward"], names: /^projected ward$/i }
], { types: ["feat"] }));
