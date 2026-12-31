/**
 * Rest Features: Arcane Recovery & Natural Recovery. The Short Rest dialog lets wizards and Circle of the Land
 * druids choose the expended spell slots they recover.
 *
 * @introduced v14.171.0
 *
 * Rules (2014 and 2024 alike): when you finish a Short Rest, choose expended spell slots with a combined level of up to
 * half your Wizard (Druid) level, rounded up; none of level 6 or higher; once per Long Rest. Arcane Grimoire (attuned)
 * adds 1 to Arcane Recovery's combined level.
 *
 * - Sources: features with identifier `arcane-recovery` / `natural-recovery`. The use is the item's own uses
 *   (Arcane Recovery, 2014 Natural Recovery) or, when the item has none, the activity "Recover Spell Slots" of the 2024
 *   Natural Recovery (its compendium id, else the activity with uses whose name has "recover"). A source shows only
 *   with a use left. Budget: the utility activity's roll formula (`ceil(@classes.wizard.levels / 2)`), else half the
 *   class level rounded up. A multiclass wizard / druid gets both.
 * - Dialog (`renderShortRestDialog`, resting client): a fieldset per source with a checkbox per expended slot of
 *   levels 1–5 (`system.spells.spell1`–`spell5`). Checkboxes that would go over the budget, or pick more slots of a
 *   level than are expended (across sources), are disabled. The picks live on the dialog and on its rest
 *   configuration (`config.nd5tSlotRecovery`, the same object dnd5e passes to `_rest`); the inputs have no name, so
 *   the form doesn't submit them. Re-renders (after a Hit Point Die roll) rebuild the fieldsets from the picks.
 * - Rest (`dnd5e.preRestCompleted`, Short Rests): the picks are checked again (use left, budget, expended slots), the
 *   slot values go into `result.updateData`, the use into `result.updateItems` (merged with an update of the same
 *   item), and the rest card gets a line per source. dnd5e saves all of it in its one bulk update.
 */
import { debug } from "../../../context.js";
import { findItem, identifierOf, matchesItem } from "../../../utils/item-match.js";
import { addRestNote } from "./common.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

const MAX_LEVEL = 5;
const NATURAL_RECOVERY_SLOT_ACTIVITY = "u0UF6WePUutyp6e6";
const ARCANE_GRIMOIRE = { identifiers: [], names: /^Arcane Grimoire\b/i };

const SOURCES = [
    { key: "arcane", classId: "wizard", matcher: { identifiers: ["arcane-recovery"], names: /^Arcane Recovery$/i } },
    { key: "natural", classId: "druid", matcher: { identifiers: ["natural-recovery"], names: /^Natural Recovery$/i } }
];

// ── Sources ────────────────────────────────────────────────────────

/**
 * Where a source's use is kept.
 * @param {Item5e} item
 * @returns {{activity: object|null, value: number, spent: number}|null}
 */
function _useHolder(item) {
    const uses = item.system.uses;
    if (uses?.max > 0) return { activity: null, value: uses.value ?? 0, spent: uses.spent ?? 0 };
    const activities = item.system.activities?.contents ?? [];
    const activity = activities.find(a => a.id === NATURAL_RECOVERY_SLOT_ACTIVITY)
        ?? activities.find(a => (a.uses?.max > 0) && /recover/i.test(a.name ?? ""));
    if (!(activity?.uses?.max > 0)) return null;
    return { activity, value: activity.uses.value ?? 0, spent: activity.uses.spent ?? 0 };
}

/**
 * The combined slot level a source recovers.
 * @param {Actor5e} actor
 * @param {Item5e} item
 * @param {object} source
 * @returns {number}
 */
function _budget(actor, item, source) {
    const data = actor.getRollData();
    const formulas = (item.system.activities?.contents ?? []).map(a => a.roll?.formula).filter(Boolean);
    if (actor.classes?.[source.classId]) formulas.push(`ceil(@classes.${source.classId}.levels / 2)`);
    let budget = 0;
    for (const formula of formulas) {
        try {
            const total = new Roll(formula, data).evaluateSync({ strict: false }).total;
            if (Number.isFinite(total) && (total > 0)) {
                budget = Math.floor(total);
                break;
            }
        } catch (err) {
            debug("Arcane / Natural Recovery | formula can't be read:", formula, err);
        }
    }
    if (budget && (source.key === "arcane")) {
        const grimoire = actor.items.find(i => (identifierOf(i).startsWith("arcane-grimoire") || matchesItem(i, ARCANE_GRIMOIRE))
            && i.system?.attuned);
        if (grimoire) budget += 1;
    }
    return budget;
}

/**
 * The sources an actor can use now.
 * @param {Actor5e} actor
 * @returns {{key: string, item: Item5e, holder: object, budget: number}[]}
 */
export function recoverySources(actor) {
    if (!actor?.system?.spells || (actor.type === "group")) return [];
    const found = [];
    for (const source of SOURCES) {
        const item = findItem(actor, source.matcher, { types: ["feat"] });
        if (!item) continue;
        const holder = _useHolder(item);
        if (!holder || (holder.value <= 0)) continue;
        const budget = _budget(actor, item, source);
        if (budget > 0) found.push({ key: source.key, item, holder, budget });
    }
    return found;
}

/**
 * Expended slots of levels 1–5 by level.
 * @param {Actor5e} actor
 * @returns {Record<number, number>}
 */
export function expendedSlots(actor) {
    const expended = {};
    for (let level = 1; level <= MAX_LEVEL; level++) {
        const slot = actor.system.spells?.[`spell${level}`];
        const missing = Math.max(0, (slot?.max ?? 0) - (slot?.value ?? 0));
        if (missing) expended[level] = missing;
    }
    return expended;
}

// ── Picks ──────────────────────────────────────────────────────────

/**
 * Combined level of a source's picks.
 * @param {Record<number, number>} picks
 * @returns {number}
 */
function _pickedLevels(picks) {
    return Object.entries(picks ?? {}).reduce((sum, [level, count]) => sum + (Number(level) * count), 0);
}

/**
 * Slots of a level picked by all sources.
 * @param {Record<string, Record<number, number>>} all
 * @param {number} level
 * @returns {number}
 */
function _pickedAtLevel(all, level) {
    return Object.values(all ?? {}).reduce((sum, picks) => sum + (picks?.[level] ?? 0), 0);
}

// ── Dialog ─────────────────────────────────────────────────────────

/**
 * Builds the fieldset of one source.
 * @param {object} source
 * @param {Record<number, number>} expended
 * @param {Record<string, Record<number, number>>} all
 * @returns {HTMLFieldSetElement}
 */
function _buildFieldset(source, expended, all) {
    const picks = all[source.key] ?? {};
    const used = _pickedLevels(picks);
    const fieldset = document.createElement("fieldset");
    fieldset.classList.add("nd5t-slot-recovery");
    fieldset.dataset.source = source.key;

    const legend = document.createElement("legend");
    legend.textContent = source.item.name;
    fieldset.append(legend);

    const hint = document.createElement("p");
    hint.classList.add("hint");
    hint.textContent = game.i18n.format("ND5T.SlotRecovery.Hint", { used, budget: source.budget });
    fieldset.append(hint);

    for (const [levelKey, missing] of Object.entries(expended)) {
        const level = Number(levelKey);
        if (level > source.budget) continue;
        const row = document.createElement("div");
        row.classList.add("form-group");
        const label = document.createElement("label");
        label.textContent = CONFIG.DND5E.spellLevels[level] ?? String(level);
        const fields = document.createElement("div");
        fields.classList.add("form-fields", "nd5t-slot-recovery-pips");
        const mine = picks[level] ?? 0;
        const others = _pickedAtLevel(all, level) - mine;
        for (let i = 0; i < missing; i++) {
            const box = document.createElement("input");
            box.type = "checkbox";
            box.dataset.level = String(level);
            box.checked = i < mine;
            const taken = i >= (missing - others);
            box.disabled = !box.checked && (taken || ((used + level) > source.budget));
            box.setAttribute("aria-label", `${label.textContent} ${i + 1}`);
            fields.append(box);
        }
        row.append(label, fields);
        fieldset.append(row);
    }
    return fieldset;
}

/**
 * Inserts (or rebuilds) the fieldsets in a Short Rest dialog.
 * @param {ShortRestDialog} app
 * @param {HTMLElement} element
 * @param {() => boolean} isActive
 */
export function renderSlotRecovery(app, element, isActive) {
    if (!isActive()) return;
    const actor = app.actor;
    const config = app.config;
    if (!actor?.isOwner || !config || (config.type !== "short")) return;
    const sources = recoverySources(actor);
    const expended = expendedSlots(actor);
    const lowest = Math.min(...Object.keys(expended).map(Number));
    const usable = sources.filter(s => s.budget >= lowest);
    if (!usable.length) return;

    const all = app._nd5tSlotPicks ??= {};
    const container = element.querySelector('[data-application-part="content"]');
    if (!container) return;

    const rebuild = () => {
        container.querySelectorAll(":scope > fieldset.nd5t-slot-recovery").forEach(f => f.remove());
        const anchors = container.querySelectorAll(":scope > fieldset, :scope > .note.warn");
        let anchor = anchors[anchors.length - 1] ?? null;
        for (const source of usable) {
            const fieldset = _buildFieldset(source, expended, all);
            fieldset.addEventListener("change", (event) => {
                const box = event.target.closest("input[type=checkbox][data-level]");
                if (!box) return;
                const level = Number(box.dataset.level);
                const picks = all[source.key] ??= {};
                picks[level] = Math.max(0, (picks[level] ?? 0) + (box.checked ? 1 : -1));
                config.nd5tSlotRecovery = foundry.utils.deepClone(all);
                rebuild();
            });
            if (anchor) anchor.after(fieldset);
            else container.append(fieldset);
            anchor = fieldset;
        }
        app.setPosition?.({ height: "auto" });
    };
    rebuild();
}

// ── Rest ───────────────────────────────────────────────────────────

/**
 * Adds or merges an item update.
 * @param {object[]} updates
 * @param {object} update  With `_id`.
 */
function _mergeItemUpdate(updates, update) {
    const existing = updates.find(u => u._id === update._id);
    if (existing) Object.assign(existing, update);
    else updates.push(update);
}

/**
 * Applies the picks of a Short Rest to its result.
 * @param {Actor5e} actor
 * @param {object} result
 * @param {object} config
 * @param {() => boolean} isActive
 */
export function applySlotRecovery(actor, result, config, isActive) {
    if (!isActive() || (config?.type !== "short") || !config.nd5tSlotRecovery) return;
    const picksBySource = config.nd5tSlotRecovery;
    const sources = recoverySources(actor);
    const expended = expendedSlots(actor);
    const recovered = {};
    result.updateData ??= {};
    result.updateItems ??= [];

    for (const source of sources) {
        const picks = picksBySource[source.key];
        if (!picks) continue;
        let used = 0;
        const taken = [];
        for (const [levelKey, count] of Object.entries(picks).sort(([a], [b]) => Number(b) - Number(a))) {
            const level = Number(levelKey);
            let n = Math.max(0, Math.floor(Number(count) || 0));
            const free = (expended[level] ?? 0) - (recovered[level] ?? 0);
            n = Math.min(n, free, Math.floor((source.budget - used) / level));
            if ((level > MAX_LEVEL) || (n <= 0)) continue;
            recovered[level] = (recovered[level] ?? 0) + n;
            used += n * level;
            taken.push({ level, n });
        }
        if (!taken.length) continue;

        const { activity, spent } = source.holder;
        const path = activity ? `system.activities.${activity.id}.uses.spent` : "system.uses.spent";
        _mergeItemUpdate(result.updateItems, { _id: source.item.id, [path]: spent + 1 });

        const slots = taken.sort((a, b) => a.level - b.level)
            .map(({ level, n }) => `${n} × ${CONFIG.DND5E.spellLevels[level] ?? level}`);
        addRestNote(actor, game.i18n.format("ND5T.SlotRecovery.Note", {
            feature: source.item.name,
            slots: game.i18n.getListFormatter({ type: "unit" }).format(slots)
        }));
    }

    for (const [level, n] of Object.entries(recovered)) {
        const key = `system.spells.spell${level}.value`;
        const slot = actor.system.spells[`spell${level}`];
        const current = result.updateData[key] ?? slot.value;
        result.updateData[key] = Math.min(slot.max, current + n);
    }
    if (Object.keys(recovered).length) debug(`Arcane / Natural Recovery | ${actor.name}:`, recovered);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableSlotRecovery", itemRecognizer(SOURCES.map(s => s.matcher), { types: ["feat"] }));
