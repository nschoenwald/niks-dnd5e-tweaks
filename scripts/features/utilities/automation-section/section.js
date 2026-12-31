/**
 * Automation Section: the fieldset on the Details tab of item and effect sheets.
 *
 * Built synchronously in the render hook: dnd5e has already disabled the fields of a locked or read-only sheet by then,
 * so the section sets `disabled` itself. Its controls have no `name` and stop their change events, so the sheet never
 * submits them.
 */
import { MODULE_ID, getSetting } from "../../../context.js";
import { coreApi, takenOverBy } from "../../../core-integration.js";
import { getSettingsSchema } from "../../../settings-schema.js";
import { recognizeAutomations } from "../../../utils/automation-registry.js";
import { appliesTo, CATALOG, catalogEntry, entryHint, entryLabel, t } from "./catalog.js";
import { getSetAutomations, removeAutomation, setAutomation } from "./store.js";

/** Item types that can carry automations or be recognized. */
const ITEM_TYPES = new Set(["weapon", "equipment", "consumable", "tool", "feat", "spell"]);
const GROUPS = ["Damage", "Effects", "Item", "Traits"];

/** Scroll position and focused control per sheet: a re-render puts the section back after Foundry restored both. */
const _state = new WeakMap();

/** @type {Map<string, object>|null} */
let _schema = null;

/**
 * The dashboard entry of a setting.
 * @param {string} key
 * @returns {object|undefined}
 */
function _schemaEntry(key) {
    _schema ??= new Map(getSettingsSchema().flatMap(tab => tab.sections).flatMap(s => s.settings).map(s => [s.key, s]));
    return _schema.get(key);
}

/**
 * Create an element.
 * @param {string} tag
 * @param {object} [props]      Properties; `dataset` is merged.
 * @param {...(Node|string)} children
 * @returns {HTMLElement}
 */
function _el(tag, { dataset = {}, ...props } = {}, ...children) {
    const el = Object.assign(document.createElement(tag), props);
    Object.assign(el.dataset, dataset);
    el.append(...children);
    return el;
}

const _icon = name => _el("i", { className: `fa-solid ${name}`, inert: true });

/**
 * A button. `always` keeps it usable on a locked sheet.
 */
function _button(action, dataset, content, { disabled = false, tooltip = "" } = {}) {
    const button = _el("button", { type: "button", className: "always-interactive", disabled, dataset: { nd5tAction: action, ...dataset } }, content);
    if (tooltip) {
        button.dataset.tooltip = tooltip;
        button.ariaLabel = tooltip;
    }
    return button;
}

/**
 * Why a feature does nothing right now, or null: switched off, or handled by another module.
 * @param {string} setting
 * @returns {string|null}
 */
function _offReason(setting) {
    const entry = _schemaEntry(setting);
    const name = entry?.name ?? setting;
    const other = takenOverBy(entry?.unavailableWith);
    if (other) return t("OffModule", { feature: name, module: other });
    return getSetting(setting) ? null : t("Off", { feature: name });
}

/**
 * The control of a field.
 * @param {object} entry
 * @param {object} field
 * @param {any} value
 * @param {Document} doc
 * @param {boolean} editable
 * @returns {HTMLElement}
 */
function _control(entry, field, value, doc, editable) {
    let input;
    if ((field.type === "select") || (field.type === "multi")) {
        const options = field.options(doc);
        // A value the list doesn't have (set by hand) stays visible
        for (const v of [value].flat()) {
            if ((v !== "") && !options.some(o => o.value === v)) options.push({ value: v, label: v });
        }
        input = (field.type === "multi")
            ? foundry.applications.fields.createMultiSelectInput({ options, value, name: "" })
            : foundry.applications.fields.createSelectInput({ options, value, name: "" });
        input.removeAttribute("name");
    } else if (field.type === "check") input = _el("input", { type: "checkbox", checked: value });
    else if (field.type === "number") input = _el("input", { type: "number", min: field.min, max: field.max, step: 1, value });
    else input = _el("input", { type: "text", value });
    input.classList.add("always-interactive");
    input.disabled = !editable;
    input.dataset.key = entry.key;
    input.dataset.field = field.id;
    input.ariaLabel = t(`Field.${entry.key}.${field.id}`);
    return input;
}

function _warning(text, setting) {
    const row = _el("div", { className: "nd5t-auto-warning" }, _icon("fa-triangle-exclamation"), _el("span", {}, text));
    if (setting && coreApi()?.openSettings) row.append(_button("setting", { setting }, t("OpenSetting")));
    return row;
}

/** The card of an automation that is set. */
function _setCard({ entry, values, effect, inactive }, doc, editable) {
    const off = _offReason(entry.setting);
    const problem = entry.problem?.(doc, values);
    const label = entryLabel(entry);
    const header = _el("div", { className: "nd5t-auto-header" }, _icon("fa-gears"), _el("span", {}, label));
    if (editable) header.append(_button("remove", { key: entry.key }, _icon("fa-trash"), { tooltip: t("Remove", { label }) }));
    const card = _el("div", { className: "nd5t-auto-card" }, header, _el("p", { className: "nd5t-auto-note" },
        [entryHint(entry), effect ? t("TraitNote", { effect: effect.name }) : ""].filter(Boolean).join(" ")));
    for (const field of entry.fields) {
        card.append(_el("div", { className: "form-group" },
            _el("label", {}, t(`Field.${entry.key}.${field.id}`)),
            _el("div", { className: "form-fields" }, _control(entry, field, values[field.id], doc, editable))));
    }
    const summary = entry.summary?.(values, doc);
    if (summary) card.append(_el("p", { className: "nd5t-auto-preview" }, summary));
    if (problem) card.append(_warning(t(`Problem.${problem}`)));
    if (inactive) card.append(_warning(t("EffectOff", { effect: effect.name })));
    if (off) card.append(_warning(off, entry.setting));
    card.classList.toggle("off", Boolean(off || problem || inactive));
    return card;
}

/** The card of a recognized automation. */
function _knownCard(found, doc, editable) {
    const entry = catalogEntry(found.key);
    const label = entry ? entryLabel(entry) : (_schemaEntry(found.setting)?.name ?? found.setting);
    const off = _offReason(found.setting);
    const header = _el("div", { className: "nd5t-auto-header" }, _icon("fa-wand-magic-sparkles"), _el("span", {}, label));
    if (editable && _canCustomize(found, entry, doc)) header.append(_button("customize", { key: entry.key }, t("Customize"), { tooltip: t("CustomizeHint") }));
    else if (!off && coreApi()?.openSettings) {
        header.append(_button("setting", { setting: found.setting }, _icon("fa-gear"), { tooltip: t("OpenSetting") }));
    }
    const card = _el("div", { className: "nd5t-auto-card known" }, header);
    const summary = found.values ? entry?.summary?.(found.values, doc) : null;
    if (summary) card.append(_el("p", {}, summary));
    const why = _el("p", { className: "nd5t-auto-note" });
    // The identifier is set as code: the text is split where it goes
    const [before, after] = t(`By.${found.by}${found.as ? "As" : ""}`, { name: found.as ?? "", id: "\n" }).split("\n");
    why.append(before);
    if (after !== undefined) why.append(_el("code", {}, found.id ?? ""), after);
    card.append(why);
    if (off) card.append(_warning(off, found.setting));
    card.classList.toggle("off", Boolean(off));
    return card;
}

const _canCustomize = (found, entry, doc) => Boolean(entry?.fields.length && found.values && found.customizable && appliesTo(entry, doc));

/**
 * Render the section into a sheet.
 * @param {ItemSheet5e|ActiveEffectSheet5e} app
 * @param {HTMLElement} element
 */
export function renderSection(app, element) {
    if (!game.user.isGM || !getSetting("enableAutomationSection")) return;
    const doc = app.document;
    const isItem = doc instanceof Item;
    if (isItem ? !ITEM_TYPES.has(doc.type) : (doc?.type === "enchantment")) return;
    const part = element.querySelector('[data-application-part="details"]');
    if (!part) return;

    const inPlayMode = isItem && app.constructor.MODES && (app._mode === app.constructor.MODES.PLAY);
    const editable = app.isEditable && !inPlayMode;
    const set = getSetAutomations(doc);
    const setKeys = new Set(set.map(s => s.entry.key));
    const known = recognizeAutomations(doc).filter(f => !setKeys.has(f.key));

    const section = _el("fieldset", { className: "nd5t-automation" }, _el("legend", {}, t("Section")),
        ...known.map(f => _knownCard(f, doc, editable)), ...set.map(s => _setCard(s, doc, editable)));
    if (!known.length && !set.length) section.append(_el("p", { className: "nd5t-auto-note" }, t(isItem ? "None" : "NoneEffect")));
    if (editable) {
        const hidden = new Set([...setKeys, ...known.filter(f => f.key && (_canCustomize(f, catalogEntry(f.key), doc)
            || !catalogEntry(f.key)?.fields.length)).map(f => f.key)]);
        const available = CATALOG.filter(e => appliesTo(e, doc) && !hidden.has(e.key));
        if (available.length) {
            const select = _el("select", { className: "always-interactive nd5t-auto-add", ariaLabel: t("Add") }, _el("option", { value: "" }, t("Add")));
            for (const group of GROUPS) {
                const entries = available.filter(e => e.group === group);
                if (!entries.length) continue;
                select.append(_el("optgroup", { label: t(`Group.${group}`) }, ...entries.map(e => _el("option", { value: e.key }, entryLabel(e)))));
            }
            section.append(select);
        }
    }

    element.querySelectorAll(".nd5t-automation").forEach(el => el.remove());
    const first = isItem ? part.querySelector("fieldset") : null;
    if (first) first.after(section);
    else part.append(section);
    section.addEventListener("click", event => _onClick(event, app));
    section.addEventListener("change", event => _onChange(event, app));
    // Typing in a field must not reach the sheet's form either
    section.addEventListener("input", event => event.stopPropagation());
    _restore(app, part, section);
}

/** Put scroll position and focus back, and keep track of them for the next render. */
function _restore(app, part, section) {
    const state = _state.get(app) ?? { scroll: 0, focus: null };
    _state.set(app, state);
    if (part.scrollTop !== state.scroll) part.scrollTop = state.scroll;
    part.addEventListener("scroll", () => { if (part.isConnected) state.scroll = part.scrollTop; }, { passive: true });
    if (state.focus && (document.activeElement === document.body)) {
        section.querySelector(state.focus)?.focus({ preventScroll: true });
    }
    section.addEventListener("focusin", ({ target }) => {
        const { key, field } = target.dataset;
        state.focus = (key && field) ? `[data-key="${key}"][data-field="${field}"]` : null;
    });
    // Without a new target the element was removed by a re-render (or the window lost focus)
    section.addEventListener("focusout", ({ relatedTarget }) => {
        if (relatedTarget && !section.contains(relatedTarget)) state.focus = null;
    });
}

/** Run a change with the section locked, then draw it again (also after an error or when nothing changed). */
async function _run(app, section, fn) {
    if (section.inert) return;
    section.inert = true;
    try {
        await fn();
    } catch (err) {
        console.error(`${MODULE_ID} | Automation section: saving failed`, err);
        ui.notifications.error(t("SaveFailed", { error: err.message }));
    }
    if (app.rendered) renderSection(app, app.element);
}

function _onClick(event, app) {
    const button = event.target.closest("[data-nd5t-action]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const { nd5tAction: action, key, setting } = button.dataset;
    if (action === "setting") return void coreApi()?.openSettings(setting);
    const doc = app.document;
    const entry = catalogEntry(key);
    _run(app, event.currentTarget, () => {
        if (action === "remove") return removeAutomation(doc, entry);
        const found = recognizeAutomations(doc).find(f => f.key === key);
        return setAutomation(doc, entry, found?.values);
    });
}

/**
 * The value of a control, or undefined when it can't be used.
 */
function _valueOf(input, field) {
    if (field.type === "check") return input.checked;
    if (field.type === "multi") return Array.from(input.value ?? []);
    if (field.type === "number") {
        const n = Math.round(Number(input.value));
        return ((input.value !== "") && Number.isFinite(n)) ? Math.clamp(n, field.min, field.max) : undefined;
    }
    if (field.type === "text") {
        const text = input.value.trim();
        return (text && Roll.validate(text)) ? text : undefined;
    }
    return input.value;
}

function _onChange(event, app) {
    event.stopPropagation();
    const input = event.target.closest("[data-field], .nd5t-auto-add");
    if (!input) return;
    const doc = app.document;
    if (input.classList.contains("nd5t-auto-add")) {
        const entry = catalogEntry(input.value);
        if (entry) _run(app, event.currentTarget, () => setAutomation(doc, entry));
        return;
    }
    const set = getSetAutomations(doc).find(s => s.entry.key === input.dataset.key);
    const field = set?.entry.fields.find(f => f.id === input.dataset.field);
    if (!field) return;
    const value = _valueOf(input, field);
    if (value === undefined) ui.notifications.warn(t(field.type === "text" ? "BadFormula" : "BadNumber"));
    _run(app, event.currentTarget, () => ((value === undefined) ? null
        : setAutomation(doc, set.entry, { ...set.values, [field.id]: value })));
}
