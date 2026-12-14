/**
 * Projectile Targeting: Chromatic Orb (2024 rules), whose orb leaps on when its damage dice show a match.
 *
 * "If you roll the same number on two or more of the d8s, the orb leaps to a different target of your choice within
 * 30 feet of the target. Make an attack roll against the new target, and make a new damage roll." At most as many leaps
 * as the spell slot's level, each creature once per casting. A miss has no damage roll, so it ends the chain.
 *
 * - Every orb is its own one-pick session of core's token picking: the first from the caster with the spell's range, each
 *   leap from the creature just hit with 30 ft (without a limit when that creature isn't on the scene any more).
 * - Whether the orb may leap is never stored: `nextStep` reads it from the damage card each time, so a reroll
 *   (Empowered Spell, Heroic Inspiration) can still give the chain a leap, or take it away. The usage card's button
 *   follows, and an open leap picker closes when the match is gone.
 * - Only the spell's own dice count (critical dice included), by the number rolled: a 1 that Elemental Adept counts as
 *   a 2 doesn't match a 2.
 * - The orb's damage type is chosen once: `lockDamageType` (from `dnd5e.preRollDamageV2`) leaves the leaps no choice.
 */
import { MODULE_ID, debug } from "../../../context.js";
import { coreApi } from "../../../core-integration.js";
import { convertLength } from "../../../utils/dnd5e-compat.js";
import { tokenDistance } from "../../../utils/token-distance.js";
import { projectileRange } from "./config.js";
import { projectileFlag } from "./state.js";

/** Longest wait for Dice So Nice before the leap is offered anyway. */
const ANIMATION_TIMEOUT_MS = 15000;

/** The open leap picker of this client: `{ damage, handle, firing }`, or null. */
let _open = null;

/* -------------------------------------------- */
/*  Rules                                       */
/* -------------------------------------------- */

/**
 * The results of the spell's own dice in a damage roll: its first dice term, plus the copies a critical hit adds
 * next to dice with modifiers. Dice of other bonuses (more terms, or rolls of their own) don't count.
 * @param {DamageRoll[]} rolls
 * @returns {number[]}
 */
export function orbResults(rolls) {
    const roll = rolls?.[0];
    const [first, ...others] = roll?.dice ?? [];
    if (!first) return [];
    const isCopy = die => (die.faces === first.faces) && (die.number === first.number)
        && (die.modifiers.join() === first.modifiers.join());
    const dice = [first, ...((roll.isCritical || roll.options?.isCritical) ? others.filter(isCopy) : [])];
    return dice.flatMap(die => die.results.filter(r => r.active).map(r => r.result));
}

/**
 * Whether two or more of the spell's dice show the same number.
 * @param {DamageRoll[]} rolls
 * @returns {boolean}
 */
export function hasMatch(rolls) {
    const results = orbResults(rolls);
    return new Set(results).size < results.length;
}

/**
 * The damage card of an orb that hit: the one rolled for it, or, when its dialog was closed, damage rolled from the
 * usage card's own button since that attack.
 * @param {ChatMessage} card
 * @param {object} shot
 * @returns {ChatMessage|null}
 */
function damageOf(card, shot) {
    const own = shot.damage ? game.messages.get(shot.damage) : null;
    if (own) return own;
    const attack = game.messages.get(shot.attack);
    if (!attack) return null;
    return (card.getAssociatedRolls?.("damage") ?? [])
        .findLast(m => !projectileFlag(m) && (m.timestamp >= attack.timestamp)) ?? null;
}

/**
 * What the orb does next: "throw" (not thrown yet), "leap", or null (missed, no match, or no leaps left).
 * @param {ChatMessage} card
 * @param {object[]} shots
 * @param {number} count  Orbs in all: the first and every possible leap.
 * @returns {"throw"|"leap"|null}
 */
export function nextStep(card, shots, count) {
    if (!shots.length) return "throw";
    const last = shots.at(-1);
    if ((shots.length >= count) || (last.result === "miss")) return null;
    const damage = damageOf(card, last);
    return (damage && hasMatch(damage.rolls)) ? "leap" : null;
}

/* -------------------------------------------- */
/*  Damage type                                 */
/* -------------------------------------------- */

/**
 * The damage type the orb was created with, from the chain's first damage card.
 * @param {ChatMessage} card
 * @param {object[]} shots
 * @returns {string|null}
 */
function orbType(card, shots) {
    for (const shot of shots) {
        const type = damageOf(card, shot)?.rolls?.[0]?.options?.type;
        if (type) return type;
    }
    return null;
}

/**
 * Make dnd5e build the next damage roll with the orb's type. It starts from the type used last, which it stores on the
 * actor's item. An upcast spell rolls from a clone of that item made before the first orb, which doesn't have it yet.
 * Only in memory.
 * @param {Activity} activity
 * @param {string} type
 */
function rememberType(activity, type) {
    foundry.utils.setProperty(activity.item, `flags.dnd5e.last.${activity.id}.damageType.0`, type);
}

/**
 * dnd5e.preRollDamageV2: a leap's damage roll has the orb's type, without the dialog's type choice.
 * @param {object} config
 * @param {object} flag  The roll's projectile flag.
 */
export function lockDamageType(config, flag) {
    const options = config.rolls?.[0]?.options;
    if (!flag?.damageType || !options) return;
    options.type = flag.damageType;
    options.types = [flag.damageType];
}

/* -------------------------------------------- */
/*  The chain                                   */
/* -------------------------------------------- */

/**
 * Wait until Dice So Nice has shown a message's dice, so the leap doesn't give the result away.
 * @param {string|null} messageId
 * @returns {Promise<void>}
 */
async function waitForDice(messageId) {
    if (!messageId || !game.messages.get(messageId)?._dice3danimating) return;
    await new Promise(resolve => {
        let timer = null;
        const hook = Hooks.on("diceSoNiceRollComplete", id => (id === messageId) && done());
        const done = () => {
            clearTimeout(timer);
            Hooks.off("diceSoNiceRollComplete", hook);
            resolve();
        };
        timer = setTimeout(done, ANIMATION_TIMEOUT_MS);
    });
}

/**
 * Throw the orb and let it leap until the chain ends or the user stops.
 * @param {object} options
 * @param {ChatMessage} options.card
 * @param {object} options.spec
 * @param {Activity} options.activity
 * @param {number} options.count
 * @param {Token} options.token             The caster's token.
 * @param {Token|null} options.initialTarget
 * @param {object[]} options.shots          Progress, extended by `fire`.
 * @param {(token: Token) => true|string} options.prefer
 * @param {(target: Token|null, context: object, leap: {damageType: string|null, from: Token|null}) => Promise<boolean>} options.fire
 *   Rolls an attack and its damage (`from`: the creature the orb leaps from, for the animation); false when the attack dialog was closed.
 * @returns {Promise<"complete"|"stopped">}
 */
export async function runLeaps({ card, spec, activity, count, token, initialTarget, shots, prefer, fire }) {
    const label = key => game.i18n.localize(`ND5T.ProjectileTargeting.${key}`);
    for (let step = nextStep(card, shots, count); step; step = nextStep(card, shots, count)) {
        const thrown = shots.length;
        const last = shots.at(-1);
        const leaping = step === "leap";
        const hitToken = last?.token ? (fromUuidSync(last.token, { strict: false })?.object ?? null) : null;
        const source = leaping ? hitToken : token;
        const reach = convertLength(spec.leap, "ft", canvas.grid.units) ?? spec.leap;
        const damageType = leaping ? orbType(card, shots) : null;
        if (damageType) rememberType(activity, damageType);
        const used = new Set(shots.map(s => s.token));
        const state = { damage: leaping ? damageOf(card, last)?.id : null, handle: null, firing: null };
        const roll = async (target, context) => {
            state.firing = fire(target, context, { damageType, from: leaping ? hitToken : null });
            const rolled = await state.firing;
            // The attack dialog was closed: the picker is open again
            if (!rolled) state.firing = null;
            return rolled;
        };

        const handle = coreApi().tokenPicking.start({
            sourceToken: source,
            title: activity.item.name,
            img: activity.item.img,
            hint: leaping
                ? game.i18n.format(source ? "ND5T.ProjectileTargeting.HintLeap" : "ND5T.ProjectileTargeting.HintLeapAnywhere", {
                    leap: thrown, count: count - 1, distance: `${Math.round(reach * 10) / 10} ${canvas.grid.units}`
                })
                : label("HintOrb"),
            cursorHint: leaping ? label("CursorHintLeap") : label("CursorHint"),
            count: 1,
            noun: { one: label("Noun.Orb.one"), other: label("Noun.Orb.other") },
            range: leaping ? (source ? reach : null) : projectileRange(activity),
            mode: "fire",
            measure: tokenDistance,
            prefer,
            minimize: [activity.actor?.sheet, activity.item?.sheet],
            initialPicks: (!leaping && initialTarget) ? [initialTarget] : [],
            canPick: target => !used.has(target.document.uuid) || label("AlreadyHit"),
            onPick: (target, { event, picker }) => roll(target, { event, picker }),
            onSkip: (index, { event, picker }) => roll(null, { event, picker }),
            skipLabel: label("NoTarget"),
            skipIcon: "fa-dice-d20"
        });
        if (!handle) break;
        state.handle = handle;
        _open = state;
        try {
            await handle.finished;
            // The picker can end while the roll is still open (scene change, the creature just hit was deleted)
            await state.firing;
        } finally {
            if (_open === state) _open = null;
        }
        if (shots.length === thrown) break;
        await waitForDice(shots.at(-1).damage);
    }
    return nextStep(card, shots, count) ? "stopped" : "complete";
}

/* -------------------------------------------- */
/*  Rerolled or added damage                    */
/* -------------------------------------------- */

/**
 * createChatMessage / updateChatMessage: a damage roll of an orb was made or changed. Refreshes the usage card's
 * button, and closes the leap picker when the match is gone (unless the leap's attack is already being rolled).
 * @param {ChatMessage} message
 */
export function onDamageChanged(message) {
    if (message?.type !== "damage") return;
    const card = game.messages.get(message._source.system?.origin);
    if (!card?.isAuthor || !card.getFlag(MODULE_ID, "projectiles")?.leap) return;
    if (_open && !_open.firing && (_open.damage === message.id) && !hasMatch(message.rolls)) {
        debug("Projectile Targeting | The rerolled damage has no match: no leap.");
        _open.handle.end("cancelled");
    }
    ui.chat?.updateMessage(card);
}
