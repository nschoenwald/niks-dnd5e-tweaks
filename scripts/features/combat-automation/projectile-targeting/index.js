/**
 * Feature: Projectile Targeting
 * Description: Magic Missile, Scorching Ray, Eldritch Blast, Spellfire Flare, Steel Wind Strike and Chromatic Orb skip the normal
 *              targeting: after the spell is used, the canvas switches to Nik's Foundry Tweaks' token picking mode and
 *              the caster clicks a creature for each dart, ray or beam. Rays are rolled one click at a time (attack,
 *              then damage on a hit); darts are placed first and rolled together, one damage card per target.
 *
 * @introduced v14.157.0
 * @updated v14.157.1 (the clicked creatures are no longer targeted: each roll carries its creature, Smart Target shows nothing)
 * @updated v14.157.2 (Automated Animations and Boss Loot FX animate each roll toward its creature again)
 * @updated v14.159.0 (enemies marked as likely targets, cursor hint, the caster's sheet minimized; core 14.34.0)
 * @updated v14.159.2 (a single projectile with exactly one creature targeted keeps dnd5e's own flow)
 * @updated v14.160.0 (the creature targeted before casting takes the first projectile; core 14.35.0)
 * @updated v14.161.0 (rays and beams can be fired without a target: attack without hit check, then damage; core 14.36.0)
 * @updated v14.161.1 (the spell slot dialog's count hint only shows when the picking mode will start)
 * @updated v14.162.0 (Steel Wind Strike: one landing spot after the strikes, no Boss Loot FX teleport per strike; core 14.37.0)
 * @updated v14.164.4 (darts whose damage roll was closed stay available through Continue)
 * @updated v14.169.0 (Chromatic Orb, 2024 rules: leaps to the next creature when its damage dice show a match)
 * @updated v14.169.1 (Chromatic Orb: a leap's animation starts at the creature just hit, not at the caster)
 * @updated v14.179.0 (homebrew spells: number and kind of projectiles, set in the Automation section)
 */

/*
 * Overview
 *
 * - `config.js`: the spells (by identifier, or the flag `projectileSpell` for homebrew), projectile count for the cast level, range, the rolling activity.
 * - `session.js`: starts core's `api.tokenPicking`, rolls each ray / the darts, keeps the progress on the usage card.
 * - `landing.js`: Steel Wind Strike's landing spot after the strikes (core's teleport picker with `canPlace`).
 * - `leap.js`: Chromatic Orb's chain: when the orb leaps, the picker per leap, the locked damage type.
 * - `card.js`: the usage card's summary row and Continue button.
 * - `state.js`: on/off check, the roll flag other features read.
 *
 * Flow: `dnd5e.postUseActivity` sets `usageConfig.subsequentActions = false` (dnd5e reads it right after the hook,
 * so its own first attack / damage roll doesn't open) and starts the session with the usage card. Exception: one
 * projectile (Eldritch Blast below level 5, Spellfire Flare at level 1) while the user has exactly one token
 * targeted: dnd5e's flow runs against that target (`usesOwnTarget`). With several projectiles and exactly one token
 * targeted, that token takes the first one (core's `initialPicks`: the first ray is rolled at once, the first dart is
 * placed). It does not return
 * false, so other modules' listeners still run. Without the caster's token on the viewed scene, or without core's
 * API (Nik's Foundry Tweaks 14.33.0), dnd5e's flow runs as before.
 *
 * Darts: `dnd5e.preRollDamageV2` repeats the damage roll configuration once per dart on the same target, or (One
 * Damage Roll per Target) scales its dice and flat numbers: 2 × "1d4 + 1" → "2d4 + 2". Formulas that can't be scaled
 * term by term (multiplication, parentheses, functions) are repeated inside the one roll instead.
 *
 * Other features: Auto-Roll / Prompt Attack Damage skips attacks with the projectile flag (the session rolls their
 * damage); Player Damage Prompt uses a flagged damage card's own target and the attack named in its flag.
 *
 * Animations: Automated Animations and Boss Loot FX read `game.user.targets` in dnd5e's after-roll hooks. While a
 * projectile roll runs, `lendUserTargets` (attack-context.js) puts its creature there for those hooks only, silently.
 * A leaping orb's animation starts at the creature it just hit (`withAttackTargets` option `from`).
 * Darts on one creature share one damage card, so they get one animation.
 *
 * midi-qol: off (its workflow owns targeting and rolls).
 */
import { debug } from "../../../context.js";
import { isActive, projectileFlag } from "./state.js";
import { nounLabels, projectileSpec } from "./config.js";
import { casterToken, prepare, runSession } from "./session.js";
import { coreApi } from "../../../core-integration.js";
import { onRenderChatMessage } from "./card.js";
import { lockDamageType, onDamageChanged } from "./leap.js";
import { lendAutomatedAnimationsSource, lendUserTargets } from "../../../utils/attack-context.js";

export { isActive as isProjectileTargetingActive, projectileFlag };

/**
 * Initialize. Called once in `setup`.
 */
export function initProjectileTargeting() {
    Hooks.on("dnd5e.postUseActivity", onPostUseActivity);
    Hooks.on("dnd5e.preRollDamageV2", onPreRollDamage);
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        try {
            onRenderChatMessage(message, html instanceof HTMLElement ? html : html?.[0]);
        } catch (err) {
            console.error("Nik's DnD5e Tweaks | Projectile Targeting: card summary failed:", err);
        }
    });
    Hooks.on("renderActivityUsageDialog", onRenderUsageDialog);
    // Chromatic Orb: a damage roll that was made or rerolled decides whether the orb can leap
    Hooks.on("createChatMessage", message => onDamageChanged(message));
    Hooks.on("updateChatMessage", (message, changes) => {
        if ("rolls" in changes) onDamageChanged(message);
    });
    // Before Boss Loot FX's listeners (registered in `ready`) on the same hooks; Automated Animations uses the V2 ones
    Hooks.on("dnd5e.rollAttack", lendUserTargets);
    Hooks.on("dnd5e.rollDamage", lendUserTargets);
    Hooks.on("aa.getRequiredData", lendAutomatedAnimationsSource);
    debug("Projectile Targeting | Initialized");
}

/**
 * Take over after a projectile spell was used.
 * @param {Activity} activity
 * @param {object} usageConfig
 * @param {object} results
 */
function onPostUseActivity(activity, usageConfig, results) {
    try {
        if (!isActive() || !projectileSpec(activity?.item)) return;
        const card = game.messages.get(results?.message?.id);
        if (!card) return;
        const prepared = prepare(card, activity);
        if (!prepared) {
            debug("Projectile Targeting | No caster token or no token picking API; dnd5e's flow runs.");
            return;
        }
        if (usesOwnTarget(prepared.count)) {
            debug("Projectile Targeting | One projectile and one target: dnd5e's flow runs.");
            return;
        }
        usageConfig.subsequentActions = false;
        // The creature targeted before casting takes the first projectile (read now, before anything changes it)
        const targets = Array.from(game.user.targets).filter(t => t?.document && !t.destroyed);
        if (targets.length === 1) prepared.initialTarget = targets[0];
        // After dnd5e finished the use (the hook is synchronous)
        setTimeout(() => runSession(card, prepared), 0);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Projectile Targeting failed to start:", err);
    }
}

/**
 * One projectile and exactly one token targeted: nothing to pick, so dnd5e's own flow rolls against that target.
 * @param {number} count
 * @returns {boolean}
 */
function usesOwnTarget(count) {
    return (count === 1) && (game.user.targets.size === 1);
}

/* -------------------------------------------- */
/*  Several darts on one target                 */
/* -------------------------------------------- */

/**
 * dnd5e.preRollDamageV2: one roll per dart on the card's target, or one scaled roll. A leaping orb keeps its type.
 * @param {object} config
 * @param {object} dialog
 * @param {object} message
 */
function onPreRollDamage(config, dialog, message) {
    const flag = message?.data?.flags ? projectileFlag({ flags: message.data.flags }) : null;
    lockDamageType(config, flag);
    const darts = Number(flag?.darts) || 1;
    if ((darts < 2) || !Array.isArray(config.rolls)) return;
    if (flag.aggregate) {
        for (const roll of config.rolls) {
            roll.parts = (roll.parts ?? []).map(part => scalePart(part, roll.data, darts));
        }
    } else {
        config.rolls = config.rolls.flatMap(roll => Array.from({ length: darts }, (_, i) => (i === 0) ? roll : {
            ...roll,
            parts: [...(roll.parts ?? [])],
            options: foundry.utils.deepClone(roll.options ?? {})
        }));
    }
}

/**
 * Multiply a formula part by a number of darts: dice counts and flat numbers ("1d4 + 1" → "2d4 + 2"). Anything else
 * is repeated ("(2 * @mod) + (2 * @mod)").
 * @param {string} part
 * @param {object} data
 * @param {number} n
 * @returns {string}
 */
export function scalePart(part, data, n) {
    const formula = String(part ?? "").trim();
    if (!formula || formula.startsWith("@ruleBonus")) return formula;
    const repeat = () => Array.from({ length: n }, () => `(${formula})`).join(" + ");
    try {
        const { Die, NumericTerm, OperatorTerm } = foundry.dice.terms;
        const roll = new Roll(formula, data ?? {});
        const terms = roll.terms;
        const plain = terms.every(t => (t instanceof Die && (typeof t._number === "number"))
            || (t instanceof NumericTerm)
            || ((t instanceof OperatorTerm) && ["+", "-"].includes(t.operator)));
        if (!plain) return repeat();
        for (const term of terms) {
            if (term instanceof Die) term.number = term._number * n;
            else if (term instanceof NumericTerm) term.number = term.number * n;
        }
        return Roll.getFormula(terms);
    } catch {
        return repeat();
    }
}

/* -------------------------------------------- */
/*  Usage dialog: projectile count              */
/* -------------------------------------------- */

/**
 * Show "4 darts" under the spell slot select, for the selected slot level.
 * @param {ActivityUsageDialog} app
 * @param {HTMLElement} html
 */
function onRenderUsageDialog(app, html) {
    try {
        if (!isActive()) return;
        const activity = app.activity;
        const spec = projectileSpec(activity?.item);
        if (!spec) return;
        const root = html instanceof HTMLElement ? html : app.element;
        root?.querySelector(".nd5t-projectile-count")?.remove();
        // Without the caster's token on the viewed scene (or core's API), dnd5e's own flow runs: no picking to announce
        if (!casterToken(activity.actor) || !coreApi()?.tokenPicking) return;
        const item = activity.item;
        let level = item.system.level;
        let cantripIncrease = 0;
        if (level === 0) cantripIncrease = Number(item.system.scalingIncrease) || 0;
        else {
            const slot = app.config?.spell?.slot;
            const slotLevel = activity.actor?.system?.spells?.[slot]?.level;
            if (Number.isFinite(slotLevel) && (slotLevel > level)) level = slotLevel;
        }
        const count = Math.max(1, Math.floor(spec.count({ level, cantripIncrease })) || 1);
        if (usesOwnTarget(count)) return;
        const noun = nounLabels(spec);
        const leaps = count - 1;
        const text = spec.leap
            ? game.i18n.format(`ND5T.ProjectileTargeting.UsageLeaps.${(leaps === 1) ? "one" : "other"}`, { count: leaps })
            : game.i18n.format("ND5T.ProjectileTargeting.UsageCount", { count, noun: (count === 1) ? noun.one : noun.other });
        const hint = document.createElement("p");
        hint.className = "hint nd5t-projectile-count";
        hint.innerHTML = `<i class="fa-solid fa-crosshairs" inert></i> `;
        hint.append(document.createTextNode(text));
        const slotGroup = root?.querySelector('[name="spell.slot"]')?.closest(".form-group");
        if (slotGroup) slotGroup.after(hint);
        else root?.querySelector(".window-content form, .window-content")?.prepend(hint);
        app.setPosition?.({ height: "auto" });
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Projectile Targeting: usage dialog count failed:", err);
    }
}
