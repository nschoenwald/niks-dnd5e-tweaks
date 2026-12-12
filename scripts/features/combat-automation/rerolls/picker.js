/**
 * Dice Rerolls: The dialog in which the dice are chosen.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID } from "../../../context.js";
import { suggestDice } from "./engine.js";
import { requestReroll } from "./gm.js";
import { getOffer } from "./rules.js";

/** The faces Foundry's icon font has a die for. */
const DIE_ICONS = new Set([4, 6, 8, 10, 12, 20]);

/**
 * The dice as checkboxes, grouped by where they come from.
 * @param {import("./engine.js").RerollDie[]} dice
 * @param {Set<string>} selected
 * @returns {string}
 */
export function buildDice(dice, selected) {
    const escape = foundry.utils.escapeHTML;
    const groups = Map.groupBy(dice, d => d.group);
    return Array.from(groups.values(), group => {
        const { source, type, faces } = group[0];
        const typeLabel = CONFIG.DND5E.damageTypes[type]?.label ?? CONFIG.DND5E.healingTypes[type]?.label ?? "";
        const heading = [source, typeLabel].filter(Boolean).join(", ");
        const icon = DIE_ICONS.has(faces) ? `fa-dice-d${faces}` : "fa-dice";
        const tiles = group.map(d => {
            const label = game.i18n.format(d.dropped ? "ND5T.Reroll.DieLabelDropped" : "ND5T.Reroll.DieLabel", {
                faces, value: d.value
            });
            return `<label class="nd5t-reroll-die${d.dropped ? " nd5t-dropped" : ""}" ${
                d.dropped ? `data-tooltip="${escape(label)}" ` : ""}aria-label="${escape(label)}">
                <input type="checkbox" name="dice" value="${d.key}"${selected.has(d.key) ? " checked" : ""}>
                <span>${d.value}</span>
            </label>`;
        }).join("");
        return `<fieldset class="nd5t-reroll-group">
            <legend><i class="fa-solid ${icon}" inert></i> ${escape(heading ? `${heading} (d${faces})` : `d${faces}`)}</legend>
            <div class="nd5t-reroll-dice">${tiles}</div>
        </fieldset>`;
    }).join("");
}

/**
 * Keep the selection within the limit: with one die, choosing another moves the choice; with more, the rest can't be
 * chosen until one is given up. Rerolling nothing isn't possible.
 * @param {HTMLElement} root
 * @param {number} max
 */
export function bindPicker(root, max) {
    const inputs = Array.from(root.querySelectorAll('input[name="dice"]'));
    const confirm = root.querySelector('button[data-action="reroll"]');
    const refresh = () => {
        const count = inputs.filter(i => i.checked).length;
        for (const input of inputs) input.disabled = (max > 1) && (count >= max) && !input.checked;
        if (confirm) confirm.disabled = !count;
    };
    for (const input of inputs) {
        input.addEventListener("change", () => {
            if ((max === 1) && input.checked) for (const other of inputs) other.checked = other === input;
            refresh();
        });
    }
    refresh();
}

/**
 * Let the user choose dice, then ask the GM's client for the reroll. Closing the dialog costs nothing.
 * @param {ChatMessage} message
 * @param {string} feature
 */
export async function openPicker(message, feature) {
    try {
        if (!game.users.activeGM) {
            ui.notifications.warn("ND5T.NoGMConnected", { localize: true });
            return;
        }
        const offer = getOffer(message, feature, game.user);
        if (typeof offer === "string") {
            ui.notifications.warn(offer, { localize: true });
            return;
        }
        const { rule, dice, max, info } = offer;
        const selected = rule.suggest ? suggestDice(dice, max) : new Set();
        const lead = feature === "manual" ? game.i18n.localize("ND5T.Reroll.ChooseAny")
            : (max === 1) ? game.i18n.localize("ND5T.Reroll.ChooseOne")
                : game.i18n.format("ND5T.Reroll.ChooseUpTo", { max });

        // As an element: Foundry cleans content passed as a string
        const content = document.createElement("div");
        content.className = "nd5t-reroll-picker";
        content.innerHTML = `<p>${lead}${info ? ` ${info}` : ""}</p>${buildDice(dice, selected)}`;

        const keys = await foundry.applications.api.DialogV2.wait({
            window: {
                title: game.i18n.format("ND5T.Reroll.Title", { feature: game.i18n.localize(rule.label) }),
                icon: rule.icon
            },
            classes: ["nd5t-reroll-dialog"],
            position: { width: 400 },
            content,
            rejectClose: false,
            buttons: [
                {
                    action: "reroll",
                    label: "ND5T.Reroll.Confirm",
                    icon: "fa-solid fa-dice",
                    default: true,
                    callback: (event, button) => Array.from(button.form.querySelectorAll('input[name="dice"]:checked'), i => i.value)
                },
                { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
            ],
            render: (event, dialog) => bindPicker(dialog.element, max)
        });
        if (!Array.isArray(keys) || !keys.length) return;
        requestReroll(message, feature, dice.filter(d => keys.includes(d.key)));
    } catch (err) {
        console.error(`${MODULE_ID} | Dice Rerolls: the picker failed`, err);
    }
}
