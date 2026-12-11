/**
 * No-Target Warning: spells and features used without an attack or damage roll (Bless, Aid, Hold Person, …).
 *
 * dnd5e stores the user's targets on the usage card when the activity is used (`Activity#use` builds
 * `messageConfig.data.system.targets` before the usage dialog opens). The card's targets decide the effect tray's
 * "Targeted" mode, which creatures a save request lists, and whether a player may apply effects at all
 * (`UsageMessageData#_prepareContext`: a recorded target the player owns). This part:
 *  - notes each warned usage in `dnd5e.preUseActivity` (usage config → state; the usage dialog gets the same config
 *    object as `app.config`). `dnd5e.preCreateUsageMessage` gets a new message config (`_createUsageMessage` merges
 *    the one from `use` into a fresh object), so the message config carries a string id instead (`USAGE_ID_KEY`),
 *    which that merge copies;
 *  - shows the box in the usage dialog (spell slot, consumption, …), with the target picker for activities aimed at
 *    friends, also when an effect meant for allies has only enemies targeted;
 *  - refreshes the card's targets in `dnd5e.preCreateUsageMessage`, just before the card is created;
 *  - when no dialog opens: asks first (wrapper on the activity's `use`, for "Ask before rolling" and a real click),
 *    or notifies once the card is about to be created (no target, or only enemies for an effect meant for allies).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import {
    allEnemies, cardTargets, cardTokens, checksEnemies, isActive, isWarnedUsage, offersPicker, sameTokens, sceneAllows,
    userTargetUuids, warnsEmpty
} from "./checks.js";
import { currentTargets, descriptorKey, unwatchDialog, watchDialog } from "./box.js";
import { askTargets } from "./confirm.js";

/** Activity types whose `use` is wrapped for the question. */
export const USAGE_TYPES = ["utility", "save", "check"];

/** Usage config → state. @type {WeakMap<object, object>} */
const _byUsage = new WeakMap();

/** Key of the usage id on the message config. A string, as `mergeObject` copies it (symbols and identity are lost). */
const USAGE_ID_KEY = "nd5tNoTargetWarningId";

/** Usage id → state, until the card is created. @type {Map<string, object>} */
const _byId = new Map();

/** Entries of usages that never reached a card (cancelled dialog, failed consumption) are dropped after this. */
const STALE_MS = 60 * 60 * 1000;

/** Drop entries of usages that never created a card. */
function _pruneStale() {
    const cutoff = Date.now() - STALE_MS;
    for (const [id, state] of _byId) if (state.createdAt < cutoff) _byId.delete(id);
}

/**
 * dnd5e.preUseActivity: note a warned usage.
 * @param {Activity} activity
 * @param {object} usageConfig
 * @param {object} dialogConfig
 * @param {object} messageConfig
 */
export function onPreUseActivity(activity, usageConfig, dialogConfig, messageConfig) {
    try {
        if (!isActive() || !isWarnedUsage(activity) || !messageConfig) return;
        // Actor-only targets (passed in, e.g. picked in the question) never count as the user's
        const card = cardTargets(messageConfig).map(descriptorKey);
        const state = {
            kind: "usage",
            activity,
            message: messageConfig,
            fromUser: sameTokens(card, userTargetUuids()),
            picker: offersPicker(activity, "usage") && !isMidiActive(),
            emptyWarning: warnsEmpty("usage"),
            enemyCheck: checksEnemies(activity, "usage"),
            picked: new Map(),
            entries: null,
            pickerShown: false,
            // Answered the question already (see `wrapUse`)
            confirmed: Boolean(usageConfig?.nd5tTargetsConfirmed),
            dialogOpened: false,
            createdAt: Date.now()
        };
        if (usageConfig) _byUsage.set(usageConfig, state);
        _pruneStale();
        const id = foundry.utils.randomID();
        messageConfig[USAGE_ID_KEY] = id;
        _byId.set(id, state);
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: noting the usage failed`, err);
    }
}

/**
 * renderActivityUsageDialog: show the box.
 * @param {ActivityUsageDialog} app
 */
export function onRenderUsageDialog(app) {
    try {
        const state = _byUsage.get(app.config);
        if (state) watchDialog(app, state);
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: usage dialog warning failed`, err);
    }
}

/**
 * closeActivityUsageDialog: stop watching the dialog.
 * @param {ActivityUsageDialog} app
 */
export function onCloseUsageDialog(app) {
    unwatchDialog(app);
}

/**
 * dnd5e.preCreateUsageMessage: put the current (or picked) targets on the card; without a dialog, notify when it has
 * no targets or (effects meant for allies) only enemies.
 * @param {Activity} activity
 * @param {object} messageConfig
 */
export function onPreCreateUsageMessage(activity, messageConfig) {
    try {
        const id = messageConfig?.[USAGE_ID_KEY];
        const state = id ? _byId.get(id) : null;
        if (!state) return;
        _byId.delete(id);
        if (!isMidiActive()) {
            const current = currentTargets(state);
            const card = cardTargets(messageConfig);
            if (current && !sameTokens(card.map(descriptorKey), current.map(descriptorKey))) {
                foundry.utils.setProperty(messageConfig, "data.system.targets", current);
                debug(`No-Target Warning | ${activity.item?.name}: card targets ${current.map(t => t.name).join(", ") || "none"}`);
            }
        }
        if (state.dialogOpened || state.confirmed || (getSetting("noTargetWarningSkipped") === "none")) return;
        const item = activity.item?.name ?? "";
        if (!cardTargets(messageConfig).length) {
            if (state.emptyWarning && sceneAllows()) ui.notifications.warn(game.i18n.format("ND5T.NoTargetWarning.NotifyUse", { item }));
        } else if (state.enemyCheck && allEnemies(activity, cardTokens(messageConfig))) {
            ui.notifications.warn(game.i18n.format("ND5T.NoTargetWarning.NotifyEnemyUse", { item }));
        }
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: updating the card targets failed`, err);
    }
}

/**
 * Whether `use` will skip the usage dialog (same rule as `Activity#use`).
 * @param {Activity} activity
 * @param {object} usage
 * @param {object} dialog
 * @returns {boolean}
 */
function _skipsDialog(activity, usage, dialog) {
    if (dialog?.configure === false) return true;
    return !activity._requiresConfigurationDialog(activity._prepareUsageConfig(usage ?? {}));
}

/**
 * Should the question be asked before this usage, and why?
 * @param {Activity} activity
 * @param {object} usage
 * @param {object} dialog
 * @returns {"empty"|"enemies"|null}  No target, only enemies targeted, or no question.
 */
function _shouldAsk(activity, usage, dialog) {
    if (!isActive() || isMidiActive() || (getSetting("noTargetWarningSkipped") !== "confirm")) return null;
    if (!usage?.event?.isTrusted || !isWarnedUsage(activity)) return null;
    if (!activity.item?.isEmbedded || !activity.item.isOwner || !activity.canUse) return null;
    const targets = Array.from(game.user.targets ?? [], t => t.document);
    let reason;
    if (!targets.length) reason = (warnsEmpty("usage") && sceneAllows()) ? "empty" : null;
    else reason = (checksEnemies(activity, "usage") && allEnemies(activity, targets)) ? "enemies" : null;
    if (!reason) return null;
    return _skipsDialog(activity, usage, dialog) ? reason : null;
}

/**
 * MIXED wrapper on `use` of utility, save and check activities: when no dialog will open and nothing is targeted (or
 * only enemies, for effects meant for allies), ask first (hooks can't wait for a dialog). Cancel returns nothing, like a closed usage dialog.
 * @this {Activity}
 * @param {Function} wrapped
 * @param {object} [usage]
 * @param {object} [dialog]
 * @param {object} [message]
 * @returns {Promise<object|void>}
 */
export async function wrapUse(wrapped, usage = {}, dialog = {}, message = {}) {
    let ask = null;
    try {
        ask = _shouldAsk(this, usage, dialog);
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: checking the usage failed`, err);
    }
    if (!ask) return wrapped(usage, dialog, message);

    let answer;
    try {
        const enemies = ask === "enemies";
        answer = await askTargets(this, { picker: enemies || offersPicker(this, "usage"), verb: "use", enemies });
    } catch (err) {
        console.error(`${MODULE_ID} | No-Target Warning: the question failed`, err);
        return wrapped(usage, dialog, message);
    }
    if (!answer) {
        debug(`No-Target Warning | ${this.item?.name}: use cancelled, no target`);
        return;
    }
    const nextUsage = { ...usage, nd5tTargetsConfirmed: true };
    const nextMessage = answer.targets.length
        ? foundry.utils.mergeObject(message ?? {}, { data: { system: { targets: answer.targets } } }, { inplace: false })
        : message;
    return wrapped(nextUsage, dialog, nextMessage);
}
