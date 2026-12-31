/**
 * Feature: Alert Initiative Swap
 * Description: After a creature with the 2024 Alert feat rolls initiative, a whispered chat card lets it swap its
 * initiative with an ally in the same combat, until the first round has passed.
 *
 * @introduced v14.136.0
 * @updated v14.155.1 (sends through the socket router's emitToActiveGM)
 * @updated v14.167.0 (the swap stays possible until the first round has passed; follows a changed initiative roll)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * Alert (PHB 2024): "Immediately after you roll Initiative, you can swap your Initiative with the Initiative of one
 * willing ally in the same combat. You can't make this swap if you or the ally has the Incapacitated condition."
 *
 * - Trigger: `Combat#rollInitiative` is wrapped, which every roll goes through (tracker d20, Roll All / Roll NPCs,
 *   Actor#rollInitiative from the sheet or token HUD, Prompt / Auto-Roll Initiative). Afterwards the rolling client
 *   stores the swap window on each rolled combatant with Alert (it owns them) and whispers a card to the owners and
 *   GMs. The 2014 Alert has no swap: only feats with identifier `alert` whose `system.source.rules` is 2024 (or
 *   without rules, in a world on the 2024 rules) count.
 * - Window: the flag `alertSwap` records the rolled value and the combat's round. The swap is possible until the first
 *   round has passed (rolled in a later round: until that round has passed), while the initiative is still the rolled
 *   one and no swap was made. Longer than the rules' "immediately", so nobody misses it at the start of a fight. The
 *   value moves along when the roll is changed (Initiative Sync). All state lives on the combatant, so the card is only a view: it is rebuilt from
 *   the combat on every render and whenever combatants, the combat or effects change, so allies who roll later appear.
 * - Allies: same side as the holder (player characters and player-owned actors count as friendly, others by token
 *   disposition, Secret has no side), with an initiative, not defeated, not Incapacitated (or a condition that
 *   includes it), not a group member, Legendary Action placeholder or creature following its summoner (Summon
 *   Initiative moves those with their leader). Hidden combatants are only offered to the GM. Willingness isn't asked.
 * - Swap: players can't change other combatants, so the request goes to the active GM through the socket router,
 *   authorized by the sender owning the holder. The GM re-checks everything and swaps both values (tiebreaker decimals
 *   included) in one update, which also marks the window used. If it is the turn of one of the two, the other takes
 *   over that turn, since it now has the place in the order; nobody else loses or repeats a turn. On the first turn of
 *   the combat the new order counts. The card marks who has already acted this round.
 * - Fallback: the combat tracker's context menu has "Swap Initiative (Alert)" while the window is open.
 */
import { MODULE_ID, debug, getSetting, isFeatureActive } from "../../context.js";
import { setInitiatives } from "../../utils/initiative-order.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { registerSocketHandlers, emitToActiveGM } from "../../utils/socket-router.js";
import { getSummonLeader } from "./summon-initiative.js";
import { registerRecognition, recognizeItem } from "../../utils/automation-registry.js";

const FLAG = "alertSwap";
const SOCKET_ACTION = "alertInitiativeSwap";
const SWAP_OPTION = "nd5tAlertSwap";
const CARD_CLASS = "nd5t-alert-swap";

/** Statuses that are or include the Incapacitated condition. */
const INCAPACITATING_STATUSES = ["incapacitated", "unconscious", "paralyzed", "petrified", "stunned", "dead"];

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Whether the world uses the 2024 rules.
 * @returns {boolean}
 */
function _isModernRules() {
    try {
        return (dnd5e?.settings?.rulesVersion ?? game.settings.get("dnd5e", "rulesVersion")) === "modern";
    } catch {
        return false;
    }
}

/**
 * Whether an actor has the 2024 Alert feat.
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function _hasAlert(actor) {
    const feat = actor?.items?.find(i => (i.type === "feat")
        && ((i.system?.identifier === "alert") || (i.name?.trim().toLowerCase() === "alert")));
    if (!feat) return false;
    const rules = feat.system?.source?.rules;
    return rules ? (String(rules) === "2024") : _isModernRules();
}

/**
 * Whether an actor has the Incapacitated condition or one that includes it.
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function _isIncapacitated(actor) {
    return INCAPACITATING_STATUSES.some(s => actor?.statuses?.has(s));
}

/**
 * The side used to decide who counts as an ally: player characters and player-owned actors are friendly.
 * @param {Combatant} combatant
 * @returns {number|null}
 */
function _side(combatant) {
    const actor = combatant.actor;
    if ((actor?.type === "character") || actor?.hasPlayerOwner) return CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    return combatant.token?.disposition ?? actor?.prototypeToken?.disposition ?? null;
}

/**
 * Whether a combatant can take part in a swap at all, as the holder or the ally.
 * @param {Combatant} combatant
 * @returns {boolean}
 */
function _canTakePart(combatant) {
    return Boolean(combatant?.actor) && !combatant.group && !combatant.isDefeated
        && !combatant.getFlag(MODULE_ID, "isLegendaryPlaceholder") && !getSummonLeader(combatant)
        && Number.isFinite(combatant.initiative) && !_isIncapacitated(combatant.actor);
}

// ── Window ────────────────────────────────────────────────────────────

/**
 * The stored swap window of a combatant.
 * @param {Combatant} combatant
 * @returns {{initiative: number, round: number, swappedWith: string|null}|null}
 */
function _state(combatant) {
    return combatant?.getFlag(MODULE_ID, FLAG) ?? null;
}

/**
 * Whether the swap window of a combatant is still open.
 * @param {Combat} combat
 * @param {Combatant} holder
 * @returns {boolean}
 */
function _isWindowOpen(combat, holder) {
    const state = _state(holder);
    if (!state || state.swappedWith) return false;
    if (holder.initiative !== state.initiative) return false;
    return combat.round <= Math.max(1, state.round);
}

/**
 * Whether a combatant already had its turn this round.
 * @param {Combat} combat
 * @param {Combatant} combatant
 * @returns {boolean}
 */
function _hasActed(combat, combatant) {
    return combat.started && (combat.turns.indexOf(combatant) < combat.turn);
}

/** A combatant as a choice: name, initiative and whether it already acted. */
function _allyLabel(combat, combatant) {
    const key = _hasActed(combat, combatant) ? "ND5T.AlertSwap.AllyActed" : "ND5T.AlertSwap.Ally";
    return game.i18n.format(key, { name: combatant.name, value: combatant.initiative });
}

/**
 * The allies a holder can swap with, as seen by a user.
 * @param {Combat} combat
 * @param {Combatant} holder
 * @param {User} [user]
 * @returns {Combatant[]}
 */
function _eligibleAllies(combat, holder, user = game.user) {
    const side = _side(holder);
    if ((side === null) || (side === CONST.TOKEN_DISPOSITIONS.SECRET)) return [];
    return combat.turns.filter(c => (c.id !== holder.id) && _canTakePart(c) && (_side(c) === side)
        && (user.isGM || !c.hidden));
}

/**
 * Whether a user may swap for this holder now.
 * @param {Combat} combat
 * @param {Combatant} holder
 * @param {User} [user]
 * @returns {boolean}
 */
function _canSwap(combat, holder, user = game.user) {
    if (!getSetting("enableAlertInitiativeSwap")) return false;
    if (!holder?.actor || !(user.isGM || holder.actor.testUserPermission(user, "OWNER"))) return false;
    return _isWindowOpen(combat, holder) && _canTakePart(holder) && _hasAlert(holder.actor);
}

// ── Roll ──────────────────────────────────────────────────────────────

/**
 * Wrapper for Combat#rollInitiative: open the swap window for rolled combatants with Alert.
 * @param {Function} wrapped
 * @param {string|string[]} ids
 * @param {...*} args
 * @returns {Promise<Combat>}
 */
async function _wrapRollInitiative(wrapped, ids, ...args) {
    const result = await wrapped(ids, ...args);
    try {
        if (isFeatureActive("enableAlertInitiativeSwap", "clientEnableAlertInitiativeSwap")) {
            await _openWindows(this, (typeof ids === "string") ? [ids] : (ids ?? []));
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Alert Initiative Swap: could not offer the swap`, err);
    }
    return result;
}

/**
 * Store the swap window on the rolled combatants with Alert and post their cards.
 * @param {Combat} combat
 * @param {string[]} ids
 */
async function _openWindows(combat, ids) {
    const holders = ids.map(id => combat.combatants.get(id))
        .filter(c => c?.isOwner && _canTakePart(c) && _hasAlert(c.actor));
    if (!holders.length) return;

    await combat.updateEmbeddedDocuments("Combatant", holders.map(c => ({
        _id: c.id,
        [`flags.${MODULE_ID}.${FLAG}`]: { initiative: c.initiative, round: combat.round, swappedWith: null }
    })), { turnEvents: false, [SWAP_OPTION]: true });

    for (const holder of holders) {
        debug(`Alert Initiative Swap | ${holder.name} rolled ${holder.initiative}, offering the swap`);
        await _postCard(combat, holder);
    }
}

/**
 * Whisper the swap card to the holder's owners and the GMs.
 * @param {Combat} combat
 * @param {Combatant} holder
 */
async function _postCard(combat, holder) {
    const actor = holder.actor;
    const whisper = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
    const title = game.i18n.localize("ND5T.AlertSwap.Title");
    const content = `
        <div class="dnd5e chat-card ${CARD_CLASS}" data-combat-id="${combat.id}" data-combatant-id="${holder.id}">
            <header class="card-header"><h3>${foundry.utils.escapeHTML(title)}</h3></header>
            <div class="nd5t-alert-swap-body"></div>
        </div>`;
    await ChatMessage.implementation.create({
        content,
        speaker: ChatMessage.implementation.getSpeaker({ actor, token: holder.token }),
        whisper,
        flags: { [MODULE_ID]: { [FLAG]: { combatId: combat.id, combatantId: holder.id } } }
    });
}

// ── Card ──────────────────────────────────────────────────────────────

/**
 * Fill a swap card from the current state of its combat.
 * @param {HTMLElement} card
 */
function _renderCard(card) {
    const body = card.querySelector(".nd5t-alert-swap-body");
    if (!body) return;
    const combat = game.combats?.get(card.dataset.combatId);
    const holder = combat?.combatants.get(card.dataset.combatantId);
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const note = (key, data = {}) => `<p class="nd5t-alert-swap-note">${esc(game.i18n.format(key, data))}</p>`;

    if (!holder) {
        body.innerHTML = note("ND5T.AlertSwap.Gone");
        return;
    }
    const state = _state(holder);
    if (state?.swappedWith) {
        const ally = combat.combatants.get(state.swappedWith);
        body.innerHTML = note("ND5T.AlertSwap.Swapped", {
            name: holder.name, ally: (ally && (game.user.isGM || !ally.hidden)) ? ally.name : "?",
            value: holder.initiative ?? "?"
        });
        return;
    }
    if (!_isWindowOpen(combat, holder)) {
        body.innerHTML = note("ND5T.AlertSwap.Expired");
        return;
    }
    if (_isIncapacitated(holder.actor)) {
        body.innerHTML = note("ND5T.AlertSwap.Incapacitated", { name: holder.name });
        return;
    }

    const intro = note("ND5T.AlertSwap.Intro", { name: holder.name, value: holder.initiative })
        + (_hasActed(combat, holder) ? note("ND5T.AlertSwap.HolderActed", { name: holder.name }) : "");
    const allies = _eligibleAllies(combat, holder);
    if (!allies.length) {
        body.innerHTML = intro + note("ND5T.AlertSwap.NoAllies");
        return;
    }
    const disabled = _canSwap(combat, holder) ? "" : " disabled";
    const buttons = allies.map(c => `
        <button type="button" data-action="nd5t-alert-swap" data-ally-id="${c.id}"${disabled}>
            <i class="fa-solid fa-right-left" inert></i> ${esc(_allyLabel(combat, c))}
        </button>`).join("");
    body.innerHTML = `${intro}<div class="card-buttons">${buttons}</div>`;
}

/**
 * Prepare a rendered chat message that holds a swap card.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!(html instanceof HTMLElement) || !message.getFlag(MODULE_ID, FLAG)) return;
    const card = html.querySelector(`.${CARD_CLASS}`);
    if (!card) return;
    _renderCard(card);
    if (card.dataset.bound) return;
    card.dataset.bound = "true";
    card.addEventListener("click", event => {
        const button = event.target.closest('button[data-action="nd5t-alert-swap"]');
        if (!button || button.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        _requestSwap(card.dataset.combatId, card.dataset.combatantId, button.dataset.allyId)
            .finally(() => _renderCard(card));
    });
}

/** Rebuild every swap card shown, after the combat, its combatants or their conditions changed. */
const _refreshCards = foundry.utils.debounce(() => {
    for (const card of document.querySelectorAll(`.${CARD_CLASS}[data-combat-id]`)) _renderCard(card);
}, 100);

// ── Swap ──────────────────────────────────────────────────────────────

/**
 * Ask for a swap: done here by a GM, otherwise sent to the active GM.
 * @param {string} combatId
 * @param {string} combatantId
 * @param {string} allyId
 * @returns {Promise<void>}
 */
async function _requestSwap(combatId, combatantId, allyId) {
    const combat = game.combats?.get(combatId);
    const holder = combat?.combatants.get(combatantId);
    if (!holder || !_canSwap(combat, holder)) {
        ui.notifications.warn("ND5T.AlertSwap.NotPossible", { localize: true });
        return;
    }
    if (game.user.isGM) {
        await _performSwap(combat, holder, allyId, game.user);
        return;
    }
    emitToActiveGM({ action: SOCKET_ACTION, userId: game.users.activeGM?.id, combatId, combatantId, allyId },
        { notify: "ND5T.AlertSwap.NoGM" });
}

/**
 * Swap the initiatives of a holder and an ally after checking that the user may.
 * @param {Combat} combat
 * @param {Combatant} holder
 * @param {string} allyId
 * @param {User} user  The user asking for the swap.
 * @returns {Promise<boolean>}
 */
async function _performSwap(combat, holder, allyId, user) {
    if (!_canSwap(combat, holder, user)) return false;
    const ally = _eligibleAllies(combat, holder, user).find(c => c.id === allyId);
    if (!ally) return false;

    // Whoever of the two has the turn hands it over with its place in the order
    const currentId = combat.combatant?.id ?? null;
    const current = (currentId === holder.id) ? ally.id : (currentId === ally.id) ? holder.id : currentId;
    const holderValue = holder.initiative;
    const allyValue = ally.initiative;

    await setInitiatives(combat, [
        { _id: holder.id, initiative: allyValue, [`flags.${MODULE_ID}.${FLAG}.swappedWith`]: ally.id },
        { _id: ally.id, initiative: holderValue }
    ], { current, operation: { [SWAP_OPTION]: true } });
    debug(`Alert Initiative Swap | ${holder.name} (${holderValue}) swapped with ${ally.name} (${allyValue})`);
    return true;
}

/**
 * Socket handler: the active GM swaps for a player who owns the holder.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM) return;
    const user = game.users.get(senderId);
    const combat = game.combats?.get(data.combatId);
    const holder = combat?.combatants.get(data.combatantId);
    if (!user || !holder) return;
    const done = await _performSwap(combat, holder, data.allyId, user);
    if (!done) debug(`Alert Initiative Swap | Request from ${user.name} for ${holder.name} refused`);
}

// ── Combat tracker ────────────────────────────────────────────────────

/**
 * Add "Swap Initiative (Alert)" to the combat tracker's context menu.
 * @param {ApplicationV2} app
 * @param {object[]} options
 */
function _onGetCombatantContextOptions(app, options) {
    const getCombatant = li => app.viewed?.combatants.get(li?.dataset?.combatantId);
    options.push({
        label: "ND5T.AlertSwap.ContextMenu",
        icon: "fa-solid fa-right-left",
        visible: li => {
            const holder = getCombatant(li);
            return Boolean(holder) && _canSwap(app.viewed, holder);
        },
        onClick: (event, li) => _promptSwap(app.viewed, getCombatant(li))
    });
}

/**
 * Ask which ally to swap with, from the context menu.
 * @param {Combat} combat
 * @param {Combatant} holder
 */
async function _promptSwap(combat, holder) {
    if (!holder) return;
    const allies = _eligibleAllies(combat, holder);
    if (!allies.length) {
        ui.notifications.info("ND5T.AlertSwap.NoAllies", { localize: true });
        return;
    }
    const allyId = await foundry.applications.api.DialogV2.wait({
        window: { title: "ND5T.AlertSwap.Title", icon: "fa-solid fa-right-left" },
        content: `<p>${foundry.utils.escapeHTML(game.i18n.format("ND5T.AlertSwap.Intro", {
            name: holder.name, value: holder.initiative
        }))}</p>`,
        buttons: allies.map(c => ({ action: c.id, label: _allyLabel(combat, c) })),
        rejectClose: false
    });
    if (allyId) await _requestSwap(combat.id, holder.id, allyId);
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the wrapper and hooks. Called in "setup" after Summon Initiative.
 */
export function initAlertInitiativeSwap() {
    patchMethod("CONFIG.Combat.documentClass.prototype.rollInitiative", _wrapRollInitiative, "WRAPPER");
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    // Core names the hook after the class: get{Class}ContextOptions, parent classes included
    Hooks.on("getCombatTrackerContextOptions", _onGetCombatantContextOptions);
    for (const hook of ["updateCombat", "deleteCombat", "createCombatant", "updateCombatant", "deleteCombatant",
        "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
        Hooks.on(hook, () => _refreshCards());
    }
}

registerSocketHandlers("Alert Initiative Swap", [SOCKET_ACTION], _onSocketMessage);

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableAlertInitiativeSwap", item => {
    const found = recognizeItem(item, { identifiers: ["alert"], names: /^alert$/i }, { types: ["feat"] });
    const rules = found && item.system.source?.rules;
    return (found && (rules ? (String(rules) === "2024") : _isModernRules())) ? found : null;
});
