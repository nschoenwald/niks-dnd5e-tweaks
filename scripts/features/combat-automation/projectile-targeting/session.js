/**
 * Projectile Targeting: the picking session and the rolls.
 *
 * - Attacks ("fire"): each click makes the clicked token the user's only target, rolls the attack (dialog unless the
 *   personal setting or a modifier key skips it) and on a hit the damage (crit from that attack). Making the token
 *   the user's target is what dnd5e's hit check and the module's single-target features (conditions, Prone, Pack
 *   Tactics, Long Range…) read.
 * - Darts ("collect"): the clicks are gathered first (the darts strike at once), then each target in turn gets one
 *   damage card with one roll per dart, or one combined roll (One Damage Roll per Target).
 * - The user's targets from before are put back at the end. Every roll is linked to the usage card
 *   (`system.origin`) and carries `flags.niks-dnd5e-tweaks.projectile` (`card`, `run`, `index`, `attack`, `darts`).
 * - Progress is stored on the usage card (`flags.niks-dnd5e-tweaks.projectiles`), which shows it and a Continue
 *   button (`card.js`).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { coreApi } from "../../../core-integration.js";
import { tokenDistance } from "../../../utils/token-distance.js";
import { nounLabels, projectileCount, projectileRange, projectileSpec, rollingActivity, scaledActivity } from "./config.js";

/** Usage card ids with a running session. */
const _running = new Set();

/**
 * The caster's token on the viewed scene.
 * @param {Actor5e} actor
 * @returns {Token|null}
 */
export function casterToken(actor) {
    if (!actor || !canvas?.ready) return null;
    if (actor.isToken) {
        const token = actor.token?.object;
        return (token?.scene?.id === canvas.scene?.id) ? token : null;
    }
    const tokens = actor.getActiveTokens(false, false);
    return tokens.find(t => t.controlled) ?? tokens[0] ?? null;
}

/**
 * The stored progress of a usage card.
 * @param {ChatMessage} card
 * @returns {object|null}
 */
export function progressOf(card) {
    return card?.getFlag?.(MODULE_ID, "projectiles") ?? null;
}

/**
 * Whether a session for this card is running on this client.
 * @param {ChatMessage} card
 * @returns {boolean}
 */
export function isRunning(card) {
    return _running.has(card?.id);
}

/**
 * Everything needed to roll the projectiles of a usage card, or null when it can't be done here.
 * @param {ChatMessage} card
 * @param {Activity} [used]  The activity that was used (default: the card's).
 * @returns {{spec: object, activity: Activity, count: number, token: Token}|null}
 */
export function prepare(card, used) {
    const usedActivity = used ?? card?.getAssociatedActivity?.();
    const spec = projectileSpec(usedActivity?.item);
    if (!spec) return null;
    const scaled = scaledActivity(usedActivity, card);
    const activity = rollingActivity(scaled, spec);
    if (!activity) return null;
    const token = casterToken(activity.actor);
    if (!token || !coreApi()?.tokenPicking) return null;
    return { spec, activity, count: projectileCount(activity, spec), token };
}

/**
 * Start (or continue) picking for a usage card.
 * @param {ChatMessage} card
 * @param {object} prepared  From `prepare`.
 * @returns {Promise<void>}
 */
export async function runSession(card, { spec, activity, count, token }) {
    if (_running.has(card.id)) return;
    const stored = progressOf(card);
    const shots = Array.isArray(stored?.shots) ? [...stored.shots] : [];
    const fired = (spec.kind === "darts") ? 0 : shots.length;
    const remaining = count - fired;
    if (remaining <= 0) return;

    _running.add(card.id);
    const savedTargets = Array.from(game.user.targets, t => t.id);
    const run = foundry.utils.randomID();
    const showDialogs = getSetting("projectileRollDialogs") !== false;
    const noun = nounLabels(spec);
    const shotUuids = new Set(shots.map(s => s.token));
    const base = { count, kind: spec.kind, noun: spec.noun };
    let finalStatus = "stopped";
    try {
        await saveProgress(card, { ...base, shots, status: "running" });
        const picker = coreApi().tokenPicking.start({
            sourceToken: token,
            title: activity.item.name,
            img: activity.item.img,
            hint: game.i18n.format(spec.kind === "darts" ? "ND5T.ProjectileTargeting.HintDarts" : "ND5T.ProjectileTargeting.Hint", { noun: noun.one }),
            count: remaining,
            noun,
            range: projectileRange(activity),
            distinct: !!spec.distinct,
            mode: (spec.kind === "darts") ? "collect" : "fire",
            measure: tokenDistance,
            canPick: spec.distinct
                ? target => !shotUuids.has(target.document.uuid) || game.i18n.localize("NFT.TokenPicking.AlreadyPicked")
                : null,
            onPick: (spec.kind === "attack")
                ? (target, { index, event, picker: handle }) => fireAttack({ card, activity, target, index, fired, event, run, showDialogs, handle, shots })
                : null
        });
        if (!picker) return;
        const { status, picks } = await picker.finished;

        if (spec.kind === "darts") {
            if ((status !== "cancelled") && picks.length) {
                await rollDarts({ card, activity, picks, run, showDialogs, shots });
            }
            finalStatus = shots.length ? "complete" : "cancelled";
        } else {
            finalStatus = (shots.length >= count) ? "complete" : "stopped";
        }
        debug(`Projectile Targeting | ${activity.item.name}: ${status}, ${shots.length} of ${count}.`);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Projectile Targeting failed:", err);
    } finally {
        // Not running any more before the last save, so the card's re-render can offer Continue
        _running.delete(card.id);
        restoreTargets(savedTargets);
        await saveProgress(card, { ...base, shots, status: finalStatus }).catch(err => {
            console.error("Nik's DnD5e Tweaks | Projectile Targeting: saving progress failed:", err);
        });
    }
}

/**
 * Make one token the user's only target.
 * @param {Token} token
 */
function targetOnly(token) {
    canvas.tokens.setTargets([token.id], { mode: "replace" });
}

/**
 * Put back the targets from before the session (those still on the scene).
 * @param {string[]} ids
 */
function restoreTargets(ids) {
    if (!canvas?.ready) return;
    const present = ids.filter(id => canvas.tokens.get(id));
    canvas.tokens.setTargets(present, { mode: "replace" });
}

/**
 * Store the progress on the usage card (the caster authored it; the GM may also write).
 * @param {ChatMessage} card
 * @param {object} progress
 * @returns {Promise<void>}
 */
async function saveProgress(card, progress) {
    if (!card?.id || !game.messages.has(card.id) || !(card.isOwner || card.isAuthor)) return;
    await card.setFlag(MODULE_ID, "projectiles", progress);
}

/**
 * The newest chat message of a run with the given type and index.
 * @param {string} run
 * @param {string} type
 * @param {number} [index]
 * @returns {ChatMessage|null}
 */
function findRunMessage(run, type, index) {
    return game.messages.contents.findLast(m => {
        const flag = m.flags?.[MODULE_ID]?.projectile;
        return (flag?.run === run) && (m.type === type) && ((index === undefined) || (flag.index === index));
    }) ?? null;
}

/**
 * Whether an attack roll hit its single target. Unknown AC counts as a hit (the player decides at the tray).
 * @param {D20Roll} roll
 * @returns {boolean}
 */
function isHit(roll) {
    if (roll.isCritical) return true;
    if (roll.isFumble) return false;
    const target = roll.options?.target;
    return Number.isNumeric(target) ? (roll.total >= Number(target)) : true;
}

/**
 * Fire mode: one ray against the clicked token, then its damage on a hit.
 * @param {object} options
 * @returns {Promise<boolean>} false when the attack wasn't rolled (dialog closed).
 */
async function fireAttack({ card, activity, target, index, fired, event, run, showDialogs, handle, shots }) {
    const shot = fired + index;
    targetOnly(target);
    const flag = { card: card.id, run, index: shot };
    const rolls = await activity.rollAttack(
        { event },
        showDialogs ? {} : { configure: false },
        { data: { system: { origin: card.id }, flags: { [MODULE_ID]: { projectile: flag } } } }
    );
    if (!rolls?.length) return false;

    const roll = rolls[0];
    const hit = isHit(roll);
    handle.markPip(index, hit ? "hit" : "miss");
    shots.push({ token: target.document.uuid, name: target.name, result: hit ? "hit" : "miss" });
    await saveProgress(card, { ...progressOf(card), shots, status: "running" });
    if (!hit) return true;

    const attack = findRunMessage(run, "attack", shot);
    const { ability, ammunitionItem: ammunition, mode: attackMode } = attack?.system ?? {};
    const isCritical = !!roll.isCritical;
    const dialog = showDialogs ? {} : { configure: false };
    if (isCritical) dialog.options = { defaultButton: "critical" };
    await activity.rollDamage(
        { ability, ammunition, attackMode, isCritical },
        dialog,
        { data: { system: { origin: card.id }, flags: { [MODULE_ID]: { projectile: { ...flag, attack: attack?.id ?? null } } } } }
    );
    return true;
}

/**
 * Collect mode: one damage card per target, with one roll per dart (or a combined roll, see `index.js`).
 * @param {object} options
 * @returns {Promise<void>}
 */
async function rollDarts({ card, activity, picks, run, showDialogs, shots }) {
    const groups = new Map();
    for (const token of picks) groups.set(token, (groups.get(token) ?? 0) + 1);
    const aggregate = !!getSetting("projectileAggregateDamage");
    let index = 0;
    for (const [token, darts] of groups) {
        if (token.destroyed) continue;
        targetOnly(token);
        const flag = { card: card.id, run, index: index++, darts, aggregate };
        const rolls = await activity.rollDamage(
            {},
            showDialogs ? {} : { configure: false },
            { data: { system: { origin: card.id }, flags: { [MODULE_ID]: { projectile: flag } } } }
        );
        if (!rolls?.length) continue;
        shots.push({ token: token.document.uuid, name: token.name, result: "dart", darts });
    }
}
