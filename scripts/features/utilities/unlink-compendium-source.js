/**
 * Feature: Unlink Compendium Source
 * Description: Adds a button to D&D 5e's Configure Source dialog that removes an actor's or item's link to the
 * compendium document it was imported from (the "Original Source" row).
 *
 * @introduced v14.175.0
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";

/*
 * Importing a document from a compendium stores the original's UUID in `_stats.compendiumSource` (core:
 * `WorldCollection#fromCompendium` and `ClientDocument` drops from a compendium). It is a record of origin, not a live link: neither
 * side updates the other. Foundry has no UI to clear it, but it isn't a server-managed stats field, so a normal update
 * with `null` removes it.
 *
 * What dnd5e 6.1.2 reads it for, i.e. what unlinking changes:
 *  - `SourceField.prepareData`: the Book placeholder comes from the source compendium's module. An empty Book field is
 *    filled with that placeholder when unlinking, so the book shown stays.
 *  - Actors: summoning reuses auto-imported copies (`flags.dnd5e.isAutoImported`) whose compendiumSource matches the
 *    profile; an unlinked copy is imported again. `preCreateSize` only matters at creation. (The `data-compendium-id`
 *    styling hook of premium modules is on journal sheets, which have no Configure Source dialog.)
 *  - Items: spell lists (`spellLists`), `actor.sourcedItems`, advancement item choices kept on re-advancing, enchantment
 *    and gear lookups of the compendium version.
 *
 * The button saves the dialog's form together with the unlink (`submit({ updateData })`), so unsaved edits aren't
 * lost; the sheet re-renders without the row. dnd5e hides the row when the source can't be resolved (deleted pack or
 * document): the row is then added with the raw UUID, so stale links can be removed too.
 */

/**
 * renderSourceConfig: add the unlink button to the Original Source row.
 * @param {foundry.applications.api.DocumentSheetV2} app
 * @param {HTMLElement} element
 */
function _onRenderSourceConfig(app, element) {
    if (!getSetting("enableUnlinkCompendiumSource")) return;
    const doc = app.document;
    const uuid = doc?._stats?.compendiumSource;
    if (!uuid || !app.isEditable) return;

    let fields = element.querySelector(".source-uuid");
    if (!fields) {
        const fieldset = element.querySelector("fieldset");
        if (!fieldset) return;
        const group = document.createElement("div");
        group.className = "form-group";
        const label = document.createElement("label");
        label.textContent = game.i18n.localize("DND5E.SOURCE.FIELDS.source.uuid.label");
        fields = document.createElement("div");
        fields.className = "source-uuid form-fields";
        const missing = document.createElement("span");
        missing.className = "nd5t-missing-source";
        missing.textContent = uuid;
        missing.dataset.tooltip = game.i18n.localize("ND5T.UnlinkSource.Missing");
        fields.append(missing);
        group.append(label, fields);
        fieldset.append(group);
    }
    if (fields.querySelector(".nd5t-unlink-source")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon fa-solid fa-link-slash nd5t-unlink-source";
    const label = game.i18n.localize("ND5T.UnlinkSource.Button");
    button.dataset.tooltip = label;
    button.ariaLabel = label;
    button.addEventListener("click", () => _unlink(app).catch(err => {
        console.error(`${MODULE_ID} | Unlink Compendium Source failed`, err);
        ui.notifications.error(game.i18n.localize("ND5T.UnlinkSource.Failed"));
    }));
    fields.append(button);
}

/**
 * Ask, then remove the document's compendium source.
 * @param {foundry.applications.api.DocumentSheetV2} app
 */
async function _unlink(app) {
    const doc = app.document;
    if (!doc._stats?.compendiumSource) return;
    const esc = foundry.utils.escapeHTML;
    const consequences = game.i18n.localize(doc instanceof Actor ? "ND5T.UnlinkSource.ActorHint" : "ND5T.UnlinkSource.ItemHint");
    const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: "ND5T.UnlinkSource.Title", icon: "fa-solid fa-link-slash" },
        content: `<p>${game.i18n.format("ND5T.UnlinkSource.Confirm", { name: esc(doc.name) })}</p><p>${consequences}</p>`,
        rejectClose: false
    });
    if (!confirmed) return;

    debug(`Unlink Compendium Source | ${doc.uuid} from ${doc._stats.compendiumSource}`);
    const updateData = { "_stats.compendiumSource": null };
    const placeholder = doc.system?.source?.bookPlaceholder;
    const bookInput = app.rendered ? app.form?.querySelector('[name="system.source.book"]') : null;
    if (bookInput) {
        if (!bookInput.value.trim() && placeholder) bookInput.value = placeholder;
        await app.submit({ updateData });
    } else {
        if (!doc.system?._source?.source?.book && placeholder) updateData["system.source.book"] = placeholder;
        await doc.update(updateData);
    }
}

/**
 * Initialize. Called once in `setup`.
 */
export function initUnlinkCompendiumSource() {
    Hooks.on("renderSourceConfig", (app, element) => {
        try {
            _onRenderSourceConfig(app, element);
        } catch (err) {
            console.error(`${MODULE_ID} | Unlink Compendium Source failed`, err);
        }
    });
}
