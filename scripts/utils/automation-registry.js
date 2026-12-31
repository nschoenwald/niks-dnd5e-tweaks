/**
 * Utility: Automation Registry
 * Description: Features say here how they recognize an item or effect, so the Automation section of the sheets
 * (`features/utilities/automation-section`) can show what is automated and why.
 *
 * A feature registers at the end of its file, with the same matcher or function it uses itself:
 *   registerRecognition("enablePackTactics", itemRecognizer(PACK_TACTICS, { types: ["feat"] }));
 * Recognizers run on every render of a sheet: no writes, no async, no settings read at registration.
 * No imports from features here: files register while they load.
 *
 * @introduced v14.179.0
 */
import { cleanName, matchesName } from "./item-match.js";

/**
 * @typedef {object} Recognition
 * @property {"identifier"|"name"|"text"|"list"|"source"|"change"} by  What told: the identifier, the English name, the
 *   English description, a list in the settings, the item an effect comes from, or one of the effect's changes.
 * @property {string} [id]            The identifier that matched.
 * @property {string} [as]            Name of the official item or rule it is taken for.
 * @property {object} [values]        For automations of the catalog: their settings.
 * @property {boolean} [customizable] Whether `values` says everything, so a flag with them does the same.
 */

/** @type {{setting: string, key: string|null, recognize: (doc: Item5e|ActiveEffect5e) => Recognition|null}[]} */
const _entries = [];

/**
 * @param {string} setting  The feature's world setting.
 * @param {(doc: Item5e|ActiveEffect5e) => Recognition|null} recognize
 * @param {object} [options]
 * @param {string} [options.key]  Entry of the automation catalog it stands for.
 */
export function registerRecognition(setting, recognize, { key = null } = {}) {
    _entries.push({ setting, key, recognize });
}

/**
 * How an item matches a matcher (see item-match.js), or null.
 * @param {Item5e} item
 * @param {{identifiers?: string[], names?: RegExp|RegExp[]|null}} matcher
 * @param {object} [options]
 * @param {string[]|null} [options.types]     Item types to consider.
 * @param {boolean} [options.nameOnlyWithout] The name only counts for items without an identifier of their own.
 * @returns {Recognition|null}
 */
export function recognizeItem(item, { identifiers = [], names = null }, { types = null, nameOnlyWithout = false } = {}) {
    if (!(item instanceof Item) || (types && !types.includes(item.type))) return null;
    const own = String(item.system?.identifier ?? "").toLowerCase();
    if (own && identifiers.includes(own)) return { by: "identifier", id: own };
    if (own && nameOnlyWithout) return null;
    // Without an identifier of its own, dnd5e's is made from the name
    if (!own && identifiers.includes(String(item.identifier ?? "").toLowerCase())) return { by: "name" };
    return matchesName(item.name, names) ? { by: "name" } : null;
}

/**
 * A recognizer for one or several matchers; the first that matches counts.
 * @param {object|object[]} matchers
 * @param {object} [options]  See `recognizeItem`.
 * @returns {(doc: Item5e|ActiveEffect5e) => Recognition|null}
 */
export function itemRecognizer(matchers, options) {
    return doc => {
        for (const matcher of [matchers].flat()) {
            const found = recognizeItem(doc, matcher, options);
            if (found) return found;
        }
        return null;
    };
}

/**
 * Readable name of an identifier ("magic-missile" → "Magic Missile").
 * @param {string} id
 * @returns {string}
 */
export function identifierTitle(id) {
    return cleanName(id).split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

/**
 * Everything the features recognize a document as, one result per feature and catalog entry.
 * @param {Item5e|ActiveEffect5e} doc
 * @returns {(Recognition & {setting: string, key: string|null})[]}
 */
export function recognizeAutomations(doc) {
    const found = new Map();
    for (const { setting, key, recognize } of _entries) {
        const id = `${setting}.${key ?? ""}`;
        if (found.has(id)) continue;
        try {
            const result = recognize(doc);
            if (result) found.set(id, { ...result, setting, key });
        } catch (err) {
            console.error(`Nik's DnD5e Tweaks | Automation: recognizing "${doc?.name}" for ${setting} failed`, err);
        }
    }
    return [...found.values()];
}
