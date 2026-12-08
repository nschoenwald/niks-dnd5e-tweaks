/**
 * Socket router: one listener on the module's socket channel, handlers registered by the features themselves.
 *
 * Each feature registers the message names it handles next to its handler (`registerSocketHandlers`), so adding a
 * new message can't be forgotten in a central list (the delegated Area Spell damage roll was dropped that way in
 * 14.92.0 – 14.118.0). A message's name is its `action`, or its `type` for the older payloads.
 *
 * Sending goes through `emitSocket` (everyone, or named users only, through the server's `recipients` option) and
 * `emitToActiveGM` (the active GM only; tells the user when no GM is connected instead of dropping the request).
 * Payloads keep their own fields: handlers may still check a `userId` in them.
 *
 * The server passes the real sender's id as the listener's second argument; handlers authorize with it, never with
 * ids in the payload.
 *
 * Each module keeps its own copy (keep them in sync with niks-foundry-tweaks): a router listens on its own module's
 * channel.
 *
 * @introduced v14.120.0
 * @updated v14.147.0 (started first in "ready", before the migrations)
 * @updated v14.155.1 (emitSocket and emitToActiveGM)
 */
import { MODULE_ID, debug } from "../context.js";

/** @type {Map<string, {handler: (data: object, senderId: string) => unknown, owner: string}>} */
const _handlers = new Map();

let _listening = false;

/**
 * Register the handler for one or more socket message names. Safe to call at a feature file's top level.
 * @param {string} owner  Name of the feature, for log messages.
 * @param {string[]} names  Message names (`action` or `type` of the payload).
 * @param {(data: object, senderId: string) => unknown} handler  May return a promise.
 */
export function registerSocketHandlers(owner, names, handler) {
    for (const name of names) {
        const existing = _handlers.get(name);
        if (existing) console.warn(`${MODULE_ID} | Socket message "${name}" of ${owner} replaces the handler of ${existing.owner}`);
        _handlers.set(name, { handler, owner });
    }
}

/**
 * Start listening on the module's socket channel. Called once from main.js, at the start of the "ready" hook.
 */
export function initSocketRouter() {
    if (_listening) return;
    _listening = true;
    game.socket.on(`module.${MODULE_ID}`, _dispatch);
    debug(`Socket router | Listening for ${_handlers.size} message types`);
}

/**
 * Send a message on the module's channel. The sender's own client never receives it.
 * @param {object} data  The payload; its `action` names the handler.
 * @param {object} [options]
 * @param {User|string|Array<User|string>} [options.to]  Only these users (or user ids). Omitted: every connected client.
 * @returns {boolean}  False when `to` named nobody.
 */
export function emitSocket(data, { to } = {}) {
    const recipients = (to === undefined) ? null : [to].flat().map(u => u?.id ?? u).filter(id => typeof id === "string");
    if (recipients && !recipients.length) return false;
    game.socket.emit(`module.${MODULE_ID}`, data, recipients ? { recipients } : {});
    return true;
}

/**
 * Send a message to the active GM only.
 * @param {object} data  The payload; its `action` names the handler.
 * @param {object} [options]
 * @param {string|(() => void)} [options.notify]  When no GM is connected: a localization key to show as a warning, or
 *   a function that tells the user itself. Omitted: nothing is shown.
 * @returns {boolean}  False when no GM is connected (nothing was sent).
 */
export function emitToActiveGM(data, { notify } = {}) {
    const gm = game.users.activeGM;
    if (!gm) {
        if (typeof notify === "function") notify();
        else if (notify) ui.notifications?.warn(notify, { localize: true });
        return false;
    }
    return emitSocket(data, { to: gm });
}

/**
 * Hand an incoming message to its feature's handler.
 * @param {object} data
 * @param {string} senderId
 */
function _dispatch(data, senderId) {
    const name = data?.action ?? data?.type;
    const entry = (typeof name === "string") ? _handlers.get(name) : null;
    if (!entry) {
        debug(`Socket router | No handler for message "${name}"`, data);
        return;
    }
    const onError = err => console.error(`${MODULE_ID} | ${entry.owner}: socket message "${name}" failed`, err);
    try {
        const result = entry.handler(data, senderId);
        if (typeof result?.catch === "function") result.catch(onError);
    } catch (err) {
        onError(err);
    }
}
