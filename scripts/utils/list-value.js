/**
 * List settings (e.g. Hidden Statuses). The list editor itself lives in Nik's Foundry Tweaks' dashboard; features
 * only need to read the values.
 *
 * @introduced v14.70.0 (from settings-list-editor.js)
 * @updated v14.154.0 (list settings store arrays: `parseListValue` takes arrays, `ListSettingType` for the registration)
 */

/**
 * Entries of a list: trimmed, without empty entries and case-insensitive duplicates (first spelling wins), sorted
 * alphabetically (case-insensitive).
 *
 * Takes an array (list settings since 14.154.0) or a comma-separated string (actor flags such as
 * `conditionSaveAdvantage`, and list settings stored before 14.154.0).
 *
 * @param {string[]|string} value
 * @returns {string[]}
 */
export function parseListValue(value) {
    let raw;
    if (Array.isArray(value)) raw = value;
    else if (typeof value === "string") raw = value.split(",");
    else return [];
    const seen = new Set();
    const entries = [];
    for (const item of raw) {
        if (typeof item !== "string") continue;
        const entry = item.trim();
        const key = entry.toLocaleLowerCase();
        if (!entry || seen.has(key)) continue;
        seen.add(key);
        entries.push(entry);
    }
    return entries.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/**
 * Setting type of the list settings (schema type "Array"), passed to `game.settings.register`. Foundry calls it with
 * the stored value: arrays are kept, a comma-separated string stored before 14.154.0 is split, so every reader gets
 * an array. Same as `ListSettingType` in Nik's Foundry Tweaks' settings-list-editor.js.
 *
 * @param {*} value
 * @returns {string[]}
 */
export const ListSettingType = (value) => {
    if (Array.isArray(value)) return value.filter(entry => (typeof entry === "string") && entry.trim());
    if (typeof value === "string") return value.split(",").map(entry => entry.trim()).filter(Boolean);
    return [];
};
