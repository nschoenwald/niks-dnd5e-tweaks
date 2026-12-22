/**
 * Spell List Manager: the window. A table of a compendium's spells and the class lists, a check for entries that no
 * longer exist, and the managed list pages.
 */
import { MODULE_ID, getSetting } from "../../../context.js";
import { getManagedPageUuids, onListsChanged } from "./registry.js";
import {
    JOURNAL_SETTING, applyChanges, canEdit, getCandidatePages, getManagedPages, isRegisteredByOwnPackage, managePages,
    replaceEntries, t, unmanagePage
} from "./store.js";
import { getAllLists, getListsOf, getMembership, getSuggestions } from "./info.js";
import { confirmFirstUse, moveToCompendium, newListDialog, otherListsDialog } from "./dialogs.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const TEMPLATES = `modules/${MODULE_ID}/templates/spell-list-manager`;
const APP_ID = "nd5t-spell-list-manager";
const WORLD = "world";
const SEP = "|";

/** Compendium shown last, for the next time the window opens. */
let _lastPack = null;

/**
 * Open the manager, or bring it to the front.
 * @param {{pack?: string, tab?: string}} [options]
 */
export function openSpellListManager({ pack, tab } = {}) {
    const app = foundry.applications.instances.get(APP_ID) ?? new SpellListManager();
    if (pack) app.pack = pack;
    if (tab) app.tabGroups.primary = tab;
    return app.render({ force: true });
}

/** Compendiums with spells, with their number. */
function _spellPacks() {
    return game.packs.filter(p => p.documentName === "Item")
        .map(pack => ({ pack, count: pack.index.reduce((n, i) => n + (i.type === "spell"), 0) }))
        .filter(p => p.count)
        .sort((a, b) => a.pack.title.localeCompare(b.pack.title, game.i18n.lang));
}

const _worldSpells = () => game.items.filter(i => i.type === "spell");

class SpellListManager extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: APP_ID,
        classes: ["nd5t-spell-list-manager"],
        window: { title: "ND5T.SpellLists.Title", icon: "fa-solid fa-list-check", resizable: true },
        position: { width: 960, height: 720 },
        actions: {
            toggle: SpellListManager.#onToggle,
            others: SpellListManager.#onOthers,
            suggest: SpellListManager.#onSuggest,
            suggestAll: SpellListManager.#onSuggestAll,
            open: SpellListManager.#onOpen,
            newList: SpellListManager.#onNewList,
            move: SpellListManager.#onMove,
            moveAll: SpellListManager.#onMoveAll,
            discard: SpellListManager.#onDiscard,
            save: SpellListManager.#onSave,
            fixEntry: SpellListManager.#onFixEntry,
            removeEntry: SpellListManager.#onRemoveEntry,
            removeAllEntries: SpellListManager.#onRemoveAllEntries,
            manage: SpellListManager.#onManage,
            manageAll: SpellListManager.#onManageAll,
            unmanage: SpellListManager.#onUnmanage
        }
    };

    static PARTS = {
        tabs: { template: "templates/generic/tab-navigation.hbs" },
        spells: { template: `${TEMPLATES}/spells.hbs`, scrollable: [".nd5t-slm-scroll"] },
        check: { template: `${TEMPLATES}/check.hbs`, scrollable: [".nd5t-slm-scroll"] },
        pages: { template: `${TEMPLATES}/pages.hbs`, scrollable: [".nd5t-slm-scroll"] }
    };

    static TABS = {
        primary: {
            tabs: [
                { id: "spells", icon: "fa-solid fa-table-cells" },
                { id: "check", icon: "fa-solid fa-stethoscope" },
                { id: "pages", icon: "fa-solid fa-book-open" }
            ],
            initial: "spells",
            labelPrefix: "ND5T.SpellLists.Tab"
        }
    };

    /** Compendium id, or "world". @type {string|null} */
    pack = null;

    #search = "";
    #filter = "all";
    /** Unsaved changes: "list key|spell uuid" -> on. @type {Map<string, boolean>} */
    #pending = new Map();
    /** Rows of the table by spell UUID. @type {Map<string, object>} */
    #rows = new Map();
    #unsubscribe = null;
    #busy = false;

    /* -------------------------------------------- */
    /*  Context                                     */
    /* -------------------------------------------- */

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const membership = await getMembership();
        const pages = await getManagedPages();
        Object.assign(context, await this.#prepareSpells(membership));
        context.problems = this.#findProblems(pages);
        context.problemCount = context.problems.reduce((n, p) => n + p.entries.length, 0);
        await this.#preparePages(context, pages);
        return context;
    }

    /** @override */
    async _preparePartContext(partId, context, options) {
        const part = await super._preparePartContext(partId, context, options);
        if (partId in (context.tabs ?? {})) part.tab = context.tabs[partId];
        return part;
    }

    #defaultPack(packs) {
        // The compendium the managed lists use most, else the first one that can be changed
        const counts = new Map();
        for (const uuid of this.#managedSpells) {
            const id = foundry.utils.parseUuid(uuid)?.collection?.collection;
            if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        const ids = new Set(packs.map(p => p.pack.collection));
        const used = [...counts].filter(([id]) => ids.has(id)).sort((a, b) => b[1] - a[1])[0]?.[0];
        return used ?? packs.find(p => !p.pack.locked && (p.pack.metadata.packageType !== "system"))?.pack.collection
            ?? packs[0]?.pack.collection ?? WORLD;
    }

    #managedSpells = [];

    async #prepareSpells(membership) {
        this.#managedSpells = [...membership.managed.values()].flatMap(set => [...set]);
        const packs = _spellPacks();
        const worldCount = _worldSpells().length;
        const valid = id => (id === WORLD) || packs.some(p => p.pack.collection === id);
        if (!valid(this.pack)) this.pack = valid(_lastPack) ? _lastPack : this.#defaultPack(packs);
        _lastPack = this.pack;
        const isWorld = this.pack === WORLD;

        const lists = getAllLists();
        const classes = lists.filter(l => l.type === "class");
        const labels = new Map(lists.map(l => [l.key, l.label]));
        const spells = isWorld ? _worldSpells()
            : (await game.packs.get(this.pack).getIndex({ fields: ["system.level", "system.identifier"] }))
                .filter(i => i.type === "spell");

        this.#rows = new Map();
        for (const spell of spells) {
            const row = {
                uuid: spell.uuid,
                name: spell.name,
                img: spell.img,
                level: spell.system?.level ?? 0,
                levelLabel: CONFIG.DND5E.spellLevels[spell.system?.level ?? 0],
                isWorld
            };
            if (!isWorld) {
                row.lists = new Map(getListsOf(spell.uuid, membership).map(l => [l.key, l.removable]));
                row.suggestions = getSuggestions(spell, membership);
                row.labels = labels;
            }
            this.#rows.set(spell.uuid, row);
        }
        const rows = [...this.#rows.values()]
            .sort((a, b) => (a.level - b.level) || a.name.localeCompare(b.name, game.i18n.lang));
        if (!isWorld) for (const row of rows) this.#prepareRow(row, classes);

        return {
            isWorld,
            rows,
            classes,
            packs: [
                ...packs.map(({ pack, count }) => ({
                    value: pack.collection, label: `${pack.title} (${count})`, selected: pack.collection === this.pack
                })),
                ...(worldCount || isWorld ? [{ value: WORLD, label: `${t("WorldSpells")} (${worldCount})`, selected: isWorld }] : [])
            ],
            search: this.#search,
            filters: ["all", "unlisted", "differs"].map(value => ({
                value, label: t(`Filter.${value}`), selected: value === this.#filter
            })),
            changes: this.#pending.size,
            changesLabel: this.#changesLabel()
        };
    }

    /** Whether a spell is on a list, unsaved changes included. */
    #isOn(row, key) {
        return this.#pending.get(`${key}${SEP}${row.uuid}`) ?? row.lists.has(key);
    }

    #isLocked(row, key) {
        return row.lists.get(key) === false;
    }

    #cell(row, key) {
        const on = this.#isOn(row, key);
        const locked = this.#isLocked(row, key);
        const suggested = !on && row.suggestions.includes(key);
        const label = row.labels.get(key) ?? key;
        const state = locked ? "Locked" : on ? "On" : suggested ? "Suggested" : "Off";
        return {
            key, on, locked,
            css: [on && "on", locked && "locked", suggested && "suggested",
                this.#pending.has(`${key}${SEP}${row.uuid}`) && "changed"].filterJoin(" "),
            icon: locked ? "fa-solid fa-lock" : on ? "fa-solid fa-check" : suggested ? "fa-regular fa-circle" : "",
            tooltip: `${row.name}, ${label}: ${t(`Cell.${state}`)}`
        };
    }

    #prepareRow(row, classes) {
        row.cells = classes.map(c => this.#cell(row, c.key));
        const others = [...row.labels.keys()].filter(key => !key.startsWith("class:"));
        const on = others.filter(key => this.#isOn(row, key));
        row.otherLabel = on.map(key => row.labels.get(key)).join(", ") || "–";
        row.othersChanged = others.some(key => this.#pending.has(`${key}${SEP}${row.uuid}`));
        row.unlisted = !row.lists.size;
        const open = row.suggestions.filter(key => !this.#isOn(row, key));
        row.suggestion = open.length
            ? t("Suggestion", { lists: game.i18n.getListFormatter().format(open.map(k => row.labels.get(k) ?? k)) }) : "";
    }

    /** Entries of managed pages that don't resolve, with a spell of the same id elsewhere as the likely replacement. */
    #findProblems(pages) {
        const byId = new Map();
        for (const pack of game.packs) {
            if (pack.documentName !== "Item") continue;
            for (const entry of pack.index) if (entry.type === "spell") byId.getOrInsertComputed(entry._id, () => []).push(entry);
        }
        const problems = [];
        for (const { uuid, page, editable } of pages) {
            if (!page) continue;
            const entries = [];
            for (const spell of page.system.spells) {
                if (fromUuidSync(spell, { strict: false })) continue;
                const replacement = byId.get(spell.split(".").at(-1))?.[0];
                entries.push({
                    uuid: spell,
                    where: this.#describeUuid(spell),
                    replacement: replacement && {
                        uuid: replacement.uuid,
                        label: `${replacement.name} (${game.packs.get(foundry.utils.parseUuid(replacement.uuid).collection?.collection)?.title ?? ""})`
                    }
                });
            }
            if (entries.length) problems.push({ uuid, name: page.name, editable, entries });
        }
        return problems;
    }

    #describeUuid(uuid) {
        if (!uuid.startsWith("Compendium.")) return t("Check.World");
        const id = uuid.split(".").slice(1, 3).join(".");
        const pack = game.packs.get(id);
        return pack ? pack.title : t("Check.MissingPack", { pack: id });
    }

    async #preparePages(context, pages) {
        const where = page => page.pack ? game.packs.get(page.pack)?.title : t("Pages.World");
        const labels = new Map(getAllLists().map(l => [l.key, l]));
        context.pages = pages.map(({ uuid, page, key, editable }) => page ? {
            uuid, editable, name: page.name, journal: page.parent.name, where: where(page),
            list: labels.has(key) ? `${labels.get(key).label} (${labels.get(key).group})` : (key ?? t("Pages.NoIdentifier")),
            count: page.system.spells.size
        } : { uuid, missing: true });
        context.candidates = (await getCandidatePages()).map(page => ({
            uuid: page.uuid, name: page.name, journal: page.parent.name, where: where(page), count: page.system.spells.size
        }));

        // New pages: the world journal, or a journal that already holds a managed page
        const stored = getSetting(JOURNAL_SETTING);
        const journals = new Map();
        for (const { page, editable } of pages) {
            if (page && editable) journals.set(page.parent.uuid, `${page.parent.name} (${where(page)})`);
        }
        const current = stored ? await fromUuid(stored).catch(() => null) : null;
        if (current) journals.set(current.uuid, `${current.name} (${where(current)})`);
        context.journals = [
            { value: "", label: t("Pages.DefaultJournal"), selected: !current },
            ...[...journals].map(([value, label]) => ({ value, label, selected: value === current?.uuid }))
        ];
    }

    /* -------------------------------------------- */
    /*  Rendering                                   */
    /* -------------------------------------------- */

    /** @override */
    async _onFirstRender(context, options) {
        await super._onFirstRender(context, options);
        this.element.addEventListener("input", event => {
            if (event.target.name !== "search") return;
            this.#search = event.target.value;
            this.#applyFilter();
        });
        this.element.addEventListener("change", event => this.#onChange(event));
        this.element.addEventListener("dragover", event => event.preventDefault());
        this.element.addEventListener("drop", event => this.#onDrop(event));
        this.#unsubscribe = onListsChanged(() => {
            if (!this.#busy && this.rendered) this.render();
        });
    }

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.#applyFilter();
    }

    /** @override */
    async close(options = {}) {
        if (this.#pending.size) {
            const discard = await foundry.applications.api.DialogV2.confirm({
                window: { title: t("Title") },
                content: `<p>${foundry.utils.escapeHTML(t("DiscardQuestion", { count: this.#pending.size }))}</p>`
            });
            if (!discard) return this;
        }
        return super.close(options);
    }

    /** @override */
    _onClose(options) {
        super._onClose(options);
        this.#pending.clear();
        this.#unsubscribe?.();
        this.#unsubscribe = null;
    }

    #changesLabel() {
        return t(this.#pending.size === 1 ? "SaveOne" : "Save", { count: this.#pending.size });
    }

    /** Hide the rows the search and the filter leave out, without redrawing (keeps the focus in the search). */
    #applyFilter() {
        const query = foundry.applications.ux.SearchFilter.cleanQuery(this.#search).toLowerCase();
        let shown = 0;
        for (const el of this.element.querySelectorAll("tr[data-uuid]")) {
            const row = this.#rows.get(el.dataset.uuid);
            const visible = foundry.applications.ux.SearchFilter.cleanQuery(row?.name ?? "").toLowerCase().includes(query)
                && (row.isWorld || (this.#filter === "all") || ((this.#filter === "unlisted") ? row.unlisted : row.suggestions.length > 0));
            el.hidden = !visible;
            if (visible) shown++;
        }
        const empty = this.element.querySelector(".nd5t-slm-empty");
        if (empty) empty.hidden = shown > 0;
    }

    /** Redraw one row's cells and the save button after an unsaved change. */
    #updateRow(row) {
        const el = this.element.querySelector(`tr[data-uuid="${CSS.escape(row.uuid)}"]`);
        this.#prepareRow(row, getAllLists().filter(l => l.type === "class"));
        for (const cell of row.cells) {
            const button = el?.querySelector(`[data-action="toggle"][data-key="${CSS.escape(cell.key)}"]`);
            if (!button) continue;
            button.className = `nd5t-slm-cell ${cell.css}`;
            button.setAttribute("aria-pressed", cell.on);
            button.setAttribute("aria-label", cell.tooltip);
            button.dataset.tooltip = cell.tooltip;
            button.querySelector("i").className = cell.icon;
        }
        const others = el?.querySelector('[data-action="others"]');
        if (others) {
            others.querySelector("span").textContent = row.otherLabel;
            others.classList.toggle("changed", row.othersChanged);
        }
        const suggest = el?.querySelector('[data-action="suggest"]');
        if (suggest) suggest.hidden = !row.suggestion;
        for (const button of this.element.querySelectorAll('[data-action="save"], [data-action="discard"]')) {
            button.disabled = !this.#pending.size;
        }
        const label = this.element.querySelector('[data-action="save"] span');
        if (label) label.textContent = this.#changesLabel();
    }

    /** Note an unsaved change; setting the saved state again drops it. */
    #setPending(row, key, on) {
        if (this.#isLocked(row, key)) return;
        const id = `${key}${SEP}${row.uuid}`;
        if (row.lists.has(key) === on) this.#pending.delete(id);
        else this.#pending.set(id, on);
    }

    #rowOf(target) {
        return this.#rows.get(target.closest("[data-uuid]")?.dataset.uuid);
    }

    #visibleRows() {
        return Array.from(this.element.querySelectorAll("tr[data-uuid]:not([hidden])"), el => this.#rows.get(el.dataset.uuid));
    }

    /** Run something that writes, once at a time, then redraw. */
    async #run(fn) {
        if (this.#busy) return;
        this.#busy = true;
        this.element.inert = true;
        try {
            await fn();
        } catch (err) {
            console.error(`${MODULE_ID} | Spell List Manager: saving failed`, err);
            ui.notifications.error(t("Error.Save", { error: err.message }));
        } finally {
            this.#busy = false;
            if (this.element) this.element.inert = false;
        }
        if (this.rendered) await this.render();
    }

    /** @returns {Promise<boolean>} Whether changes may be saved now. */
    async #confirmFirstUse() {
        const answer = await confirmFirstUse();
        if (answer === "pages") this.changeTab("pages", "primary");
        return answer === "ok";
    }

    /* -------------------------------------------- */
    /*  Events                                      */
    /* -------------------------------------------- */

    #onChange(event) {
        const { name, value } = event.target;
        if (name === "pack") {
            this.pack = value;
            this.render();
        } else if (name === "filter") {
            this.#filter = value;
            this.#applyFilter();
        } else if (name === "journal") {
            this.#run(() => game.settings.set(MODULE_ID, JOURNAL_SETTING, value));
        }
    }

    static #onToggle(_event, target) {
        const row = this.#rowOf(target);
        if (!row) return;
        this.#setPending(row, target.dataset.key, !this.#isOn(row, target.dataset.key));
        this.#updateRow(row);
    }

    static async #onOthers(_event, target) {
        const row = this.#rowOf(target);
        if (!row) return;
        const keys = [...row.labels.keys()].filter(key => !key.startsWith("class:"));
        const state = new Map(keys.map(key => [key, { on: this.#isOn(row, key), locked: this.#isLocked(row, key) }]));
        const checked = await otherListsDialog(row.name, state);
        if (!(checked instanceof Set) || (this.#rows.get(row.uuid) !== row)) return;
        for (const key of keys) this.#setPending(row, key, checked.has(key));
        this.#updateRow(row);
    }

    #suggest(row) {
        if (!row?.suggestions?.length) return;
        for (const key of row.suggestions) this.#setPending(row, key, true);
        this.#updateRow(row);
    }

    static #onSuggest(_event, target) {
        this.#suggest(this.#rowOf(target));
    }

    static #onSuggestAll() {
        const rows = this.#visibleRows().filter(row => row.suggestions?.length);
        if (!rows.length) return void ui.notifications.info(t("SuggestAllNone"));
        for (const row of rows) this.#suggest(row);
    }

    static async #onOpen(_event, target) {
        const doc = await fromUuid(target.closest("[data-uuid]").dataset.uuid);
        const entry = (doc instanceof JournalEntryPage) ? doc.parent : doc;
        entry?.sheet.render({ force: true, ...(entry !== doc && { pageId: doc.id }) });
    }

    static #onNewList() {
        return this.#run(async () => {
            if (await this.#confirmFirstUse()) await newListDialog();
        });
    }

    async #move(uuids) {
        const items = uuids.map(uuid => fromUuidSync(uuid)).filter(i => i);
        return this.#run(async () => {
            const [first] = await moveToCompendium(items);
            if (first) this.pack = first.pack;
        });
    }

    static #onMove(_event, target) {
        return this.#move([this.#rowOf(target).uuid]);
    }

    static #onMoveAll() {
        return this.#move(this.#visibleRows().map(row => row.uuid));
    }

    static #onDiscard() {
        this.#pending.clear();
        this.render();
    }

    static #onSave() {
        return this.#run(async () => {
            if (!this.#pending.size || !await this.#confirmFirstUse()) return;
            const changes = Array.from(this.#pending, ([id, on]) => {
                const [key, uuid] = id.split(SEP);
                return { key, uuid, on };
            });
            await applyChanges(changes);
            this.#pending.clear();
        });
    }

    static #onFixEntry(_event, target) {
        const { entry, replacement } = target.dataset;
        return this.#run(() => replaceEntries(new Map([[entry, replacement]]), target.closest("[data-uuid]").dataset.uuid));
    }

    static #onRemoveEntry(_event, target) {
        return this.#run(() => replaceEntries(new Map([[target.dataset.entry, null]]), target.closest("[data-uuid]").dataset.uuid));
    }

    static async #onRemoveAllEntries() {
        const entries = this.#findProblems(await getManagedPages()).flatMap(p => p.entries).filter(e => !e.replacement);
        if (!entries.length) return;
        const confirmed = await foundry.applications.api.DialogV2.confirm({
            window: { title: t("Check.RemoveAll") },
            content: `<p>${foundry.utils.escapeHTML(t("Check.RemoveAllQuestion", { count: entries.length }))}</p>`
        });
        if (confirmed) await this.#run(() => replaceEntries(new Map(entries.map(e => [e.uuid, null]))));
    }

    static #onManage(_event, target) {
        return this.#run(() => managePages([target.closest("[data-uuid]").dataset.uuid]));
    }

    static #onManageAll() {
        return this.#run(async () => managePages((await getCandidatePages()).map(p => p.uuid)));
    }

    static #onUnmanage(_event, target) {
        return this.#run(() => unmanagePage(target.closest("[data-uuid]").dataset.uuid));
    }

    /** Drop a spell list page, or a journal with such pages, to manage it. */
    async #onDrop(event) {
        const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
        if (!["JournalEntry", "JournalEntryPage"].includes(data?.type) || !data.uuid) return;
        const doc = await fromUuid(data.uuid);
        const managed = new Set(getManagedPageUuids());
        const pages = (doc instanceof JournalEntryPage ? [doc] : [...(doc?.pages ?? [])])
            .filter(p => (p.type === "spells") && !managed.has(p.uuid));
        if (!pages.length) return void ui.notifications.info(t("Pages.NothingToAdd"));
        if (!canEdit(pages[0])) return void ui.notifications.warn(t("Pages.Locked"));
        if (pages.some(isRegisteredByOwnPackage)) {
            const confirmed = await foundry.applications.api.DialogV2.confirm({
                window: { title: t("Title") },
                content: `<p>${foundry.utils.escapeHTML(t("Pages.OwnPackage", { pack: game.packs.get(pages[0].pack).title }))}</p>`
            });
            if (!confirmed) return;
        }
        await this.#run(() => managePages(pages.map(p => p.uuid)));
    }
}
