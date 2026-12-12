/**
 * Feature: Initiative Follows Changed Rolls
 * Description: When an initiative roll in chat is changed after it was rolled (Retroactive Advantage / Disadvantage, Dice Rerolls), the combat tracker gets the new value.
 *
 * @introduced v14.167.0
 *
 * Foundry writes a combatant's initiative when it is rolled and doesn't link the chat message to it. Here the
 * combatant is found through the message's speaker and the value: only an initiative that is still the rolled one is
 * changed, so a number the GM typed in stays.
 *
 *  - Alert Initiative Swap: after a swap the rolled value belongs to the other creature, so that one is changed. An
 *    open swap window moves along with the new value.
 *  - Creatures that share a roll (dnd5e's group initiative, combatant groups) all get the new value. Summons that
 *    follow their summoner are moved by Summon Initiative.
 *  - Works for every module that changes the message's `rolls`, also Carolingian UI's own advantage buttons. Those
 *    change the prepared roll before the update, so the old value is read from the message's source.
 *
 * The active GM's client writes it, or without a GM the client that changed the roll.
 */
import { MODULE_ID, debug, getSetting, log } from "../../context.js";
import { setInitiatives } from "../../utils/initiative-order.js";

const FROM_OPTION = "nd5tInitiativeFrom";
const SWAP_FLAG = "alertSwap";

/**
 * Whether a chat message is an initiative roll.
 * @param {ChatMessage|null} message
 * @returns {boolean}
 */
export function isInitiativeMessage(message) {
    return (message?.system?.type === "initiative") || (message?.flags?.core?.initiativeRoll === true);
}

/** The total of a message's roll as stored. */
function _storedTotal(message) {
    const stored = message._source?.rolls?.[0];
    const total = (typeof stored === "string") ? JSON.parse(stored).total : stored?.total;
    return Number.isFinite(total) ? total : null;
}

const _swap = combatant => combatant.flags?.[MODULE_ID]?.[SWAP_FLAG] ?? null;

/** Whether an initiative is this value, despite a tiebreaker's decimals. */
const _isValue = (combatant, value) => Number.isFinite(combatant?.initiative) && (Math.abs(combatant.initiative - value) < 1e-6);

/**
 * The combatants whose initiative comes from a message's roll.
 * @param {ChatMessage} message
 * @param {number|null} [value]  The roll's total.
 * @returns {{combat: Combat, carriers: Combatant[]}|null}
 */
export function getInitiativeCarriers(message, value = _storedTotal(message)) {
    const { scene, token, actor } = message.speaker ?? {};
    if (!Number.isFinite(value) || !(token || actor)) return null;
    const rolledBy = c => token
        ? ((c.tokenId === token) && (!c.sceneId || !scene || (c.sceneId === scene)))
        : (!c.tokenId && (c.actorId === actor));
    const combats = [...game.combats].sort((a, b) => Number(b.active) - Number(a.active));
    for (const combat of combats) {
        const all = [...combat.combatants];
        const carriers = new Set();
        for (const roller of all.filter(rolledBy)) {
            const partner = combat.combatants.get(_swap(roller)?.swappedWith)
                ?? all.find(c => _swap(c)?.swappedWith === roller.id);
            const carrier = [partner, roller].find(c => _isValue(c, value));
            if (!carrier) continue;
            carriers.add(carrier);
            const group = roller.getInitiativeGroupingKey?.();
            if (!group) continue;
            for (const c of all) if (_isValue(c, value) && (c.getInitiativeGroupingKey?.() === group)) carriers.add(c);
        }
        if (carriers.size) return { combat, carriers: [...carriers] };
    }
    return null;
}

const _isActive = () => getSetting("enableRetroactiveAdvantage") || getSetting("enableDiceRerolls");

/** preUpdateChatMessage: tell every client what the roll was before. */
function _onPreUpdateChatMessage(message, changes, options) {
    if (("rolls" in changes) && isInitiativeMessage(message)) options[FROM_OPTION] = _storedTotal(message);
}

/** updateChatMessage: give the combatants the new value. */
async function _onUpdateChatMessage(message, changes, options, userId) {
    if (!("rolls" in changes) || !isInitiativeMessage(message) || !_isActive()) return;
    const activeGM = game.users.activeGM;
    if (activeGM ? !activeGM.isSelf : (userId !== game.user.id)) return;
    const from = options[FROM_OPTION];
    const to = message.rolls[0]?.total;
    if (!Number.isFinite(from) || !Number.isFinite(to) || (from === to)) return;
    try {
        const found = getInitiativeCarriers(message, from);
        if (!found) {
            debug(`Initiative Sync | ${message.speaker?.alias}: the tracker no longer has ${from}, left alone`);
            return;
        }
        const { combat, carriers } = found;
        await setInitiatives(combat, carriers.map(c => {
            const update = { _id: c.id, initiative: to };
            const swap = _swap(c);
            // The creature can still use Alert's swap with its new value
            if (swap && !swap.swappedWith && (swap.initiative === c.initiative)) {
                update[`flags.${MODULE_ID}.${SWAP_FLAG}.initiative`] = to;
            }
            return update;
        }));
        debug(`Initiative Sync | ${carriers.map(c => c.name).join(", ")}: ${from} → ${to}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Initiative Sync: could not update the combat tracker`, err);
    }
}

export function initInitiativeSync() {
    Hooks.on("preUpdateChatMessage", _onPreUpdateChatMessage);
    Hooks.on("updateChatMessage", _onUpdateChatMessage);
    log("Initiative Sync | The combat tracker follows changed initiative rolls.");
}
