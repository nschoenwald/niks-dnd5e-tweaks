/**
 * No-Target Warning: the box at the top of attack, damage / healing and usage dialogs, shared by `rolls.js` and
 * `usage.js`. It warns while the roll or usage has no target, or while healing or an effect meant for allies has only
 * enemies targeted (a target left over from an attack), and, for healing and activities aimed at friends, offers
 * the target picker. Checking someone in the picker while only enemies are targeted untargets the enemies. Once the picker is shown it stays until the dialog closes, so several targets can be checked;
 * it then reads "Targets: 2 of 3" instead of warning.
 */
import { isMidiActive } from "../../../utils/module-compat.js";
import { hasTokens, isActive, releaseEnemyTargets, sceneAllows, targetCount, targetsAreEnemies, targetsField } from "./checks.js";
import { buildPickerList, pickerCandidates, setEntryChecked, syncPickerList } from "./picker.js";

const BOX_CLASS = "nd5t-no-target-banner";

/**
 * Open dialogs this feature watches, with the state of their roll or usage.
 * @type {Map<Application, object>}
 */
const _open = new Map();

/**
 * Start watching a dialog (or refresh it on a re-render).
 * @param {Application} app
 * @param {object} state
 */
export function watchDialog(app, state) {
    _open.set(app, state);
    state.dialogOpened = true;
    updateBox(app, state);
}

/** @param {Application} app */
export function unwatchDialog(app) {
    _open.delete(app);
}

/**
 * targetToken: update the box of open dialogs when the user's targets change.
 * @param {User} user
 */
export function onTargetToken(user) {
    if (!_open.size || (user !== game.user)) return;
    for (const [app, state] of _open) {
        if (app.rendered) updateBox(app, state);
        else _open.delete(app);
    }
}

/**
 * The box's text.
 * @param {object} state
 * @param {number} count
 * @param {boolean} warning
 * @param {boolean} enemies  Only enemies are targeted.
 * @returns {string}
 */
function _text(state, count, warning, enemies) {
    const lang = "ND5T.NoTargetWarning";
    if (enemies) return game.i18n.localize(state.picker ? `${lang}.DialogEnemyPicker` : `${lang}.DialogEnemy`);
    if (state.picker && !warning) {
        const max = Number(state.activity?.target?.affects?.count);
        return (Number.isInteger(max) && (max > 0))
            ? game.i18n.format(`${lang}.Picker.CountOf`, { count, max })
            : game.i18n.format(`${lang}.Picker.Count`, { count });
    }
    if (state.picker) return game.i18n.localize(hasTokens() ? `${lang}.DialogPicker` : `${lang}.DialogPickerActors`);
    if (isMidiActive()) return game.i18n.localize(`${lang}.DialogMidi`);
    return game.i18n.localize((state.kind === "usage") ? `${lang}.DialogUse` : `${lang}.Dialog`);
}

/**
 * Show, update or remove the box of a dialog.
 * @param {Application} app
 * @param {object} state
 */
export function updateBox(app, state) {
    const content = app.element?.querySelector(".window-content");
    if (!content) return;
    let box = content.querySelector(`:scope > .${BOX_CLASS}`);
    if (!isActive()) {
        box?.remove();
        return;
    }

    // The picker's entries are collected once, when it is first needed. The scene setting (`warn`) only concerns
    // missing targets: enemies are only targeted on scenes with tokens.
    const count = targetCount(state);
    const enemies = targetsAreEnemies(state);
    const needed = enemies || (count === 0);
    if (state.picker && !state.entries && needed) state.entries = pickerCandidates(state.activity);
    const picker = state.picker && (state.entries?.length > 0);
    const warn = (state.emptyWarning !== false) && sceneAllows();
    const show = enemies || (picker ? (state.pickerShown || needed) : (warn && (count === 0)));
    if (!show) {
        box?.remove();
        return;
    }
    if (picker) state.pickerShown = true;

    if (!box) {
        box = document.createElement("div");
        box.className = BOX_CLASS;
        box.setAttribute("role", "status");
        box.innerHTML = '<div class="nd5t-ntw-line"><i class="fa-solid fa-crosshairs" inert></i><span></span></div>';
        content.prepend(box);
    }
    const warning = enemies || (warn && (count === 0));
    box.classList.toggle("neutral", !warning);
    box.querySelector(".nd5t-ntw-line > span").textContent = _text({ ...state, picker }, count, warning, enemies);

    if (!picker) {
        box.querySelector(".nd5t-ntw-picker")?.remove();
        return;
    }
    let list = box.querySelector(".nd5t-ntw-picker");
    if (!list) {
        list = buildPickerList(state.entries, { playerSide: Boolean(state.activity?.actor?.hasPlayerOwner), picked: state.picked });
        // The dialog's form submits (and re-renders) on change: keep the picker's own changes to itself
        list.addEventListener("input", event => event.stopPropagation());
        list.addEventListener("change", (event) => {
            event.stopPropagation();
            const key = event.target?.dataset?.key;
            const entry = state.entries.find(e => e.key === key);
            if (!entry) return;
            // Targets picked here are the user's: the roll or card uses them even if it came with its own (none)
            state.fromUser = true;
            // Someone picked instead of the enemy left over from an attack
            if (event.target.checked && entry.token && targetsAreEnemies(state)) releaseEnemyTargets(state.activity);
            setEntryChecked(entry, event.target.checked, state.picked);
            if (!entry.token) updateBox(app, state);
        });
        box.append(list);
    } else syncPickerList(list, state.entries, state.picked);
}

/**
 * The targets the roll's or usage's chat card should record now, or null to leave the captured ones: the actors
 * picked on a scene without tokens, else the user's current targets when the captured ones were the user's.
 * @param {object} state
 * @returns {object[]|null}
 */
export function currentTargets(state) {
    if (state.picked?.size) return Array.from(state.picked.values());
    if (!state.fromUser) return null;
    return targetsField()?.getDescriptors?.() ?? null;
}

/**
 * Key of a target descriptor, to compare target lists.
 * @param {object} descriptor
 * @returns {string}
 */
export function descriptorKey(descriptor) {
    return descriptor?.token || descriptor?.actor || "";
}
