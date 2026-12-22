/**
 * Spell List Manager: the "Spell Lists" section on the Details tab of spell sheets (GMs only).
 */
import { MODULE_ID, getSetting } from "../../../context.js";
import { applyChanges, t } from "./store.js";
import { getAllLists, getListsOf, getMembership, getSuggestions, getWarnings, listUuid } from "./info.js";
import { confirmFirstUse, moveToCompendium, newListDialog } from "./dialogs.js";
import { openSpellListManager } from "./manager.js";

const TEMPLATE = `modules/${MODULE_ID}/templates/spell-lists-section.hbs`;
const NEW = "__new";

/** Latest render of the section per sheet, so a slower earlier one can't replace it. @type {WeakMap<object, number>} */
const _renders = new WeakMap();

async function _prepareContext(item) {
    const uuid = listUuid(item);
    const membership = await getMembership();
    // Only a compendium spell that isn't linked to another one has lists of its own
    const editable = !!item.pack && !item.isEmbedded && (uuid === item.uuid);
    const lists = getListsOf(uuid, membership).map(l => ({ ...l, removable: editable && l.removable }));
    const context = { lists, editable, warnings: item.isEmbedded ? [] : getWarnings(item) };
    if (!editable) return context;

    const all = getAllLists();
    const labels = new Map(all.map(l => [l.key, l.label]));
    const on = new Set(lists.map(l => l.key));
    context.groups = Object.entries(Object.groupBy(all.filter(l => !on.has(l.key)), l => l.group))
        .map(([label, options]) => ({ label, options }));
    context.newValue = NEW;
    const suggestions = getSuggestions(item, membership);
    if (suggestions.length) {
        context.suggestions = suggestions.join(" ");
        context.suggestionText = t("Suggestion", {
            lists: game.i18n.getListFormatter().format(suggestions.map(key => labels.get(key) ?? key))
        });
    }
    return context;
}

/**
 * @param {ItemSheet5e} app
 * @param {HTMLElement} element
 */
export async function onRenderItemSheet(app, element) {
    if (!game.user.isGM || !getSetting("enableSpellListManager")) return;
    const item = app.document;
    if (item?.type !== "spell") return;
    if (!element.querySelector('[data-application-part="details"] fieldset')) return;

    const render = (_renders.get(app) ?? 0) + 1;
    _renders.set(app, render);
    const context = await _prepareContext(item);
    const html = await foundry.applications.handlebars.renderTemplate(TEMPLATE, context);
    if (_renders.get(app) !== render) return;

    const section = foundry.utils.parseHTML(html);
    const first = element.querySelector('[data-application-part="details"] fieldset');
    if (!first) return;
    element.querySelectorAll(".nd5t-spell-lists").forEach(el => el.remove());
    first.after(section);
    section.addEventListener("click", event => _onClick(event, app));
    section.addEventListener("change", event => _onChange(event, app));
}

/** Run a change with the section's controls disabled, and redraw it if nothing else did. */
async function _run(app, section, fn) {
    if (section.inert) return;
    section.inert = true;
    try {
        await fn();
    } catch (err) {
        console.error(`${MODULE_ID} | Spell List Manager: saving failed`, err);
        ui.notifications.error(t("Error.Save", { error: err.message }));
    }
    if (app.rendered) onRenderItemSheet(app, app.element);
}

async function _add(item, keys) {
    const answer = await confirmFirstUse();
    if (answer === "pages") openSpellListManager({ tab: "pages" });
    if (answer !== "ok") return;
    await applyChanges(keys.map(key => ({ key, uuid: item.uuid, on: true })));
}

function _onChange(event, app) {
    // The section isn't part of the sheet's form data
    event.stopPropagation();
    const select = event.target.closest("select");
    if (!select?.value) return;
    _run(app, event.currentTarget, async () => {
        let key = select.value;
        if (key === NEW) {
            const answer = await confirmFirstUse();
            if (answer === "pages") openSpellListManager({ tab: "pages" });
            if (answer !== "ok") return;
            key = await newListDialog();
            if (!key) return;
        }
        await _add(app.document, [key]);
    });
}

function _onClick(event, app) {
    const button = event.target.closest("[data-nd5t-action]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const item = app.document;
    _run(app, event.currentTarget, async () => {
        switch (button.dataset.nd5tAction) {
            case "remove": return applyChanges([{ key: button.dataset.key, uuid: item.uuid, on: false }]);
            case "suggestions": return _add(item, button.dataset.keys.split(" "));
            case "manager": return void openSpellListManager({ pack: item.pack ?? undefined });
            case "unlink": return item.update({ "_stats.compendiumSource": null });
            case "identifier": return item.update({ "system.identifier": dnd5e.utils.formatIdentifier(item.name) });
            case "move": {
                const [created] = await moveToCompendium([item]);
                created?.sheet.render({ force: true });
            }
        }
    });
}
