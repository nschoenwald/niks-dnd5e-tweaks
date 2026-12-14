/**
 * Crusher: "Once per turn, when you hit a creature with an attack that deals Bludgeoning damage, you can move it 5 feet
 * to an unoccupied space if the target is no more than one size larger than you."
 * Part of the feature in `./index.js` (history and overview there).
 *
 * The push is optional, so the damage card only offers a button. It opens core's destination picker
 * (`api.teleportTargeting.pickDestination`, as for Steel Wind Strike's landing) for the creature's token. The push can
 * go in any direction. Occupied spaces and spaces behind a wall are refused.
 *
 * The damage card carries `flags.niks-dnd5e-tweaks.crusher`: `{ turn, actor }` from its creation (the combat turn of
 * the hit, null outside combat), and `pushed` (the creature's name) once used. The button works during that turn only
 * (outside combat for 10 minutes), and for one card per turn. The active GM's client checks this again and moves tokens the attacker doesn't own.
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { coreApi } from "../../../core-integration.js";
import { convertLength } from "../../../utils/dnd5e-compat.js";
import { newestMessages } from "../../../utils/recent-messages.js";
import { emitSocket, emitToActiveGM } from "../../../utils/socket-router.js";
import { isOccupied } from "../../../utils/token-space.js";
import { getActiveCombat, getCombatTurnKey } from "../conditional-damage/index.js";
import { sizeRank } from "../conditional-damage/feature-helpers.js";
import { readHit } from "./hit.js";

const FLAG = "crusher";
const PUSH_FEET = 5;

/** Outside combat there is no turn that ends: how long a card offers the push. */
const OPEN_MS = 10 * 60 * 1000;

/** Damage cards whose push is being carried out on this client. */
const _busy = new Set();

const _label = key => `ND5T.DamageFeats.Push.${key}`;

/**
 * The current turn of the actor's combat, or null outside combat.
 * @param {Actor5e} actor
 * @returns {string|null}
 */
export function turnOf(actor) {
    return getCombatTurnKey(getActiveCombat(actor), actor);
}

/**
 * preCreateChatMessage: record the turn of a hit that can push.
 * @param {ChatMessage} message
 */
export function onPreCreateChatMessage(message) {
    try {
        if ((message.type !== "damage") || !getSetting("enableDamageFeats")) return;
        const hit = readHit(message);
        if (!hit?.crusher || !hit.targets.some(t => _canPush(hit.attacker, t))) return;
        message.updateSource({ flags: { [MODULE_ID]: { [FLAG]: { turn: turnOf(hit.attacker), actor: hit.attacker.uuid } } } });
    } catch (err) {
        console.error(`${MODULE_ID} | Crusher: reading the hit failed`, err);
    }
}

/**
 * Whether a target has a token and is no more than one size larger than the attacker.
 * @param {Actor5e} attacker
 * @param {{actor: Actor5e, token: TokenDocument|null}} target
 * @returns {boolean}
 */
function _canPush(attacker, { actor, token }) {
    if (!token) return false;
    const own = sizeRank(attacker);
    const other = sizeRank(actor);
    return (own === null) || (other === null) || (other <= own + 1);
}

/**
 * Why a card's push isn't available any more, as the last part of a localization key, or null when it is.
 * @param {ChatMessage} message
 * @param {Actor5e} attacker
 * @returns {"Used"|"TurnOver"|null}
 */
function _refusal(message, attacker) {
    const { turn, actor, pushed } = message.getFlag(MODULE_ID, FLAG);
    if (pushed) return "Used";
    if ((turn ?? null) !== turnOf(attacker)) return "TurnOver";
    if (!turn) return ((game.time.serverTime - message.timestamp) > OPEN_MS) ? "TurnOver" : null;
    for (const other of newestMessages()) {
        const flag = other.flags?.[MODULE_ID]?.[FLAG];
        if (flag?.pushed && (flag.actor === actor) && (flag.turn === turn)) return "Used";
    }
    return null;
}

/**
 * The push distance in a scene's units.
 * @param {Scene} scene
 * @returns {number}
 */
function _reach(scene) {
    return convertLength(PUSH_FEET, "ft", scene.grid.units) ?? PUSH_FEET;
}

/* -------------------------------------------- */
/*  The damage card                             */
/* -------------------------------------------- */

/**
 * dnd5e.renderChatMessage: a button per creature hit, or who was pushed.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
export function onRenderChatMessage(message, html) {
    const flag = message.flags?.[MODULE_ID]?.[FLAG];
    if (!flag || !html) return;
    html.querySelector(".nd5t-crusher-push")?.remove();
    const row = document.createElement("div");
    row.className = "nd5t-crusher-push";

    if (flag.pushed) {
        row.innerHTML = `<i class="fa-solid fa-hand-back-fist" inert></i> `;
        row.append(game.i18n.format(_label("Done"), { name: flag.pushed }));
    } else {
        if (!message.isAuthor || !getSetting("enableDamageFeats")) return;
        const hit = readHit(message);
        if (!hit?.crusher || _refusal(message, hit.attacker)) return;
        for (const target of hit.targets.filter(t => _canPush(hit.attacker, t))) {
            const button = document.createElement("button");
            button.type = "button";
            button.innerHTML = `<i class="fa-solid fa-hand-back-fist" inert></i> `;
            button.append(game.i18n.format(_label("Button"), { name: target.name }));
            button.addEventListener("click", event => {
                event.preventDefault();
                event.stopPropagation();
                _startPush(message, target).catch(err => console.error(`${MODULE_ID} | Crusher: the push failed`, err));
            });
            row.append(button);
        }
        if (!row.childElementCount) return;
    }
    const parent = html.querySelector(".chat-card") ?? html.querySelector(".message-content");
    parent?.append(row);
}

/**
 * updateChatMessage: once a push was used, take the button from the attacker's other cards.
 * @param {ChatMessage} message
 * @param {object} changes
 */
export function onUpdateChatMessage(message, changes) {
    if (!changes.flags?.[MODULE_ID]?.[FLAG]?.pushed || !message.isAuthor) return;
    for (const other of newestMessages()) {
        if ((other !== message) && other.isAuthor && other.flags?.[MODULE_ID]?.[FLAG]) ui.chat?.updateMessage(other);
    }
}

/* -------------------------------------------- */
/*  The push                                    */
/* -------------------------------------------- */

/**
 * Let the attacker pick the space and move the creature there.
 * @param {ChatMessage} message
 * @param {{actor: Actor5e, token: TokenDocument}} target
 * @returns {Promise<void>}
 */
async function _startPush(message, target) {
    const hit = readHit(message);
    const refused = hit ? _refusal(message, hit.attacker) : "Used";
    if (refused) return _warn(refused);
    const token = target.token.object;
    if (!token || (token.scene?.id !== canvas.scene?.id)) return _warn("NoToken");

    const api = coreApi()?.teleportTargeting;
    const canPick = api?.isActive?.() && ((coreApi()?.API_VERSION ?? 0) >= 13);
    const spot = canPick ? await api.pickDestination({
        sourceToken: token,
        itemName: game.i18n.format(_label("Title"), { name: token.name }),
        range: _reach(canvas.scene),
        canPlace: (topLeft, { center, distance }) => _spotCheck(token, topLeft, center, distance)
    }) : undefined;
    if (spot === undefined) return _warn("Manual");
    if (!spot) return;

    const data = { messageId: message.id, tokenUuid: token.document.uuid, x: spot.x, y: spot.y };
    if (token.document.isOwner) {
        const reason = await _performPush(data, game.user);
        if (reason) _warn(reason);
    } else emitToActiveGM({ action: "crusherPush", ...data }, { notify: "ND5T.NoGMConnected" });
}

/**
 * Whether the creature can be pushed to a space.
 * @param {Token} token
 * @param {{x: number, y: number}} topLeft
 * @param {{x: number, y: number}} center
 * @param {number} distance
 * @returns {true|string}
 */
function _spotCheck(token, topLeft, center, distance) {
    if (!(distance > 0)) return game.i18n.localize(_label("SameSpace"));
    if (isOccupied(token, topLeft)) return game.i18n.localize(_label("Occupied"));
    return !token.checkCollision(center, { type: "move", mode: "any" }) || game.i18n.localize(_label("Wall"));
}

/**
 * Check a push and carry it out, on the client of the token's owner or the active GM.
 * @param {{messageId: string, tokenUuid: string, x: number, y: number}} data
 * @param {User} user  Who asked, as the server names them.
 * @returns {Promise<string|null>}  Why it was refused, or null when done.
 */
async function _performPush({ messageId, tokenUuid, x, y }, user) {
    const message = game.messages.get(messageId);
    if (!message?.getFlag(MODULE_ID, FLAG) || !getSetting("enableDamageFeats")) return "Used";
    if (!user.isGM && (message.author !== user)) return "Used";
    const hit = readHit(message);
    if (!hit?.crusher || (!user.isGM && !hit.attacker.testUserPermission(user, "OWNER"))) return "Used";
    const refused = _refusal(message, hit.attacker);
    if (refused) return refused;

    const token = hit.targets.find(t => (t.token?.uuid === tokenUuid) && _canPush(hit.attacker, t))?.token;
    if (!token || !Number.isFinite(x) || !Number.isFinite(y)) return "NoToken";
    const { distance } = token.parent.grid.measurePath([{ x: token.x, y: token.y }, { x, y }], { gridSpaces: true });
    if (distance > _reach(token.parent) + 0.01) return "TooFar";

    if (_busy.has(hit.attacker.uuid)) return "Used";
    _busy.add(hit.attacker.uuid);
    try {
        // Foundry's action for being moved: no movement used up, not measured
        const moved = await token.move([{ x, y, elevation: token.elevation, action: "displace", snapped: true }]);
        if (moved === false) return "Blocked";
        await message.setFlag(MODULE_ID, `${FLAG}.pushed`, token.name);
        debug(`Crusher | ${hit.attacker.name} pushed ${token.name}`);
        return null;
    } finally {
        _busy.delete(hit.attacker.uuid);
    }
}

function _warn(reason) {
    ui.notifications.warn(_label(reason), { localize: true });
}

/**
 * Socket messages of the push: a request to the active GM, and its refusal.
 * @param {object} data
 * @param {User} sender
 */
export async function onPushSocket(data, sender) {
    if (data.action === "crusherPushRefused") {
        if (sender.isGM && /^[A-Za-z]+$/.test(String(data.reason))) _warn(data.reason);
        return;
    }
    if (!game.user.isActiveGM) return;
    const reason = await _performPush(data, sender);
    if (reason) emitSocket({ action: "crusherPushRefused", reason }, { to: sender });
}
