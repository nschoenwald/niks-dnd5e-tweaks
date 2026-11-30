/**
 * Feature: Hidden Column Indicator
 * Description: When a D&D 5e sheet is too narrow and drops item list columns (weight, price, range, uses…), a badge in
 * the section header says how many and which are hidden, clicking it widens the sheet just enough to show them, and
 * the item tooltip lists the hidden values.
 *
 * @introduced v14.123.0
 */
import { log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { isFeatureOnForUser } from "../../utils/personal-override.js";

/**
 * Hidden Column Indicator
 * ---------------------------------------------------------------------------
 * dnd5e (6.1) lays out item lists with the `InventoryElement` custom element. A ResizeObserver calls
 * `InventoryElement#_onResize`, which walks each section's columns in descending priority, subtracts their widths
 * (`data-column-width`) from the element's width and adds `hidden-width` to every column (header and cells) once
 * less than the section's minimum name width (`data-column-min-width`, default 200 px) would remain. The columns
 * disappear without any hint.
 *
 * This wraps `_onResize` and, after dnd5e has toggled the classes:
 *   1. Adds a small badge to the section header (`h3.item-name`) with the number of hidden columns. Columns that are
 *      empty in every row of the section (e.g. Price when nothing has a price) don't count. Its tooltip names them.
 *   2. Clicking the badge widens the sheet to the width dnd5e needs to show all of the section's columns
 *      (sum of column widths + minimum name width), capped by the screen.
 *   3. When the pointer enters an item's or activity's name (dnd5e's rich tooltip, `.item-tooltip`), the row's hidden,
 *      non-empty values are written to `data-tooltip-extras`, which dnd5e's tooltip manager reads on activation and
 *      renders below the tooltip (`<p class="extras">`). Any extras already present are kept.
 *
 * The setting is read on every resize, so toggling it only needs `refreshHiddenColumnIndicators()`.
 * Tidy 5e Sheets doesn't use `InventoryElement` and is not affected.
 */

const RESIZE_PATH = "dnd5e.applications.components.InventoryElement.prototype._onResize";
const DEFAULT_MIN_WIDTH = 200;
const BADGE_CLASS = "nd5t-hidden-columns";
const HIDDEN_CELL = "[data-column-id].hidden-width:not(.always-visible, .hidden-column)";

/** Inventory elements that already have the tooltip listener. */
const _bound = new WeakSet();
/** Inventory elements with an update queued for the next frame. */
const _pending = new WeakSet();

function isOn() {
    return isFeatureOnForUser("enableHiddenColumnIndicator", "clientHiddenColumnIndicator");
}

export function initHiddenColumnIndicator() {
    patchMethod(RESIZE_PATH, function nd5tHiddenColumnsOnResize(wrapped, ...args) {
        const result = wrapped(...args);
        try {
            if (isOn()) scheduleUpdate(this);
            else removeIndicators(this);
        } catch (err) {
            console.error("niks-dnd5e-tweaks | Hidden Column Indicator failed", err);
        }
        return result;
    }, "WRAPPER");
    log("Hidden Column Indicator | Patched InventoryElement#_onResize.");
}

/** Adds or removes the badges on every open item list, e.g. after the setting changed. */
export function refreshHiddenColumnIndicators() {
    const InventoryElement = globalThis.dnd5e?.applications?.components?.InventoryElement;
    if (!InventoryElement) return;
    const on = isOn();
    const inventories = new Set();
    for (const section of document.querySelectorAll(".items-section")) {
        const inventory = findInventory(section, InventoryElement);
        if (inventory) inventories.add(inventory);
    }
    for (const inventory of inventories) {
        if (on) updateIndicators(inventory);
        else removeIndicators(inventory);
    }
}

/**
 * @param {HTMLElement} el
 * @param {typeof HTMLElement} InventoryElement
 * @returns {HTMLElement|null}
 */
function findInventory(el, InventoryElement) {
    while (el && !(el instanceof InventoryElement)) el = el.parentElement;
    return el ?? null;
}

/**
 * `_onResize` runs on every frame while a sheet is resized; update once per frame.
 * @param {HTMLElement} inventory
 */
function scheduleUpdate(inventory) {
    if (_pending.has(inventory)) return;
    _pending.add(inventory);
    requestAnimationFrame(() => {
        _pending.delete(inventory);
        if (inventory.isConnected && isOn()) updateIndicators(inventory);
    });
}

/**
 * The sections that belong to this inventory element (not to a nested one).
 * @param {HTMLElement} inventory
 * @returns {HTMLElement[]}
 */
function getSections(inventory) {
    const tag = inventory.localName;
    return Array.from(inventory.querySelectorAll(".items-section"))
        .filter(section => section.parentElement?.closest(tag) === inventory);
}

/** @param {HTMLElement} el @returns {string} */
function headerLabel(el) {
    return el.textContent.replace(/\s+/g, " ").trim() || el.dataset.columnId;
}

/**
 * The hidden columns of a section that have a value in at least one row.
 * @param {HTMLElement} section
 * @returns {{id: string, label: string}[]}
 */
function getHiddenColumns(section) {
    const header = section.querySelector(":scope > .items-header");
    if (!header) return [];
    const hidden = [];
    for (const el of header.querySelectorAll(`.item-header${HIDDEN_CELL}`)) {
        const id = el.dataset.columnId;
        const selector = `.item-row > [data-column-id="${CSS.escape(id)}"]:not(.empty, .hidden-column)`;
        if (!section.querySelector(selector)) continue;
        hidden.push({ id, label: headerLabel(el) });
    }
    return hidden;
}

/** @param {HTMLElement} inventory */
function updateIndicators(inventory) {
    bindTooltipExtras(inventory);
    for (const section of getSections(inventory)) {
        const title = section.querySelector(":scope > .items-header > .item-name");
        if (!title) continue;
        const hidden = getHiddenColumns(section);
        let badge = title.querySelector(`:scope > .${BADGE_CLASS}`);
        if (!hidden.length) {
            badge?.remove();
            continue;
        }
        const key = hidden.map(c => c.id).join("|");
        if (badge?.dataset.columns === key) continue;
        if (!badge) {
            badge = createBadge(inventory, section);
            title.append(badge);
        }
        badge.dataset.columns = key;
        const names = game.i18n.getListFormatter({ type: "unit" }).format(hidden.map(c => c.label));
        const label = game.i18n.format("ND5T.HiddenColumns.Label", { columns: names });
        badge.ariaLabel = label;
        badge.dataset.tooltipHtml = `<strong>${foundry.utils.escapeHTML(label)}</strong><br>`
            + foundry.utils.escapeHTML(game.i18n.localize("ND5T.HiddenColumns.ClickToWiden"));
        badge.querySelector(".count").textContent = `+${hidden.length}`;
    }
}

/**
 * @param {HTMLElement} inventory
 * @param {HTMLElement} section
 * @returns {HTMLButtonElement}
 */
function createBadge(inventory, section) {
    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = `${BADGE_CLASS} unbutton`;
    badge.dataset.tooltipDirection = "UP";
    badge.innerHTML = '<i class="fa-solid fa-eye-slash" inert></i><span class="count"></span>';
    // Keep the click away from the header's collapse action and from drag handling.
    badge.addEventListener("pointerdown", event => event.stopPropagation());
    badge.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        game.tooltip?.deactivate();
        widenToFit(inventory, section);
    });
    return badge;
}

/** @param {HTMLElement} inventory */
function removeIndicators(inventory) {
    for (const badge of inventory.querySelectorAll(`.${BADGE_CLASS}`)) badge.remove();
    for (const el of inventory.querySelectorAll("[data-nd5t-orig-extras]")) restoreExtras(el);
}

/* -------------------------------------------- */
/*  Widening the sheet                          */
/* -------------------------------------------- */

/**
 * Widens the application so dnd5e shows every column of the section.
 * @param {HTMLElement} inventory
 * @param {HTMLElement} section
 */
function widenToFit(inventory, section) {
    const appElement = inventory.closest(".application");
    const app = appElement ? foundry.applications.instances.get(appElement.id) : null;
    if (!app || app.minimized || (typeof app.setPosition !== "function")) return;

    const columns = section.querySelectorAll(":scope > .items-header [data-column-id]");
    let needed = Number(section.dataset.columnMinWidth);
    if (!Number.isFinite(needed)) needed = DEFAULT_MIN_WIDTH;
    for (const col of columns) needed += Number(col.dataset.columnWidth) || 0;

    // Layout width, as dnd5e measures it (borderBoxSize), unaffected by the window's scale transform.
    const delta = Math.ceil(needed - inventory.offsetWidth) + 2;
    if (delta <= 0) return;

    const scale = app.position.scale || 1;
    const startWidth = Number(app.position.width) || (appElement.offsetWidth);
    const width = startWidth + delta;
    const clientWidth = document.documentElement.clientWidth;
    const left = Math.max(0, Math.min(app.position.left ?? 0, clientWidth - (width * scale)));
    app.setPosition({ width, left });

    // Foundry clamps the width to the screen and the sheet's max-width.
    if ((Number(app.position.width) || 0) < width - 1) {
        ui.notifications.info("ND5T.HiddenColumns.NoRoom", { localize: true });
    }
}

/* -------------------------------------------- */
/*  Tooltip extras                              */
/* -------------------------------------------- */

/** @param {HTMLElement} inventory */
function bindTooltipExtras(inventory) {
    if (_bound.has(inventory)) return;
    _bound.add(inventory);
    // dnd5e's tooltip manager reads data-tooltip-extras when the tooltip activates, after Foundry's hover delay.
    inventory.addEventListener("pointerover", event => {
        const target = event.target.closest?.(".item-tooltip");
        if (!target || !inventory.contains(target)) return;
        try {
            applyExtras(target);
        } catch (err) {
            console.error("niks-dnd5e-tweaks | Hidden Column Indicator tooltip failed", err);
        }
    });
}

/** @param {HTMLElement} target  An `.item-tooltip` name element */
function applyExtras(target) {
    const row = target.closest(".item-row");
    const section = row?.closest(".items-section");
    if (!row || !section || !isOn()) {
        restoreExtras(target);
        return;
    }
    const entries = [];
    for (const cell of row.querySelectorAll(`:scope > ${HIDDEN_CELL}:not(.empty)`)) {
        const value = cellText(cell);
        if (!value) continue;
        const id = CSS.escape(cell.dataset.columnId);
        const header = section.querySelector(`:scope > .items-header [data-column-id="${id}"]`);
        const label = header ? headerLabel(header) : "";
        const labelHtml = label ? `<span class="label">${foundry.utils.escapeHTML(label)}</span> ` : "";
        entries.push(`<span class="entry">${labelHtml}${foundry.utils.escapeHTML(value)}</span>`);
    }
    if (!entries.length) {
        restoreExtras(target);
        return;
    }
    if (!("nd5tOrigExtras" in target.dataset)) target.dataset.nd5tOrigExtras = target.dataset.tooltipExtras ?? "";
    const original = target.dataset.nd5tOrigExtras;
    const ours = `<span class="nd5t-hidden-values">${entries.join("")}</span>`;
    target.dataset.tooltipExtras = original ? `${original}<br>${ours}` : ours;
}

/** @param {HTMLElement} el */
function restoreExtras(el) {
    if (!("nd5tOrigExtras" in el.dataset)) return;
    const original = el.dataset.nd5tOrigExtras;
    if (original) el.dataset.tooltipExtras = original;
    else delete el.dataset.tooltipExtras;
    delete el.dataset.nd5tOrigExtras;
}

/**
 * Readable text of a column cell: text, input values, and the labels of icon-only elements
 * (spell school, currency, damage type, recharge).
 * @param {HTMLElement} cell
 * @returns {string}
 */
function cellText(cell) {
    const parts = [];
    const walk = node => {
        if (node.nodeType === Node.TEXT_NODE) {
            parts.push(node.textContent);
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.matches("input, select, textarea")) {
            parts.push(node.value);
            return;
        }
        const hasContent = node.textContent.trim() || node.querySelector("input, select, textarea");
        if (!hasContent) {
            if (node.ariaLabel) parts.push(` ${node.ariaLabel} `);
            return;
        }
        for (const child of node.childNodes) walk(child);
    };
    walk(cell);
    return parts.join(" ").replace(/\s+/g, " ").replace(/\s\/\s/g, " / ").trim();
}
