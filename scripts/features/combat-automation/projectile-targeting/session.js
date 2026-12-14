/**
 * Projectile Targeting: the picking session and the rolls.
 *
 * - Attacks ("fire"): each click rolls the attack against the clicked token (dialog unless the personal setting or
 *   a modifier key skips it) and on a hit the damage (crit from that attack). The user's own targets are never
 *   changed (other users and Smart Target would show every ray's target): the token goes into the roll as dnd5e's
 *   hit check (`config.target` = its AC) and the card's targets, and `withAttackTargets` hands it to the module's
 *   single-target rules (conditions, Prone, Pack Tactics, Long Range…).
 * - Darts ("collect"): the clicks are gathered first (the darts strike at once), then each target in turn gets one
 *   damage card with one roll per dart, or one combined roll (One Damage Roll per Target).
 * - Landing (`spec.land`, Steel Wind Strike): its attack rolls show the animation modules no target (Boss Loot FX's
 *   own Steel Wind Strike macro would fade the caster out and ask for a teleport after every strike); once the strikes
 *   end, `landing.js` lets the caster pick a spot within `land` feet of a struck creature. Done once per card
 *   (`landed` in the progress), also when continued later.
 * - Leaps (`spec.leap`, Chromatic Orb): one orb at a time, the next one only after a match on the damage dice (`leap.js`).
 * - Every roll is linked to the usage card
 *   (`system.origin`) and carries `flags.niks-dnd5e-tweaks.projectile` (`card`, `run`, `index`, `attack`, `darts`).
 * - Progress is stored on the usage card (`flags.niks-dnd5e-tweaks.projectiles`), which shows it and a Continue
 *   button (`card.js`).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { coreApi } from "../../../core-integration.js";
import { tokenDistance } from "../../../utils/token-distance.js";
import { withAttackTargets } from "../../../utils/attack-context.js";
import { allySide } from "../../../utils/allies.js";
import { pickLanding } from "./landing.js";
import { nextStep, runLeaps } from "./leap.js";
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
 * @param {object} prepared  From `prepare`, plus `initialTarget` (the token targeted before casting) on the first run.
 * @returns {Promise<void>}
 */
export async function runSession(card, { spec, activity, count, token, initialTarget = null }) {
    if (_running.has(card.id)) return;
    const stored = progressOf(card);
    const shots = Array.isArray(stored?.shots) ? [...stored.shots] : [];
    // Darts count per dart: a target struck by two darts is one shot entry with `darts: 2`
    const dartsUsed = () => shots.reduce((sum, s) => sum + (s.darts ?? 1), 0);
    const fired = (spec.kind === "darts") ? dartsUsed() : shots.length;
    const remaining = count - fired;
    if ((remaining <= 0) || (spec.leap && !nextStep(card, shots, count))) return;

    _running.add(card.id);
    const run = foundry.utils.randomID();
    const showDialogs = getSetting("projectileRollDialogs") !== false;
    const noun = nounLabels(spec);
    const shotUuids = new Set(shots.map(s => s.token));
    const base = { count, kind: spec.kind, noun: spec.noun, ...(stored?.landed ? { landed: true } : {}), ...(spec.leap ? { leap: true } : {}) };
    let finalStatus = "stopped";
    try {
        await saveProgress(card, { ...base, shots, status: "running" });
        if (spec.leap) {
            finalStatus = await runLeaps({
                card, spec, activity, count, token, initialTarget, shots,
                prefer: likelyTargetTest(token),
                fire: (target, { event, picker: handle }, { damageType, from }) => fireAttack({
                    card, activity, target, index: 0, fired: shots.length, event, run, showDialogs, handle, shots, damageType, from
                })
            });
            debug(`Projectile Targeting | ${activity.item.name}: ${finalStatus}, ${shots.length} of up to ${count}.`);
            return;
        }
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
            cursorHint: game.i18n.localize("ND5T.ProjectileTargeting.CursorHint"),
            prefer: likelyTargetTest(token),
            minimize: [activity.actor?.sheet, activity.item?.sheet],
            // Only on the first run (not when continuing from the chat card)
            initialPicks: (initialTarget && !shots.length) ? [initialTarget] : [],
            canPick: spec.distinct
                ? target => !shotUuids.has(target.document.uuid) || game.i18n.localize("NFT.TokenPicking.AlreadyPicked")
                : null,
            // Rays and beams can also be fired without a target (attack without a hit check, then damage)
            onSkip: (spec.kind === "attack")
                ? (index, { event, picker: handle }) => fireAttack({ card, activity, target: null, index, fired, event, run, showDialogs, handle, shots, quiet: !!spec.land })
                : null,
            skipLabel: game.i18n.localize("ND5T.ProjectileTargeting.NoTarget"),
            skipIcon: "fa-dice-d20",
            onPick: (spec.kind === "attack")
                ? (target, { index, event, picker: handle }) => fireAttack({ card, activity, target, index, fired, event, run, showDialogs, handle, shots, quiet: !!spec.land })
                : null
        });
        if (!picker) return;
        const { status, picks } = await picker.finished;

        if (spec.kind === "darts") {
            if ((status !== "cancelled") && picks.length) {
                await rollDarts({ card, activity, picks, run, showDialogs, shots });
            }
            // Darts whose damage roll was closed (or whose target vanished) stay available for Continue
            const used = dartsUsed();
            finalStatus = (used >= count) ? "complete" : (shots.length ? "stopped" : "cancelled");
        } else {
            finalStatus = (shots.length >= count) ? "complete" : "stopped";
            if (spec.land && !base.landed) {
                const struck = [...new Set(shots.map(s => s.token).filter(Boolean))]
                    .map(uuid => fromUuidSync(uuid)?.object).filter(Boolean);
                if (struck.length && await pickLanding({ token, item: activity.item, struck, within: spec.land })) base.landed = true;
            }
        }
        debug(`Projectile Targeting | ${activity.item.name}: ${status}, ${shots.length} of ${count}.`);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Projectile Targeting failed:", err);
    } finally {
        // Not running any more before the last save, so the card's re-render can offer Continue
        _running.delete(card.id);
        await saveProgress(card, { ...base, shots, status: finalStatus }).catch(err => {
            console.error("Nik's DnD5e Tweaks | Projectile Targeting: saving progress failed:", err);
        });
    }
}

/**
 * Which creatures the picking mode marks as likely targets: the caster's enemies. Allies, neutral creatures (for a
 * caster with a side) and creatures at 0 HP or dead can still be clicked; the cursor says why they aren't marked.
 * Player characters and player-owned actors count as friendly whatever their token's disposition (`allySide`).
 * @param {Token} caster
 * @returns {(token: Token) => true|string}
 */
function likelyTargetTest(caster) {
    const { FRIENDLY, NEUTRAL, HOSTILE, SECRET } = CONST.TOKEN_DISPOSITIONS;
    const side = allySide(caster.document);
    return token => {
        const actor = token.actor;
        if (actor && isDown(actor)) {
            return game.i18n.localize("ND5T.ProjectileTargeting.NoteDown");
        }
        const other = allySide(token.document);
        // Unknown sides (no disposition, Secret): no filter
        if ((side === null) || (side === SECRET) || (other === null) || (other === SECRET)) return true;
        if (other === side) return game.i18n.localize("ND5T.ProjectileTargeting.NoteAlly");
        if ((other === NEUTRAL) && [FRIENDLY, HOSTILE].includes(side)) return game.i18n.localize("ND5T.ProjectileTargeting.NoteNeutral");
        return true;
    };
}

/**
 * Dead, or at 0 Hit Points.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function isDown(actor) {
    if (actor.statuses?.has("dead")) return true;
    const hp = actor.system?.attributes?.hp;
    return Boolean((hp?.max > 0) && (hp.value <= 0));
}

/**
 * dnd5e's target descriptor of a token (what chat cards store in `system.targets`).
 * @param {Token} token
 * @returns {object|null}
 */
function descriptorOf(token) {
    const field = dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
    return field?.getDescriptors?.([token])?.[0] ?? null;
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
 * @param {Token|null} [options.from]  Where the animation starts, if not at the caster (a leap).
 * @returns {Promise<boolean>} false when the attack wasn't rolled (dialog closed).
 */
async function fireAttack({ card, activity, target, index, fired, event, run, showDialogs, handle, shots, quiet = false, damageType = null, from = null }) {
    const shot = fired + index;
    // No target (the banner's No Target button): no hit check, a card without targets, damage unless a natural 1
    const tokens = target ? [target] : [];
    const descriptor = target ? descriptorOf(target) : null;
    const targets = descriptor ? [descriptor] : [];
    const flag = { card: card.id, run, index: shot, ...(target ? {} : { untargeted: true }) };
    // The hit check against this token's AC (null: Total Cover / no AC, no check), whatever the user has targeted
    const rolls = await withAttackTargets(tokens, () => activity.rollAttack(
        { event, target: descriptor?.ac ?? null },
        showDialogs ? {} : { configure: false },
        { data: { system: { origin: card.id, targets }, flags: { [MODULE_ID]: { projectile: flag } } } }
    ), { from, ...(quiet ? { lend: [] } : {}) });
    if (!rolls?.length) return false;

    const roll = rolls[0];
    const hit = isHit(roll);
    const result = !hit ? "miss" : (target ? "hit" : "untargeted");
    handle.markPip(index, (result === "untargeted") ? "done" : result);
    const attack = findRunMessage(run, "attack", shot);
    const entry = { token: target?.document.uuid ?? null, name: target?.name ?? "", result, attack: attack?.id ?? null };
    shots.push(entry);
    await saveProgress(card, { ...progressOf(card), shots, status: "running" });
    if (!hit) return true;

    const { ability, ammunitionItem: ammunition, mode: attackMode } = attack?.system ?? {};
    const isCritical = !!roll.isCritical;
    const dialog = showDialogs ? {} : { configure: false };
    if (isCritical) dialog.options = { defaultButton: "critical" };
    const damage = await withAttackTargets(tokens, () => activity.rollDamage(
        { ability, ammunition, attackMode, isCritical },
        dialog,
        { data: { system: { origin: card.id, targets }, flags: { [MODULE_ID]: { projectile: { ...flag, attack: attack?.id ?? null, ...(damageType ? { damageType } : {}) } } } } }
    ), { from });
    // Saved with the next progress: a leap depends on this card's dice
    if (damage?.length) entry.damage = findRunMessage(run, "damage", shot)?.id ?? null;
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
        const descriptor = descriptorOf(token);
        const flag = { card: card.id, run, index: index++, darts, aggregate };
        const rolls = await withAttackTargets([token], () => activity.rollDamage(
            {},
            showDialogs ? {} : { configure: false },
            { data: { system: { origin: card.id, targets: descriptor ? [descriptor] : [] }, flags: { [MODULE_ID]: { projectile: flag } } } }
        ));
        if (!rolls?.length) continue;
        shots.push({ token: token.document.uuid, name: token.name, result: "dart", darts });
    }
}
