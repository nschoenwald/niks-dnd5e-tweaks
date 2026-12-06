/**
 * Utility: Tray State
 * Description: Collapse a chat card's application tray (`<damage-application>`, `<effect-application>`) the way
 * dnd5e's own tray state tracking expects it.
 *
 * dnd5e keeps `message._trayStates` (client memory only), keyed by the tray's upper-case tag name. `_collapseTrays`
 * reads it on every render, and `ChatLog5e#updateMessage` records the trays' current `open` state into it right
 * before each re-render. Setting the `open` attribute is enough: the tray element toggles its `.collapsible` and
 * suspends its target list itself.
 *
 * A collapse here happens once per message, tray and client. After that, dnd5e's tracking keeps whatever the user
 * chooses.
 *
 * @introduced v14.151.0
 */

export const DAMAGE_TRAY = "DAMAGE-APPLICATION";
export const EFFECT_TRAY = "EFFECT-APPLICATION";

/**
 * The root element of a render hook's html argument.
 * @param {HTMLElement|jQuery|null|undefined} html
 * @returns {HTMLElement|null}
 */
export function rootElement(html) {
    if (html instanceof HTMLElement) return html;
    return (html?.[0] instanceof HTMLElement) ? html[0] : null;
}

/**
 * Collapse a tray of a rendered message, once per client.
 * @param {ChatMessage} message
 * @param {HTMLElement|jQuery} html      The rendered message (or any element containing the tray).
 * @param {string} tag                   DAMAGE_TRAY or EFFECT_TRAY.
 * @param {object} [options]
 * @param {boolean} [options.respectRecorded=true]  Leave the tray alone when dnd5e has already recorded a state for
 *   it, i.e. the card was rendered before and the user may have opened it. Pass false when this module's own write
 *   caused the re-render that recorded the state.
 * @returns {boolean}  Whether the tray was collapsed now.
 */
export function collapseTrayOnce(message, html, tag, { respectRecorded = true } = {}) {
    const root = rootElement(html);
    if (!message || !root) return false;
    message._nd5tCollapsedTrays ??= new Set();
    if (message._nd5tCollapsedTrays.has(tag)) return false;
    if (respectRecorded && message._trayStates?.has(tag)) return false;
    const trays = root.matches?.(tag) ? [root] : [...root.querySelectorAll(tag)];
    if (!trays.length) return false;
    message._nd5tCollapsedTrays.add(tag);
    message._trayStates ??= new Map();
    message._trayStates.set(tag, false);
    for (const tray of trays) tray.removeAttribute("open");
    return true;
}

/**
 * Forget a collapse made by collapseTrayOnce, so the next render decides again.
 * @param {ChatMessage} message
 * @param {string} tag
 */
export function resetTrayCollapse(message, tag) {
    if (!message?._nd5tCollapsedTrays?.delete(tag)) return;
    message._trayStates?.delete(tag);
}
