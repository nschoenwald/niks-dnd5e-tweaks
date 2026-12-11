/**
 * No-Target Warning: the question shown instead of the warning when the roll or usage dialog is skipped and the user
 * chose "Ask before rolling". For healing and activities aimed at friends it lists Self and allies to pick from. Also
 * asked when healing or an effect meant for allies has only enemies targeted: picking someone untargets the enemies.
 */
import { releaseEnemyTargets } from "./checks.js";
import { buildPickerList, checkedEntries, entryDescriptor, pickerCandidates } from "./picker.js";

/**
 * Ask what to do about a roll or usage without a target, or with only enemies targeted.
 * @param {Activity} activity
 * @param {object} options
 * @param {boolean} options.picker   Offer Self and allies.
 * @param {"roll"|"use"} options.verb
 * @param {boolean} [options.enemies]  Only enemies are targeted (instead of nothing).
 * @returns {Promise<{targets: object[]}|null>}  The targets to use (empty: go ahead with the current ones), or null to
 *                                               cancel.
 */
export async function askTargets(activity, { picker, verb, enemies = false }) {
    const lang = "ND5T.NoTargetWarning";
    const item = foundry.utils.escapeHTML(activity?.item?.name ?? "");
    const entries = picker ? pickerCandidates(activity) : [];
    const listed = entries.length > 0;

    const content = document.createElement("div");
    content.className = "nd5t-ntw-question";
    const text = document.createElement("p");
    const use = verb === "use";
    const key = enemies
        ? (listed ? "ConfirmContentEnemyPicker" : (use ? "ConfirmContentEnemyUse" : "ConfirmContentEnemy"))
        : (listed ? "ConfirmContentPicker" : (use ? "ConfirmContentUse" : "ConfirmContent"));
    text.innerHTML = game.i18n.format(`${lang}.${key}`, { item });
    content.append(text);
    if (listed) content.append(buildPickerList(entries, { playerSide: Boolean(activity.actor?.hasPlayerOwner), picked: new Map() }));

    const anyway = {
        action: "anyway",
        label: game.i18n.localize(use ? `${lang}.UseAnyway` : `${lang}.RollAnyway`),
        icon: "fa-solid fa-dice-d20",
        default: !listed
    };
    const buttons = [anyway, { action: "cancel", label: game.i18n.localize("Cancel"), icon: "fa-solid fa-xmark" }];
    if (listed) buttons.unshift({
        action: "targets",
        label: game.i18n.localize(use ? `${lang}.UseWithTargets` : `${lang}.RollWithTargets`),
        icon: "fa-solid fa-crosshairs",
        default: true,
        callback: (event, button) => checkedEntries(button.form, entries)
    });

    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: game.i18n.localize(enemies ? `${lang}.ConfirmTitleEnemy` : `${lang}.ConfirmTitle`), icon: "fa-solid fa-crosshairs" },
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
        // Target the picked tokens too, so the canvas shows what the card records, instead of the enemies
        if (enemies) releaseEnemyTargets(activity);
        for (const entry of result) entry.token?.setTarget(true, { releaseOthers: false });
        return { targets: result.map(entryDescriptor) };
    }
    if (result === "anyway") return { targets: [] };
    return null;
}
