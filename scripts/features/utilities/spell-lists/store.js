/**
 * Spell List Manager: reading and writing the list pages (GM only).
 *
 * The lists are D&D 5e's own journal pages of type "spells". The setting `spellListPages` holds the UUIDs of the managed
 * ones; `spellListJournal` the journal new pages are created in (empty: a world journal, created on first use). They
 * never live in a compendium of this module: a module update replaces its folder.
 */
import { MODULE_ID, getSetting } from "../../../context.js";
import { PAGES_SETTING, getManagedPageUuids, getRegisteredPages, keyOf, settled } from "./registry.js";

export const JOURNAL_SETTING = "spellListJournal";
export const I18N = "ND5T.SpellLists";

/** Localize a text of this feature. */
export const t = (key, data) => data ? game.i18n.format(`${I18N}.${key}`, data) : game.i18n.localize(`${I18N}.${key}`);

/** Writes run one after another, so two quick changes to a page can't overwrite each other. */
let _writes = Promise.resolve();
function _enqueue(fn) {
    const run = _writes.then(fn);
    _writes = run.catch(() => {});
    return run;
}

/**
 * Whether this user can change a journal document (a page or an entry): not in a locked compendium.
 * @param {JournalEntry|JournalEntryPage} doc
 * @returns {boolean}
 */
export function canEdit(doc) {
    if (!doc) return false;
    if (!doc.pack) return doc.isOwner;
    return canEditPack(game.packs.get(doc.pack));
}

/** @param {CompendiumCollection} pack */
export function canEditPack(pack) {
    return !!pack && !pack.locked && (pack.getUserLevel(game.user) >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER);
}

/**
 * The managed pages. `page` is null when it no longer exists or isn't a spell list.
 * @returns {Promise<{uuid: string, page: JournalEntryPage|null, key: string|null, editable: boolean}[]>}
 */
export async function getManagedPages() {
    return Promise.all(getManagedPageUuids().map(async uuid => {
        const found = await fromUuid(uuid).catch(() => null);
        const page = found?.type === "spells" ? found : null;
        return { uuid, page, key: keyOf(page), editable: canEdit(page) };
    }));
}

/** @param {string[]} uuids */
async function _saveManaged(uuids) {
    await game.settings.set(MODULE_ID, PAGES_SETTING, [...new Set(uuids)]);
}

/** @param {string[]} uuids */
export function managePages(uuids) {
    return _enqueue(async () => {
        await _saveManaged([...getManagedPageUuids(), ...uuids]);
        await settled();
    });
}

/** @param {string} uuid */
export function unmanagePage(uuid) {
    return _enqueue(async () => {
        await _saveManaged(getManagedPageUuids().filter(u => u !== uuid));
        await settled();
    });
}

/**
 * Whether the package a page is stored in registers that page itself, as rulebook modules do.
 * @param {JournalEntryPage} page
 * @returns {boolean}
 */
export function isRegisteredByOwnPackage(page) {
    const pack = game.packs.get(page.pack);
    if (!pack) return false;
    return (pack.metadata.packageType === "system")
        || !!getRegisteredPages().get(page.uuid)?.has(pack.metadata.packageName);
}

/**
 * Existing pages that could be managed: editable list pages in world journals, and registered ones in unlocked
 * compendiums unless their own module registers them.
 * @returns {Promise<JournalEntryPage[]>}
 */
export async function getCandidatePages() {
    const managed = new Set(getManagedPageUuids());
    const pages = new Map();
    const consider = page => {
        if ((page?.type !== "spells") || managed.has(page.uuid) || !canEdit(page)) return;
        if (!isRegisteredByOwnPackage(page)) pages.set(page.uuid, page);
    };
    for (const entry of game.journal) entry.pages.forEach(consider);
    const registered = await Promise.all([...getRegisteredPages().keys()].map(uuid => fromUuid(uuid).catch(() => null)));
    registered.forEach(consider);
    return [...pages.values()];
}

/**
 * The journal new pages go into. Creates the world journal when none is set or the set one is gone.
 * @returns {Promise<JournalEntry>}
 */
async function _getStorageJournal() {
    const uuid = getSetting(JOURNAL_SETTING);
    const stored = uuid ? await fromUuid(uuid).catch(() => null) : null;
    if (canEdit(stored)) return stored;
    if (stored) throw new Error(t("Error.JournalLocked", { name: stored.name }));
    const entry = await JournalEntry.implementation.create({ name: t("JournalName") });
    await game.settings.set(MODULE_ID, JOURNAL_SETTING, entry.uuid);
    return entry;
}

/** Create a list page and manage it. Runs inside the write queue. */
async function _createPage(key, name, spells = []) {
    const [type, identifier] = key.split(":");
    const entry = await _getStorageJournal();
    const [page] = await entry.createEmbeddedDocuments("JournalEntryPage", [{
        name, type: "spells", system: { type, identifier, grouping: "level", spells }
    }]);
    await _saveManaged([...getManagedPageUuids(), page.uuid]);
    return page;
}

/**
 * Create a new, empty list.
 * @param {{type: string, identifier: string, name: string}} data
 * @returns {Promise<string>}  The list's key
 */
export function createList({ type, identifier, name }) {
    const key = `${type}:${identifier}`;
    return _enqueue(async () => {
        await _createPage(key, name);
        await settled();
        return key;
    });
}

/**
 * Put spells on lists or take them off, with one update per page.
 * @param {{key: string, uuid: string, on: boolean}[]} changes
 * @returns {Promise<void>}
 */
export function applyChanges(changes) {
    return _enqueue(async () => {
        const pages = await getManagedPages();
        const byKey = Object.groupBy(changes, c => c.key);
        for (const [key, entries] of Object.entries(byKey)) {
            const add = new Set(entries.filter(e => e.on).map(e => e.uuid));
            const remove = new Set(entries.filter(e => !e.on).map(e => e.uuid));
            const own = pages.filter(p => (p.key === key) && p.editable).map(p => p.page);

            for (const page of own) {
                const spells = new Set(page.system.spells);
                const before = spells.size;
                for (const uuid of remove) spells.delete(uuid);
                const lost = before - spells.size;
                if (page === own[0]) for (const uuid of add) spells.add(uuid);
                const update = {};
                if (lost || (spells.size !== before)) update["system.spells"] = [...spells];
                const unlinked = page.system.toObject().unlinkedSpells;
                const kept = unlinked.filter(u => !remove.has(u.source?.uuid));
                if (kept.length !== unlinked.length) update["system.unlinkedSpells"] = kept;
                if (!foundry.utils.isEmpty(update)) await page.update(update);
            }
            if (add.size && !own.length) {
                await _createPage(key, dnd5e.registry.spellLists.forType(key)?.name ?? key.split(":")[1], [...add]);
            }
        }
        await settled();
    });
}

/**
 * Point list entries at another spell, or drop them, on every managed page.
 * @param {Map<string, string|null>} replacements  Old UUID -> new UUID, or null to remove the entry
 * @param {string} [pageUuid]  Only on this page
 * @returns {Promise<void>}
 */
export function replaceEntries(replacements, pageUuid) {
    return _enqueue(async () => {
        for (const { uuid, page, editable } of await getManagedPages()) {
            if (!editable || (pageUuid && (uuid !== pageUuid))) continue;
            const spells = [...page.system.spells];
            if (!spells.some(s => replacements.has(s))) continue;
            const next = spells.map(s => replacements.has(s) ? replacements.get(s) : s).filter(s => s);
            await page.update({ "system.spells": [...new Set(next)] });
        }
        await settled();
    });
}
