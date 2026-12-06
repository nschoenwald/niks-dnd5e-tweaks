/**
 * Utility: Recent Messages
 * Description: The newest chat messages, newest first, without copying the whole message collection.
 *
 * `game.messages` is a Map in creation order with no reverse iterator, so `game.messages.contents` builds an array of
 * every message just to read its end. This keeps the ids of the newest messages instead: filled from the collection
 * once, on first use, and kept up to date by `createChatMessage` (registered when this file loads, before any
 * feature's hooks, so a message is listed by the time features react to its creation). Deleted messages drop out
 * because they're looked up in `game.messages` again.
 *
 * @introduced v14.151.0
 */

/** How many ids are kept: the largest limit a caller asks for. */
const KEEP = 100;

/** @type {string[]|null} Ids of the newest messages, oldest first; built on first use. */
let _ids = null;

/**
 * The id list, built from the collection on first use.
 * @returns {string[]}
 */
function _recentIds() {
    if (_ids) return _ids;
    _ids = [];
    for (const id of game.messages?.keys() ?? []) {
        _ids.push(id);
        if (_ids.length > (KEEP * 2)) _ids.splice(0, _ids.length - KEEP);
    }
    if (_ids.length > KEEP) _ids.splice(0, _ids.length - KEEP);
    return _ids;
}

/**
 * The newest chat messages, newest first.
 * @param {number} [limit=KEEP]  At most this many (capped at 100).
 * @yields {ChatMessage}
 */
export function* newestMessages(limit = KEEP) {
    const ids = _recentIds();
    for (let i = ids.length - 1, checked = 0; (i >= 0) && (checked < limit); i--, checked++) {
        const message = game.messages.get(ids[i]);
        if (message) yield message;
    }
}

Hooks.on("createChatMessage", message => {
    if (!_ids) return;
    _ids.push(message.id);
    if (_ids.length > (KEEP * 2)) _ids.splice(0, _ids.length - KEEP);
});
