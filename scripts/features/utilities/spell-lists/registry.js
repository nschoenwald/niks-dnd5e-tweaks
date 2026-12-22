/**
 * Spell List Manager: keeps D&D 5e's spell list registry in step with the managed list pages, on every client.
 *
 * dnd5e's `SpellListRegistry` only has `register(uuid)`: it reads a page, adds what is new and never removes anything
 * (6.1.2). So a page is registered again after each change, which adds, and spells taken off a page are hidden from the
 * list by the wrappers in `_installWrappers` until the next reload, when the page is read afresh.
 *
 * `updateJournalEntryPage` fires on every connected client, also for pages in compendiums (Foundry loads the parent
 * entry first), so no socket messages are needed and edits made by hand in the journal apply as well.
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";

export const PAGES_SETTING = "spellListPages";

/** What each managed page contributed last. @type {Map<string, {key: string, uuids: Set<string>}>} */
const _contributed = new Map();

/** Spells hidden from a list this session, by list key ("class:wizard"). @type {Map<string, Set<string>>} */
const _hidden = new Map();

/** Called after the lists changed. @type {Set<() => void>} */
const _listeners = new Set();

let _queue = Promise.resolve();
let _wrapped = false;

/** Membership from pages this module doesn't manage. @type {Promise<Map<string, Set<string>>>|null} */
let _external = null;

const registry = () => dnd5e.registry.spellLists;

/** @returns {string[]} UUIDs of the managed pages. */
export function getManagedPageUuids() {
    return [...(getSetting(PAGES_SETTING) ?? [])];
}

/**
 * The registry key of a list page, e.g. "class:wizard". Null for a page without an identifier.
 * @param {JournalEntryPage} page
 * @returns {string|null}
 */
export function keyOf(page) {
    if (page?.type !== "spells" || !page.system.identifier) return null;
    return `${page.system.type}:${page.system.identifier}`;
}

/** The spells a page lists: linked ones and unlinked entries whose source exists (as dnd5e's `contribute`). */
function _spellsOf(page) {
    const uuids = new Set(page.system.spells);
    for (const { source } of page.system.unlinkedSpells) {
        if (source?.uuid && fromUuidSync(source.uuid, { strict: false })) uuids.add(source.uuid);
    }
    return uuids;
}

/** @param {() => void} fn @returns {() => void} Unsubscribe. */
export function onListsChanged(fn) {
    _listeners.add(fn);
    return () => _listeners.delete(fn);
}

/** Resolves once every queued refresh is done. */
export function settled() {
    return _queue;
}

/* -------------------------------------------- */
/*  Pages managed elsewhere                     */
/* -------------------------------------------- */

/**
 * UUIDs of every page registered by the system, a module, the world or DnD Content Manager, with who registers it.
 * @returns {Map<string, Set<string>>}  Page UUID -> package ids
 */
export function getRegisteredPages() {
    const pages = new Map();
    const add = (uuids, id) => {
        if (!Array.isArray(uuids) && !(uuids instanceof Set)) return;
        for (const uuid of uuids) pages.getOrInsertComputed(uuid, () => new Set()).add(id);
    };
    add(CONFIG.DND5E.SPELL_LISTS, game.system.id);
    for (const pkg of [game.system, ...game.modules.filter(m => m.active), game.world]) {
        add(pkg.flags?.dnd5e?.spellLists, pkg.id);
    }
    for (const id of ["niks-dnd5e-content-manager", "dnd5e-content-manager"]) {
        if (!game.modules.get(id)?.active || !game.settings.settings.has(`${id}.spellLists`)) continue;
        add(game.settings.get(id, "spellLists"), id);
    }
    return pages;
}

/**
 * Which spells the pages this module doesn't manage put on which list.
 * @returns {Promise<Map<string, Set<string>>>}  List key -> spell UUIDs
 */
export function getExternalLists() {
    return _external ??= (async () => {
        const managed = new Set(getManagedPageUuids());
        const uuids = [...getRegisteredPages().keys()].filter(uuid => !managed.has(uuid));
        const pages = await Promise.all(uuids.map(uuid => fromUuid(uuid).catch(() => null)));
        const lists = new Map();
        for (const page of pages) {
            const key = keyOf(page);
            if (!key) continue;
            const set = lists.getOrInsertComputed(key, () => new Set());
            for (const uuid of _spellsOf(page)) set.add(uuid);
        }
        return lists;
    })();
}

/* -------------------------------------------- */
/*  Hiding removed spells                       */
/* -------------------------------------------- */

/**
 * Wrap the members of dnd5e's SpellList that read its private spell map. The class isn't exported, so neither
 * libWrapper nor `patchMethod` can reach it by path: it is taken from a registered list.
 * `identifiers` (the Compendium Browser's filter) is built from `indexes`.
 * @param {object} list  Any registered spell list.
 */
function _installWrappers(list) {
    if (_wrapped) return;
    const proto = list.constructor.prototype;
    const hiddenIn = l => {
        const set = _hidden.get(`${l.metadata.type}:${l.metadata.identifier}`);
        return set?.size ? set : null;
    };
    const wrapGetter = (name, filter) => {
        const { get } = Object.getOwnPropertyDescriptor(proto, name);
        Object.defineProperty(proto, name, {
            configurable: true,
            get() {
                const value = get.call(this);
                const hidden = hiddenIn(this);
                return hidden ? filter(value, hidden) : value;
            }
        });
    };
    wrapGetter("indexes", (indexes, hidden) => indexes.filter(i => !hidden.has(i.uuid)));
    wrapGetter("uuids", (uuids, hidden) => uuids.difference(hidden));

    const { has, getSpells } = proto;
    proto.has = function (spell) {
        const hidden = hiddenIn(this);
        const uuid = (spell instanceof Item) ? (spell._stats?.compendiumSource ?? spell.uuid) : spell;
        return hidden?.has(uuid) ? false : has.call(this, spell);
    };
    proto.getSpells = async function () {
        const spells = await getSpells.call(this);
        const hidden = hiddenIn(this);
        return hidden ? spells.filter(s => !hidden.has(s?.uuid)) : spells;
    };
    _wrapped = true;
}

function _hide(key, uuid) {
    const list = registry().forType(key);
    if (!list) return;
    _installWrappers(list);
    _hidden.getOrInsertComputed(key, () => new Set()).add(uuid);
    // The set returned is the registry's own
    registry().forSpell(uuid).delete(list);
}

/* -------------------------------------------- */
/*  Refreshing                                  */
/* -------------------------------------------- */

/**
 * Bring the registry in line with one page.
 * @param {string} pageUuid
 * @returns {Promise<Set<string>>}  Spells whose lists changed
 */
async function _refreshPage(pageUuid) {
    const changed = new Set();
    const managed = getSetting("enableSpellListManager") && getManagedPageUuids().includes(pageUuid);
    const page = managed ? await fromUuid(pageUuid).catch(() => null) : null;
    const key = keyOf(page);
    const before = _contributed.get(pageUuid);
    const after = key ? { key, uuids: _spellsOf(page) } : null;
    if (after) _contributed.set(pageUuid, after);
    else _contributed.delete(pageUuid);

    const removed = before
        ? (after?.key === before.key ? before.uuids.difference(after.uuids) : before.uuids)
        : new Set();
    if (removed.size) {
        const external = (await getExternalLists()).get(before.key);
        for (const uuid of removed) {
            const elsewhere = external?.has(uuid)
                || _contributed.values().some(c => (c.key === before.key) && c.uuids.has(uuid));
            if (elsewhere) continue;
            _hide(before.key, uuid);
            changed.add(uuid);
        }
    }
    if (!after) return changed;

    const hidden = _hidden.get(key);
    for (const uuid of after.uuids) {
        if (before?.key !== key || !before.uuids.has(uuid)) changed.add(uuid);
        hidden?.delete(uuid);
    }
    if (!before || changed.size) {
        await registry().register(pageUuid);
        // A spell that was hidden is not "new" to the list, so dnd5e doesn't link it back
        const list = registry().forType(key);
        for (const uuid of after.uuids) registry().forSpell(uuid).add(list);
    }
    return changed;
}

/** Drop the lists cached on spells and redraw open spell sheets. */
function _resetSpells(uuids) {
    const affected = item => (item.type === "spell")
        && (uuids.has(item._stats?.compendiumSource) || uuids.has(item.uuid));
    const actors = new Set(game.actors);
    for (const token of canvas?.tokens?.placeables ?? []) if (token.actor) actors.add(token.actor);
    for (const actor of actors) if (actor.items.some(affected)) actor.reset();
    for (const item of game.items) if (affected(item)) item.reset();
    for (const uuid of uuids) {
        const doc = uuid.startsWith("Compendium.") ? fromUuidSync(uuid, { strict: false }) : null;
        if (doc instanceof Item) doc.reset();
    }
    for (const app of foundry.applications.instances.values()) {
        if ((app.document instanceof Item) && affected(app.document)) app.render();
    }
}

/**
 * Queue a refresh of these pages. Never rejects.
 * @param {Iterable<string>} pageUuids
 * @returns {Promise<void>}
 */
export function refreshPages(pageUuids) {
    const uuids = [...pageUuids];
    return _queue = _queue.then(async () => {
        const changed = new Set();
        for (const uuid of uuids) {
            try {
                for (const spell of await _refreshPage(uuid)) changed.add(spell);
            } catch (err) {
                console.error(`${MODULE_ID} | Spell List Manager: reading the list page ${uuid} failed`, err);
            }
        }
        debug(`Spell List Manager | ${uuids.length} page(s) read, ${changed.size} spell(s) changed`);
        if (changed.size) _resetSpells(changed);
        for (const fn of _listeners) fn();
    }).catch(err => console.error(`${MODULE_ID} | Spell List Manager: refresh failed`, err));
}

/** The list of managed pages changed: read new pages, drop the ones no longer managed. */
export function onManagedPagesChanged() {
    _external = null;
    return refreshPages(new Set([..._contributed.keys(), ...getManagedPageUuids()]));
}

function _onPageChanged(page) {
    if (page.type !== "spells") return;
    if (getManagedPageUuids().includes(page.uuid)) refreshPages([page.uuid]);
    else _external = null;
}

/** Listen for page changes and read the managed pages. Call in "ready". */
export function startRegistry() {
    Hooks.on("updateJournalEntryPage", _onPageChanged);
    Hooks.on("deleteJournalEntryPage", _onPageChanged);
    Hooks.on("deleteJournalEntry", entry => entry.pages.forEach(_onPageChanged));
    return onManagedPagesChanged();
}
