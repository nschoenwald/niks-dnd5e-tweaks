/**
 * Spell List Manager: what is known about a spell's lists, and what keeps it from working (GM only).
 */
import { getExternalLists } from "./registry.js";
import { canEditPack, getManagedPages, t } from "./store.js";

const registry = () => dnd5e.registry.spellLists;

/** A spell's identifier, from a document or a compendium index entry. */
export function identifierFor(spell) {
    return spell.system?.identifier || dnd5e.utils.formatIdentifier(spell.name);
}

/** The UUID dnd5e looks up a spell's lists with. */
export function listUuid(item) {
    return item._stats?.compendiumSource ?? item.uuid;
}

/**
 * Who puts which spell on which list. Read once per render and passed to the functions below.
 * @returns {Promise<{external: Map<string, Set<string>>, managed: Map<string, Set<string>>, versions: Map<string, Map<string, Set<string>>>}>}
 *   external, managed: list key -> spell UUIDs (managed: only pages that can be edited).
 *   versions: spell identifier -> list key -> UUIDs, from the lists of books and other modules
 */
export async function getMembership() {
    const external = await getExternalLists();
    const managed = new Map();
    for (const { key, page, editable } of await getManagedPages()) {
        if (!key || !editable) continue;
        const set = managed.getOrInsertComputed(key, () => new Set());
        for (const uuid of page.system.spells) set.add(uuid);
        for (const { source } of page.system.unlinkedSpells) if (source?.uuid) set.add(source.uuid);
    }
    const versions = new Map();
    for (const [key, uuids] of external) {
        for (const uuid of uuids) {
            const spell = fromUuidSync(uuid, { strict: false });
            if (!spell) continue;
            versions.getOrInsertComputed(identifierFor(spell), () => new Map())
                .getOrInsertComputed(key, () => new Set()).add(uuid);
        }
    }
    return { external, managed, versions };
}

/** Every known list. @returns {{key: string, label: string, type: string, group: string}[]} */
export function getAllLists() {
    return registry().options.map(o => ({ key: o.value, label: o.label, type: o.type, group: game.i18n.localize(o.group) }));
}

/**
 * The lists a spell is on.
 * @param {string} uuid
 * @param {object} membership  From getMembership
 * @returns {{key: string, label: string, type: string, removable: boolean}[]}
 */
export function getListsOf(uuid, { external, managed }) {
    const order = Object.keys(CONFIG.DND5E.spellListTypes);
    return Array.from(registry().forSpell(uuid), list => {
        const { type, identifier } = list.metadata;
        const key = `${type}:${identifier}`;
        return { key, label: list.name, type, removable: !!managed.get(key)?.has(uuid) && !external.get(key)?.has(uuid) };
    }).sort((a, b) => (order.indexOf(a.type) - order.indexOf(b.type)) || a.label.localeCompare(b.label, game.i18n.lang));
}

/**
 * Lists other versions of this spell (same identifier) are on and this one isn't.
 * @param {object} spell  Document or index entry
 * @param {object} membership
 * @returns {string[]}  List keys
 */
export function getSuggestions(spell, { versions }) {
    const own = new Set(Array.from(registry().forSpell(spell.uuid), l => `${l.metadata.type}:${l.metadata.identifier}`));
    const lists = versions.get(identifierFor(spell));
    if (!lists) return [];
    return [...lists].filter(([key, uuids]) => !own.has(key) && [...uuids].some(u => u !== spell.uuid)).map(([key]) => key);
}

/** The name of a differently named compendium spell with the same identifier, if no spell of the same name has it. */
function _findIdentifierClash(item) {
    const identifier = identifierFor(item);
    const name = item.name.toLowerCase();
    let clash = null;
    for (const pack of game.packs) {
        if (pack.documentName !== "Item") continue;
        for (const entry of pack.index) {
            if ((entry.type !== "spell") || (entry.uuid === item.uuid) || (identifierFor(entry) !== identifier)) continue;
            if (entry.name.toLowerCase() === name) return null;
            clash ??= entry.name;
        }
    }
    return clash;
}

/** Whether DnD Content Manager hides this compendium spell from players. */
function _isUnapproved(uuid) {
    for (const id of ["niks-dnd5e-content-manager", "dnd5e-content-manager"]) {
        if (!game.modules.get(id)?.active) continue;
        if (!["filterSpells", "spells"].every(key => game.settings.settings.has(`${id}.${key}`))) continue;
        if (game.settings.get(id, "filterSpells") && ![...game.settings.get(id, "spells")].includes(uuid)) return true;
    }
    return false;
}

/**
 * What keeps a spell's lists from working, with the action that fixes it where there is one.
 * @param {Item5e} item  A world or compendium spell
 * @returns {{text: string, action?: string, button?: string}[]}
 */
export function getWarnings(item) {
    if (!item.pack) return [{ text: t("Warning.World"), action: "move", button: t("Move.Button") }];
    const warnings = [];
    const pack = game.packs.get(item.pack);
    const editable = canEditPack(pack);

    const source = item._stats?.compendiumSource;
    if (source && (source !== item.uuid)) {
        const name = fromUuidSync(source, { strict: false })?.name ?? source;
        warnings.push({ text: t("Warning.Source", { name }), ...(editable && { action: "unlink", button: t("Warning.SourceFix") }) });
    }
    const clash = _findIdentifierClash(item);
    if (clash) {
        const own = dnd5e.utils.formatIdentifier(item.name);
        const fixable = editable && (own !== identifierFor(item));
        warnings.push({
            text: t("Warning.Identifier", { identifier: identifierFor(item), name: clash }),
            ...(fixable && { action: "identifier", button: t("Warning.IdentifierFix", { identifier: own }) })
        });
    }
    if (dnd5e.applications.CompendiumBrowserSettingsConfig?.isSourceEnabled(pack) === false) {
        warnings.push({ text: t("Warning.Browser", { pack: pack.title }) });
    }
    if (_isUnapproved(item.uuid)) warnings.push({ text: t("Warning.ContentManager") });
    return warnings;
}
