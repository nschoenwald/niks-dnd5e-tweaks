/**
 * No-Target Warning: the question shown instead of the warning when the roll or usage dialog is skipped and the user
 * chose "Ask before rolling". For healing and activities aimed at friends it lists Self and allies to pick from.
 */
import { buildPickerList, checkedEntries, entryDescriptor, pickerCandidates } from "./picker.js";

/**
 * Ask what to do about a roll or usage without a target.
 * @param {Activity} activity
 * @param {object} options
 * @param {boolean} options.picker   Offer Self and allies.
 * @param {"roll"|"use"} options.verb
 * @returns {Promise<{targets: object[]}|null>}  The targets to use (empty: go ahead without one), or null to cancel.
 */
export async function askTargets(activity, { picker, verb }) {
    const lang = "ND5T.NoTargetWarning";
    const item = foundry.utils.escapeHTML(activity?.item?.name ?? "");
    const entries = picker ? pickerCandidates(activity) : [];
    const listed = entries.length > 0;

    const content = document.createElement("div");
    content.className = "nd5t-ntw-question";
    const text = document.createElement("p");
    const key = listed ? "ConfirmContentPicker" : ((verb === "use") ? "ConfirmContentUse" : "ConfirmContent");
    text.innerHTML = game.i18n.format(`${lang}.${key}`, { item });
    content.append(text);
    if (listed) content.append(buildPickerList(entries, { playerSide: Boolean(activity.actor?.hasPlayerOwner), picked: new Map() }));

    const anyway = {
        action: "anyway",
        label: game.i18n.localize((verb === "use") ? `${lang}.UseAnyway` : `${lang}.RollAnyway`),
        icon: "fa-solid fa-dice-d20",
        default: !listed
    };
    const buttons = [anyway, { action: "cancel", label: game.i18n.localize("Cancel"), icon: "fa-solid fa-xmark" }];
    if (listed) buttons.unshift({
        action: "targets",
        label: game.i18n.localize((verb === "use") ? `${lang}.UseWithTargets` : `${lang}.RollWithTargets`),
        icon: "fa-solid fa-crosshairs",
        default: true,
        callback: (event, button) => checkedEntries(button.form, entries)
    });

    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: game.i18n.localize(`${lang}.ConfirmTitle`), icon: "fa-solid fa-crosshairs" },
        classes: ["nd5t-ntw-question-dialog"],
        content,
        buttons,
        rejectClose: false,
        render: (event, dialog) => {
            // "With these targets" only once something is checked
            const form = dialog.element?.querySelector("form");
            const button = dialog.element?.querySelector('button[data-action="targets"]');
            if (!form || !button) return;
            const sync = () => { button.disabled = !form.querySelector(".nd5t-ntw-picker input[type=checkbox]:checked"); };
            form.addEventListener("change", sync);
            sync();
        }
    });

    if (Array.isArray(result)) {
        // Target the picked tokens too, so the canvas shows what the card records
        for (const entry of result) entry.token?.setTarget(true, { releaseOthers: false });
        return { targets: result.map(entryDescriptor) };
    }
    if (result === "anyway") return { targets: [] };
    return null;
}
