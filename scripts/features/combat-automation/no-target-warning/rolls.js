/**
 * No-Target Warning: attack and damage / healing rolls.
 *
 * dnd5e reads the user's targets before the roll dialog opens: `AttackActivity#rollAttack` takes the AC of a single
 * target as the hit check (`config.target` → `roll.options.target`) and both attack and damage rolls store the targets
 * in the chat card (`message.data.system.targets`). This part:
 *  - shows the box (`box.js`) in the attack and damage / healing dialogs while the roll has no target, or while a
 *    healing roll has only enemies targeted; healing rolls get the target picker;
 *  - after the dialog (`dnd5e.post{Attack,Damage}RollConfiguration`), replaces the card's targets and the hit check
 *    with the user's current targets (or the actors picked on a scene without tokens), when the captured ones came
 *    from the user and they changed since;
 *  - when the dialog is skipped, shows a notification or asks (wrapper on `BasicRoll.buildConfigure`, since hooks
 *    can't wait for a dialog), for no target or a healing roll aimed only at enemies. The question only appears for
 *    rolls the user started with a click.
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import {
    allEnemies, cardTargets, cardTokens, checksEnemies, isActive, isDeliberatelyUntargeted, offersPicker, rollKind, sameTokens,
    sceneAllows, userTargetUuids, warnsEmpty
} from "./checks.js";
import { currentTargets, descriptorKey, unwatchDialog, watchDialog } from "./box.js";
import { askTargets } from "./confirm.js";

/**
 * Per roll (keyed by its message config object, which `postRollConfiguration` receives too): its state.
 * @type {WeakMap<object, object>}
 */
const _states = new WeakMap();

/**
 * The state of a roll, created when its dialog first renders.
 * @param {RollConfigurationDialog} app
 * @param {"attack"|"damage"|"healing"} kind
 * @returns {object}
 */
function _stateFor(app, kind) {
    const message = app.message;
    let state = message ? _states.get(message) : null;
    if (state) return state;
    // Actor-only targets (passed in, e.g. picked in the question) never count as the user's
    const card = cardTargets(message).map(descriptorKey);
    state = {
        kind,
        activity: app.config?.subject,
        message,
        // Targets passed in by the caller (heal / damage button of a card, Auto-Roll Attack Damage) are kept
        fromUser: sameTokens(card, userTargetUuids()),
        openedTarget: app.config?.target,
        picker: offersPicker(app.config?.subject, kind) && !isMidiActive(),
        emptyWarning: warnsEmpty(kind),
        enemyCheck: checksEnemies(app.config?.subject, kind),
        picked: new Map(),
        entries: null,
        pickerShown: false
    };
    if (message) _states.set(message, state);
    return state;
}

/**
 * renderRollConfigurationDialog: show the box in attack and damage / healing dialogs.
 * @param {RollConfigurationDialog} app
 */
export function onRenderRollDialog(app) {
    try {
        if (!isActive() || isDeliberatelyUntargeted(app.message)) return;
        const kind = rollKind(app.config);
        if (!kind) return;
        watchDialog(app, _stateFor(app, kind));
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: dialog warning failed`, err);
    }
}

/**
 * closeRollConfigurationDialog: stop watching the dialog.
 * @param {RollConfigurationDialog} app
 */
export function onCloseRollDialog(app) {
    unwatchDialog(app);
}

/**
 * dnd5e.postAttackRollConfiguration / dnd5e.postDamageRollConfiguration: when the targets captured before the dialog
 * were the user's and the user targeted (or picked) differently while it was open, use the current ones.
 * @param {BasicRoll[]} rolls
 * @param {object} config
 * @param {object} dialog
 * @param {object} message
 */
export function onPostRollConfiguration(rolls, config, dialog, message) {
    try {
        const state = message ? _states.get(message) : null;
        if (!state || isMidiActive() || !rolls?.length) return;
        const current = currentTargets(state);
        if (!current) return;
        const card = cardTargets(message);
        if (sameTokens(card.map(descriptorKey), current.map(descriptorKey))) return;
        foundry.utils.setProperty(message, "data.system.targets", current);

        // The hit check, unless the caller set its own target (then it differs from what the dialog opened with)
        if ((config.hookNames ?? []).includes("attack") && (config.target === state.openedTarget)) {
            const ac = (current.length === 1) ? (current[0].ac ?? undefined) : undefined;
            config.target = ac;
            for (const roll of rolls) {
                for (const options of [roll.options, roll.d20?.options]) {
                    if (!options) continue;
                    if (ac === undefined) delete options.target;
                    else options.target = ac;
                }
            }
        }
        debug(`No-Target Warning | Targets updated after the dialog: ${current.map(t => t.name).join(", ") || "none"}`);
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: updating the targets failed`, err);
    }
}

/**
 * Wrapper on BasicRoll.buildConfigure (static): after a roll whose dialog was skipped, warn when it has no target, or
 * when it is healing aimed only at enemies. Returning no rolls is dnd5e's own "dialog cancelled" result.
 * @param {Function} wrapped
 * @param {object} config
 * @param {object} dialog
 * @param {object} message
 * @returns {Promise<BasicRoll[]>}
 */
export async function wrapBuildConfigure(wrapped, config = {}, dialog = {}, message = {}) {
    const rolls = await wrapped(config, dialog, message);
    try {
        if (!rolls?.length || (dialog?.configure !== false) || !isActive()) return rolls;
        const kind = rollKind(config);
        if (!kind || isDeliberatelyUntargeted(message)) return rolls;
        const activity = config.subject;
        const enemies = cardTargets(message).length > 0;
        if (enemies ? !(checksEnemies(activity, kind) && allEnemies(activity, cardTokens(message)))
            : !(warnsEmpty(kind) && sceneAllows())) return rolls;
        const mode = getSetting("noTargetWarningSkipped");
        if (mode === "none") return rolls;
        // Only rolls the user started with a click get the question; automation and midi get the notification
        if ((mode === "confirm") && config.event?.isTrusted && !isMidiActive()) {
            const answer = await askTargets(activity, { picker: enemies || offersPicker(activity, kind), verb: "roll", enemies });
            if (!answer) {
                debug(`No-Target Warning | ${activity?.item?.name}: roll cancelled, ${enemies ? "only enemies targeted" : "no target"}`);
                return [];
            }
            if (answer.targets.length) foundry.utils.setProperty(message, "data.system.targets", answer.targets);
            return rolls;
        }
        ui.notifications.warn(game.i18n.format(enemies ? "ND5T.NoTargetWarning.NotifyEnemy" : "ND5T.NoTargetWarning.Notify",
            { item: activity?.item?.name ?? "" }));
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: skipped-dialog warning failed`, err);
    }
    return rolls;
}
