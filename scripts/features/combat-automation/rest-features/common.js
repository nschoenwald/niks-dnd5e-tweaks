/**
 * Rest Features: shared helpers (rules version of an item, the resting party, notes added to the rest chat card).
 *
 * @introduced v14.171.0
 */
import { MODULE_ID } from "../../../context.js";
import { isRestRecoveryActive } from "../../../utils/module-compat.js";

/** Notes for the next rest chat card, by actor uuid. */
const _notes = new Map();

/**
 * Whether a rest feature runs: its world setting is on and Rest Recovery for 5E, which does the same, isn't active.
 * @param {string} key
 * @param {(key: string) => boolean} isOn
 * @returns {boolean}
 */
export function restFeatureOn(key, isOn) {
    return !isRestRecoveryActive() && isOn(key);
}

/**
 * The rules an item was written for: its `system.source.rules`, or the world's rules when it has none.
 * @param {Item5e} item
 * @returns {"2014"|"2024"}
 */
export function itemRules(item) {
    const rules = String(item?.system?.source?.rules ?? "");
    if ((rules === "2014") || (rules === "2024")) return rules;
    return (game.settings.get("dnd5e", "rulesVersion") === "legacy") ? "2014" : "2024";
}

/**
 * The creatures resting together with an actor: the primary party's members when the actor belongs to it, otherwise
 * the player-owned characters. Empty when the actor belongs to neither (e.g. a monster resting).
 * @param {Actor5e} actor
 * @returns {Actor5e[]}
 */
export function restingCompanions(actor) {
    const party = game.actors.party;
    const members = party?.system?.members?.map(m => m.actor).filter(Boolean) ?? [];
    if (members.includes(actor)) return members;
    if (!actor.hasPlayerOwner) return [];
    const characters = game.actors.filter(a => (a.type === "character") && a.hasPlayerOwner);
    return characters.includes(actor) ? characters : [actor, ...characters];
}

/**
 * Whether a creature is conscious (above 0 Hit Points).
 * @param {Actor5e} actor
 * @returns {boolean}
 */
export function isConscious(actor) {
    return (actor?.system?.attributes?.hp?.value ?? 0) > 0;
}

/**
 * Adds a line to the actor's next rest chat card.
 * @param {Actor5e} actor
 * @param {string} text  Plain text; it contains names of items and creatures.
 */
export function addRestNote(actor, text) {
    if (!actor?.uuid || !text) return;
    const list = _notes.get(actor.uuid) ?? [];
    list.push(foundry.utils.escapeHTML(text));
    _notes.set(actor.uuid, list);
}

/**
 * Hooks that put the notes into the rest chat card and drop them once the rest is over.
 */
export function initRestNotes() {
    Hooks.on("preCreateChatMessage", (message) => {
        if ((message.type !== "rest") || !_notes.size) return;
        const actor = ChatMessage.implementation.getSpeakerActor(message.speaker);
        const list = actor && _notes.get(actor.uuid);
        if (!list?.length) return;
        _notes.delete(actor.uuid);
        const lines = list.map(html => `<p class="nd5t-rest-note">${html}</p>`).join("");
        message.updateSource({ content: `${message.content ?? ""}${lines}`, [`flags.${MODULE_ID}.restNotes`]: true });
    });
    Hooks.on("dnd5e.restCompleted", (actor) => {
        if (actor?.uuid) _notes.delete(actor.uuid);
    });
}
