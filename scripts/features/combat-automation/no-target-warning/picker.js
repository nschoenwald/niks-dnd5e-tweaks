/**
 * No-Target Warning: the target picker (Self and allies) offered by the warning of healing rolls and of activities
 * aimed at friends.
 *
 * On a scene with tokens the entries are tokens: checking one targets it on the canvas (the user's targets stay the
 * one source of truth). On a scene without tokens the entries are actors, and the picked ones go onto the chat card
 * as actor-only targets, which dnd5e's target list and effect tray accept (`TargetsField.resolve` falls back to the
 * actor). Healing and player permissions for those need the patches in `actor-targets.js`.
 */
import { tokenDistance, feetToSceneUnits } from "../../../utils/token-distance.js";
import { convertLength } from "../../../utils/dnd5e-compat.js";
import { hasTokens, targetsField } from "./checks.js";

/** Picker rows visible before the list scrolls. */
const VISIBLE_ROWS = 8;

/**
 * @typedef {object} PickerEntry
 * @property {string} key          Token uuid (scene with tokens) or actor uuid.
 * @property {string} name
 * @property {string} img
 * @property {"self"|"pcs"|"npcs"} group
 * @property {Token|null} token    The token on the viewed scene, if the entry is one.
 * @property {Actor5e} actor
 * @property {number|null} distance  Distance from the caster in scene units (tokens only).
 * @property {boolean} outOfRange
 */

/**
 * The caster's token on the viewed scene.
 * @param {Actor5e} actor
 * @returns {Token|null}
 */
function _casterToken(actor) {
    if (!hasTokens() || !actor) return null;
    const own = actor.token?.object;
    if (own?.scene === canvas.scene) return own;
    return actor.getActiveTokens(false, false)[0] ?? null;
}

/**
 * The activity's range in the scene's units, or null when it has none to check (Self, Special, Any, no value).
 * @param {Activity} activity
 * @returns {number|null}
 */
function _rangeInSceneUnits(activity) {
    const { units, value } = activity?.range ?? {};
    if (units === "touch") return feetToSceneUnits(5);
    const distance = Number(value);
    if (!(units in (CONFIG.DND5E.movementUnits ?? {})) || !Number.isFinite(distance) || (distance <= 0)) return null;
    const feet = (units === "ft") ? distance : convertLength(distance, units, "ft");
    return Number.isFinite(feet) ? feetToSceneUnits(feet) : null;
}

/** @param {Actor5e} actor @returns {boolean} A player character or a player-owned NPC. */
function _isPartyLike(actor) {
    return Boolean(actor?.hasPlayerOwner) && ["character", "npc"].includes(actor.type);
}

/**
 * The actors of dnd5e's primary party, or without one the players' assigned characters.
 * @returns {Actor5e[]}
 */
function _partyActors() {
    const party = game.actors?.party;
    const members = party?.system?.members?.map?.(m => m.actor).filter(Boolean) ?? [];
    if (members.length) return members.filter(a => ["character", "npc"].includes(a.type));
    return game.users.filter(u => !u.isGM && u.character).map(u => u.character);
}

/**
 * Self and allies of the caster, sorted Self → player characters → player-owned NPCs, each group by name.
 * A caster without a player owner gets Self and the tokens of its own disposition (actors: Self only).
 * @param {Activity} activity
 * @returns {PickerEntry[]}
 */
export function pickerCandidates(activity) {
    const actor = activity?.actor;
    if (!actor) return [];
    const playerSide = actor.hasPlayerOwner;
    const groupOf = (a) => (a.type === "character" ? "pcs" : "npcs");
    const entries = [];

    if (hasTokens()) {
        const caster = _casterToken(actor);
        const range = caster ? _rangeInSceneUnits(activity) : null;
        for (const token of canvas.tokens.placeables) {
            const tokenActor = token.actor;
            if (!tokenActor || token.isPreview || (token.document.hidden && !game.user.isGM)) continue;
            if (!["character", "npc"].includes(tokenActor.type)) continue;
            const isSelf = caster ? (token === caster) : (tokenActor === actor);
            if (!isSelf) {
                if (playerSide && !_isPartyLike(tokenActor)) continue;
                if (!playerSide && (!caster || (token.document.disposition !== caster.document.disposition))) continue;
            }
            const distance = (caster && !isSelf) ? tokenDistance(caster, token) : null;
            entries.push({
                key: token.document.uuid,
                name: token.name,
                img: token.document.texture?.src || tokenActor.img,
                group: isSelf ? "self" : groupOf(tokenActor),
                token,
                actor: tokenActor,
                distance,
                outOfRange: (range !== null) && (distance !== null) && (distance > range + 1e-6)
            });
        }
    } else {
        const seen = new Set();
        const add = (a, group) => {
            if (!a || seen.has(a.uuid)) return;
            seen.add(a.uuid);
            entries.push({ key: a.uuid, name: a.name, img: a.img, group, token: null, actor: a, distance: null, outOfRange: false });
        };
        add(actor, "self");
        if (playerSide) for (const a of _partyActors()) add(a, groupOf(a));
    }

    const order = { self: 0, pcs: 1, npcs: 2 };
    return entries.sort((a, b) => (order[a.group] - order[b.group]) || a.name.localeCompare(b.name, game.i18n.lang));
}

/**
 * The target descriptor a chat card stores for an entry (`system.targets`).
 * @param {PickerEntry} entry
 * @returns {object}
 */
export function entryDescriptor(entry) {
    if (entry.token) {
        const [descriptor] = targetsField()?.getDescriptors?.([entry.token]) ?? [];
        if (descriptor) return descriptor;
    }
    const ac = entry.actor.statuses?.has("coverTotal") ? null : (entry.actor.system?.attributes?.ac?.value ?? null);
    return { actor: entry.actor.uuid, ac, img: entry.img, name: entry.name };
}

/**
 * Whether an entry is checked right now.
 * @param {PickerEntry} entry
 * @param {Map<string, object>} picked  Picked actor entries (scene without tokens).
 * @returns {boolean}
 */
export function isEntryChecked(entry, picked) {
    if (entry.token) return Boolean(entry.token.isTargeted && game.user.targets?.has(entry.token));
    return picked.has(entry.key);
}

/**
 * Check or uncheck an entry: targets the token, or notes the actor in `picked`.
 * @param {PickerEntry} entry
 * @param {boolean} checked
 * @param {Map<string, object>} picked
 */
export function setEntryChecked(entry, checked, picked) {
    if (entry.token) {
        entry.token.setTarget(checked, { releaseOthers: false });
        return;
    }
    if (checked) picked.set(entry.key, entryDescriptor(entry));
    else picked.delete(entry.key);
}

/**
 * The label of a group heading (Self has none).
 * @param {"pcs"|"npcs"} group
 * @param {boolean} playerSide
 * @returns {string}
 */
function _groupLabel(group, playerSide) {
    if (!playerSide) return game.i18n.localize("ND5T.NoTargetWarning.Picker.Allies");
    return game.i18n.localize(group === "pcs" ? "ND5T.NoTargetWarning.Picker.Characters" : "ND5T.NoTargetWarning.Picker.Companions");
}

/**
 * Build the picker list: one checkbox row per entry, with group headings when there is more than one group.
 * Checkboxes have no `name`, so the surrounding roll or usage form never submits them.
 * @param {PickerEntry[]} entries
 * @param {object} options
 * @param {boolean} options.playerSide  The caster has a player owner (group names "Characters" / "Companions").
 * @param {Map<string, object>} options.picked
 * @returns {HTMLElement}
 */
export function buildPickerList(entries, { playerSide, picked }) {
    const list = document.createElement("div");
    list.className = "nd5t-ntw-picker";
    list.style.setProperty("--nd5t-ntw-rows", String(VISIBLE_ROWS));
    // Headings only when there is more than one group; Self is always the first row and needs none
    const headings = new Set(entries.map(e => e.group)).size > 1;
    let lastGroup = null;
    for (const entry of entries) {
        if (headings && (entry.group !== lastGroup) && (entry.group !== "self")) {
            const heading = document.createElement("div");
            heading.className = "nd5t-ntw-picker-group";
            heading.textContent = _groupLabel(entry.group, playerSide);
            list.append(heading);
        }
        lastGroup = entry.group;
        const row = document.createElement("label");
        row.className = "nd5t-ntw-picker-row";
        row.classList.toggle("out-of-range", entry.outOfRange);
        row.dataset.key = entry.key;
        const box = document.createElement("input");
        box.type = "checkbox";
        box.dataset.key = entry.key;
        box.checked = isEntryChecked(entry, picked);
        const img = document.createElement("img");
        img.src = entry.img || "icons/svg/mystery-man.svg";
        img.alt = "";
        const name = document.createElement("span");
        name.className = "nd5t-ntw-picker-name";
        name.textContent = (entry.group === "self")
            ? game.i18n.format("ND5T.NoTargetWarning.Picker.SelfName", { name: entry.name })
            : entry.name;
        box.setAttribute("aria-label", name.textContent);
        row.append(box, img, name);
        if (entry.outOfRange) {
            const range = document.createElement("span");
            range.className = "nd5t-ntw-picker-range";
            const units = canvas.scene?.grid?.units ?? "";
            range.textContent = game.i18n.format("ND5T.NoTargetWarning.Picker.OutOfRange", {
                distance: `${Math.round(entry.distance)} ${units}`.trim()
            });
            row.append(range);
        }
        list.append(row);
    }
    return list;
}

/**
 * Bring the checkboxes of a picker list in line with the current targets.
 * @param {HTMLElement} list
 * @param {PickerEntry[]} entries
 * @param {Map<string, object>} picked
 */
export function syncPickerList(list, entries, picked) {
    const byKey = new Map(entries.map(e => [e.key, e]));
    for (const box of list.querySelectorAll("input[type=checkbox][data-key]")) {
        const entry = byKey.get(box.dataset.key);
        if (entry) box.checked = isEntryChecked(entry, picked);
    }
}

/**
 * The checked entries of a picker list (used by the question dialog, which doesn't target while it is open).
 * @param {HTMLElement} root
 * @param {PickerEntry[]} entries
 * @returns {PickerEntry[]}
 */
export function checkedEntries(root, entries) {
    const byKey = new Map(entries.map(e => [e.key, e]));
    return Array.from(root.querySelectorAll("input[type=checkbox][data-key]:checked"), box => byKey.get(box.dataset.key))
        .filter(Boolean);
}
