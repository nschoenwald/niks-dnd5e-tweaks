/**
 * Brutal Strike: The effect picker after the damage roll.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug } from "../../../context.js";
import { emitSocket } from "../../../utils/socket-router.js";
import { getResponsibleUser } from "../../../utils/responsible-user.js";
import { KINDS, KIND_KEY, KIND_TIER, _brutal, lastChoice } from "./rules.js";
import { _activity, applyChoice } from "./effects.js";

/**
 * Who picks the effect: the actor's player (its character first), or the active GM when none is online.
 * @param {Actor5e} actor
 * @returns {User|null}
 */
function _pickerUser(actor) {
    return getResponsibleUser(actor);
}

/**
 * Open the picker on the right client.
 * @param {Actor5e} actor
 * @param {string[]} targets  Token document UUIDs.
 */
export function requestPicker(actor, targets) {
    const user = _pickerUser(actor);
    const data = { actorUuid: actor.uuid, targets };
    if (!user || user.isSelf) {
        debug(`Brutal Strike | Opening the effect picker here for ${actor.name} (${targets.length} target(s))`);
        openPicker(data);
        return;
    }
    debug(`Brutal Strike | ${user.name} picks the effect for ${actor.name}`);
    emitSocket({ action: "brutalStrikePicker", userId: user.id, ...data }, { to: user });
}

/**
 * The label of an effect kind: the item's activity name, or ours.
 * @param {{item: Item5e}} feature
 * @param {string} kind
 * @returns {string}
 */
export function kindLabel(feature, kind) {
    return _activity(feature.item, kind)?.name || game.i18n.localize(`ND5T.BrutalStrike.${KIND_KEY[kind]}.Label`);
}

/**
 * The picker: one effect (two different ones at Improved Brutal Strike (2)).
 * @param {{actorUuid: string, targets: string[]}} data
 */
export async function openPicker({ actorUuid, targets = [] }) {
    try {
        const actor = fromUuidSync(actorUuid, { strict: false });
        const feature = _brutal(actor);
        if (!feature) {
            debug(`Brutal Strike | No effect picker: ${actor?.name ?? actorUuid} has no usable Brutal Strike`);
            return;
        }
        const kinds = KINDS.filter(k => feature.tier >= KIND_TIER[k]);
        const max = feature.tier >= 3 ? 2 : 1;
        const last = lastChoice.get(actor.uuid) ?? [];
        const inputType = max > 1 ? "checkbox" : "radio";
        const escape = foundry.utils.escapeHTML;
        const targetDocs = targets.map(uuid => fromUuidSync(uuid, { strict: false })).filter(Boolean);
        const targetNames = targetDocs.map(t => t.name).join(", ");

        const options = kinds.map((kind, i) => {
            const checked = last.length ? last.includes(kind) : ((max === 1) && (i === 0));
            return `<label class="nd5t-brutal-option">
                <input type="${inputType}" name="effect" value="${kind}"${checked ? " checked" : ""}>
                <span class="nd5t-brutal-text">
                    <strong>${escape(kindLabel(feature, kind))}</strong>
                    <span class="nd5t-brutal-hint">${escape(game.i18n.localize(`ND5T.BrutalStrike.${KIND_KEY[kind]}.Hint`))}</span>
                </span>
            </label>`;
        }).join("");
        const lead = game.i18n.localize(max > 1 ? "ND5T.BrutalStrike.PickTwo" : "ND5T.BrutalStrike.PickOne");
        const on = targetNames ? `<p class="nd5t-brutal-target">${escape(game.i18n.format("ND5T.BrutalStrike.Target", { target: targetNames }))}</p>` : "";
        const content = `<div class="nd5t-brutal-strike-picker"><p>${escape(lead)}</p>${on}${options}</div>`;

        const picked = await foundry.applications.api.DialogV2.wait({
            window: { title: `${feature.item.name}: ${actor.name}`, icon: "fa-solid fa-hammer-crash" },
            content,
            rejectClose: false,
            buttons: [
                {
                    action: "apply",
                    label: game.i18n.localize("ND5T.BrutalStrike.Apply"),
                    icon: "fa-solid fa-check",
                    default: true,
                    callback: (event, button) => Array.from(button.form.querySelectorAll('input[name="effect"]:checked'), i => i.value)
                },
                { action: "skip", label: game.i18n.localize("ND5T.BrutalStrike.Skip"), icon: "fa-solid fa-xmark" }
            ],
            render: (event, dialog) => {
                if (max < 2) return;
                const root = dialog.element ?? event?.target?.element;
                const inputs = Array.from(root?.querySelectorAll('input[name="effect"]') ?? []);
                const limit = () => {
                    const full = inputs.filter(i => i.checked).length >= max;
                    for (const i of inputs) i.disabled = full && !i.checked;
                };
                for (const i of inputs) i.addEventListener("change", limit);
                limit();
            }
        });
        debug(`Brutal Strike | Effect picker closed for ${actor.name}`, picked);
        if (!Array.isArray(picked) || !picked.length) return;
        const chosen = KINDS.filter(k => picked.includes(k) && kinds.includes(k)).slice(0, max);
        lastChoice.set(actor.uuid, chosen);
        await applyChoice(actor, feature, chosen, targetDocs);
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: the effect picker failed`, err);
    }
}

// ── Effects ───────────────────────────────────────────────────────────
