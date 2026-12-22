/**
 * Spell List Manager: its small dialogs (new list, first use, move to a compendium, other lists).
 */
import { MODULE_ID } from "../../../context.js";
import { getManagedPageUuids } from "./registry.js";
import { canEditPack, createList, getCandidatePages, replaceEntries, t } from "./store.js";
import { getAllLists } from "./info.js";

const esc = value => foundry.utils.escapeHTML(String(value));
const dialog = () => foundry.applications.api.DialogV2;

/**
 * Before the first change: when list pages exist that could be managed, ask whether to use them.
 * @returns {Promise<"ok"|"pages"|null>}  "pages": the user wants to pick existing pages first; null: canceled
 */
export async function confirmFirstUse() {
    if (getManagedPageUuids().length) return "ok";
    const candidates = await getCandidatePages();
    if (!candidates.length) return "ok";
    return dialog().wait({
        window: { title: t("Title"), icon: "fa-solid fa-list-check" },
        position: { width: 460 },
        content: `<p>${esc(t("FirstUse.Text", { count: candidates.length }))}</p>`,
        buttons: [
            { action: "pages", label: t("FirstUse.Existing"), icon: "fa-solid fa-book-open", default: true },
            { action: "ok", label: t("FirstUse.New"), icon: "fa-solid fa-plus" }
        ]
    });
}

/**
 * Ask for a new list and create it.
 * @returns {Promise<string|null>}  The new list's key
 */
export async function newListDialog() {
    const types = Object.entries(CONFIG.DND5E.spellListTypes)
        .map(([value, label]) => `<option value="${esc(value)}">${esc(game.i18n.localize(label))}</option>`).join("");
    const data = await dialog().input({
        window: { title: t("New.Title"), icon: "fa-solid fa-plus" },
        position: { width: 460 },
        content: `
            <div class="form-group"><label>${esc(t("New.Type"))}</label>
                <div class="form-fields"><select name="type">${types}</select></div></div>
            <div class="form-group"><label>${esc(t("New.Name"))}</label>
                <div class="form-fields"><input type="text" name="name" required autofocus></div></div>
            <div class="form-group"><label>${esc(t("New.Identifier"))}</label>
                <div class="form-fields"><input type="text" name="identifier" pattern="[A-Za-z0-9_\\-]+"></div>
                <p class="hint">${esc(t("New.IdentifierHint"))}</p></div>`,
        ok: { label: t("New.Create"), icon: "fa-solid fa-check" }
    });
    const name = data?.name?.trim();
    if (!name) return null;
    const identifier = data.identifier?.trim() || dnd5e.utils.formatIdentifier(name);
    if (!identifier) return null;
    const key = `${data.type}:${identifier}`;
    if (dnd5e.registry.spellLists.forType(key)) {
        ui.notifications.info(t("New.Exists", { name: dnd5e.registry.spellLists.forType(key).name }));
        return key;
    }
    return createList({ type: data.type, identifier, name });
}

/**
 * Copy world spells into a compendium and point their list entries at the copies.
 * @param {Item5e[]} items
 * @returns {Promise<Item5e[]>}  The new compendium spells
 */
export async function moveToCompendium(items) {
    items = items.filter(i => (i.type === "spell") && !i.pack && !i.isEmbedded);
    if (!items.length) return [];
    const packs = game.packs.filter(p => (p.documentName === "Item") && canEditPack(p) && (p.metadata.packageType !== "system"))
        .sort((a, b) => a.title.localeCompare(b.title, game.i18n.lang));
    if (!packs.length) {
        ui.notifications.warn(t("Move.NoPack"));
        return [];
    }
    const spellPack = packs.find(p => p.index.some(i => i.type === "spell"));
    const options = packs.map(p => `<option value="${esc(p.collection)}" ${p === spellPack ? "selected" : ""}>${esc(p.title)}</option>`);
    const names = items.map(i => i.name).join(", ");
    const data = await dialog().input({
        window: { title: t("Move.Title"), icon: "fa-solid fa-book-atlas" },
        position: { width: 480 },
        content: `
            <p>${esc(t("Move.Text", { names }))}</p>
            <div class="form-group"><label>${esc(t("Move.Pack"))}</label>
                <div class="form-fields"><select name="pack">${options.join("")}</select></div></div>
            <div class="form-group"><label>${esc(t("Move.Delete"))}</label>
                <div class="form-fields"><input type="checkbox" name="remove"></div>
                <p class="hint">${esc(t("Move.DeleteHint"))}</p></div>`,
        ok: { label: t("Move.Confirm"), icon: "fa-solid fa-book-atlas" }
    });
    const pack = game.packs.get(data?.pack);
    if (!pack) return [];

    const created = [];
    const replacements = new Map();
    const done = [];
    for (const item of items) {
        try {
            // Keeping the id lets list entries be found again; never replace a spell that already has it
            const doc = await pack.importDocument(item, { keepId: !pack.index.has(item.id) });
            if (!doc) continue;
            created.push(doc);
            done.push(item.id);
            replacements.set(item.uuid, doc.uuid);
        } catch (err) {
            console.error(`${MODULE_ID} | Spell List Manager: moving "${item.name}" failed`, err);
            ui.notifications.error(t("Move.Failed", { name: item.name }));
        }
    }
    await replaceEntries(replacements);
    if (data.remove && done.length) await Item.implementation.deleteDocuments(done);
    if (created.length) ui.notifications.info(t("Move.Done", { count: created.length, pack: pack.title }));
    return created;
}

/**
 * Choose the lists other than classes for one spell.
 * @param {string} name  The spell's name
 * @param {Map<string, {on: boolean, locked: boolean}>} state  By list key
 * @returns {Promise<Set<string>|null>}  Keys of the checked lists, without locked ones
 */
export async function otherListsDialog(name, state) {
    const groups = Object.groupBy(getAllLists().filter(l => l.type !== "class"), l => l.group);
    const content = Object.entries(groups).map(([label, lists]) => `<fieldset><legend>${esc(label)}</legend>
        <div class="nd5t-slm-choices">${lists.map(l => {
            const { on, locked } = state.get(l.key) ?? {};
            return `<label class="checkbox" ${locked ? `data-tooltip="${esc(t("Locked"))}"` : ""}>
                <input type="checkbox" value="${esc(l.key)}" ${on ? "checked" : ""} ${locked ? "disabled" : ""}> ${esc(l.label)}</label>`;
        }).join("")}</div></fieldset>`).join("");
    return dialog().prompt({
        window: { title: t("Other.Title", { name }), icon: "fa-solid fa-list-check" },
        classes: ["nd5t-spell-lists-dialog"],
        position: { width: 560, height: "auto" },
        content: content || `<p>${esc(t("Other.None"))}</p>`,
        ok: {
            label: "COMMON.Confirm",
            callback: (_event, button) => new Set(Array.from(
                button.form.querySelectorAll("input:checked:not(:disabled)"), input => input.value))
        }
    });
}
