/**
 * Legendary Action Placeholders: Skipping placeholder turns nobody can use (Next / Previous Turn).
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug } from "../../../context.js";
import { getLegendaryCombatants, getPlaceholderFollowed, getPlaceholderLegendaryCombatants, isPlaceholder } from "./placement.js";
import { getCombatantRemainingLegendaryActions } from "./uses.js";

/**
 * Check whether legendary action uses remain: for a placeholder, among the legendary creatures that may act during
 * it (none if every creature it follows is defeated, since none of them had a turn); otherwise among all legendary
 * creatures of the combat.
 * @param {Combat} combat
 * @param {Combatant} [placeholder]
 * @returns {boolean}
 */
export function hasRemainingLegendaryActions(combat, placeholder = null) {
    if (!combat?.combatants?.size) return false;
    let candidates;
    if (placeholder) {
        const after = getPlaceholderFollowed(combat, placeholder);
        if (after.length && after.every(c => c.isDefeated)) return false;
        candidates = getPlaceholderLegendaryCombatants(combat, placeholder);
    } else {
        candidates = getLegendaryCombatants(combat);
    }
    return candidates.some(c => getCombatantRemainingLegendaryActions(c) > 0);
}

/**
 * Whether auto-skip passes over this combatant: a placeholder without remaining uses for it.
 * @param {Combat} combat
 * @param {Combatant} combatant
 * @returns {boolean}
 */
export function isSkippablePlaceholder(combat, combatant) {
    return isPlaceholder(combatant) && !hasRemainingLegendaryActions(combat, combatant);
}

/**
 * Handle next turn progression on a Combat encounter, auto-skipping legendary action
 * placeholder turns when no combatant in the encounter has uses remaining.
 * @param {Function} wrapped Original or downstream nextTurn function
 * @param {...any} args
 * @returns {Promise<Combat>}
 */
export async function handleNextTurn(wrapped, ...args) {
    if (!getSetting("enableLegendaryActionPlaceholders")
        || !getSetting("autoSkipEmptyLegendaryPlaceholders")
        || this.round === 0
        || !this.turns?.length) {
        return wrapped.apply(this, args);
    }

    // Determine normal next turn
    const turn = this.turn ?? -1;
    let normalNextTurn = null;
    if (this.settings.skipDefeated) {
        for (let i = turn + 1; i < this.turns.length; i++) {
            if (!this.turns[i].isDefeated) {
                normalNextTurn = i;
                break;
            }
        }
    } else {
        normalNextTurn = turn + 1;
    }

    // If the next turn is outside round bounds, delegate to original (which advances round)
    if (normalNextTurn === null || normalNextTurn >= this.turns.length) {
        return wrapped.apply(this, args);
    }

    // Performance check: Is normalNextTurn a placeholder?
    // If it is NOT a placeholder, no need to inspect actors/resources! Zero overhead!
    const candidateCombatant = this.turns[normalNextTurn];
    if (!candidateCombatant?.flags?.[MODULE_ID]?.isLegendaryPlaceholder) {
        return wrapped.apply(this, args);
    }

    // Normal next turn IS a placeholder. Now check if any actor has legendary action uses left:
    if (hasRemainingLegendaryActions(this, candidateCombatant)) {
        // Actions remaining: do not skip, advance to placeholder normally
        return wrapped.apply(this, args);
    }

    debug(`Legendary Action Placeholders | Auto-skipping placeholder at turn ${normalNextTurn} (no legendary action uses remaining).`);

    // No actor has legendary action uses left: skip placeholder(s)!
    let targetTurn = null;
    for (let i = normalNextTurn + 1; i < this.turns.length; i++) {
        const combatant = this.turns[i];
        if (this.settings.skipDefeated && combatant.isDefeated) continue;
        if (isSkippablePlaceholder(this, combatant)) continue;
        targetTurn = i;
        break;
    }

    // If no valid turn remains in the current round, advance to next round
    if (targetTurn === null || targetTurn >= this.turns.length) {
        return this.nextRound();
    }

    // Advance to the found non-placeholder turn
    const advanceTime = this.getTimeDelta(this.round, this.turn, this.round, targetTurn);
    const updateData = { round: this.round, turn: targetTurn };
    const updateOptions = { direction: 1, worldTime: { delta: advanceTime } };
    Hooks.callAll("combatTurn", this, updateData, updateOptions);
    await this.update(updateData, updateOptions);
    return this;
}

/**
 * Handle previous turn progression on a Combat encounter, auto-skipping legendary action
 * placeholder turns backward when no combatant in the encounter has uses remaining.
 * @param {Function} wrapped Original or downstream previousTurn function
 * @param {...any} args
 * @returns {Promise<Combat>}
 */
export async function handlePreviousTurn(wrapped, ...args) {
    if (!getSetting("enableLegendaryActionPlaceholders")
        || !getSetting("autoSkipEmptyLegendaryPlaceholders")
        || this.round === 0
        || !this.turns?.length) {
        return wrapped.apply(this, args);
    }

    if (this.turn === 0) {
        if (this.round <= 1) return this.previousRound();
        // Check if the end of previous round is a placeholder and whether it should be skipped
        const candidateCombatant = this.turns[this.turns.length - 1];
        if (!candidateCombatant?.flags?.[MODULE_ID]?.isLegendaryPlaceholder) {
            return wrapped.apply(this, args);
        }
        if (hasRemainingLegendaryActions(this, candidateCombatant)) {
            return wrapped.apply(this, args);
        }

        debug(`Legendary Action Placeholders | Auto-skipping placeholder backward across round boundary to previous round.`);

        // Skip backwards past trailing placeholder(s) at end of previous round
        let targetTurn = null;
        for (let i = this.turns.length - 2; i >= 0; i--) {
            const combatant = this.turns[i];
            if (this.settings.skipDefeated && combatant.isDefeated) continue;
            if (isSkippablePlaceholder(this, combatant)) continue;
            targetTurn = i;
            break;
        }
        if (targetTurn !== null) {
            const previousRound = this.round - 1;
            const advanceTime = this.getTimeDelta(this.round, this.turn, previousRound, targetTurn);
            const updateData = { round: previousRound, turn: targetTurn };
            const updateOptions = { direction: -1, worldTime: { delta: advanceTime } };
            Hooks.callAll("combatRound", this, updateData, updateOptions);
            await this.update(updateData, updateOptions);
            return this;
        }
        return wrapped.apply(this, args);
    }

    const turn = this.turn ?? this.turns.length;
    let normalPrevTurn = null;
    if (this.settings.skipDefeated) {
        for (let i = turn - 1; i >= 0; i--) {
            if (!this.turns[i].isDefeated) {
                normalPrevTurn = i;
                break;
            }
        }
    } else {
        normalPrevTurn = turn - 1;
    }

    if (normalPrevTurn === null || normalPrevTurn < 0) {
        return wrapped.apply(this, args);
    }

    const candidateCombatant = this.turns[normalPrevTurn];
    if (!candidateCombatant?.flags?.[MODULE_ID]?.isLegendaryPlaceholder) {
        return wrapped.apply(this, args);
    }

    if (hasRemainingLegendaryActions(this, candidateCombatant)) {
        return wrapped.apply(this, args);
    }

    debug(`Legendary Action Placeholders | Auto-skipping placeholder backward at turn ${normalPrevTurn} (no legendary action uses remaining).`);

    // Skip backwards past placeholder(s)
    let targetTurn = null;
    for (let i = normalPrevTurn - 1; i >= 0; i--) {
        const combatant = this.turns[i];
        if (this.settings.skipDefeated && combatant.isDefeated) continue;
        if (isSkippablePlaceholder(this, combatant)) continue;
        targetTurn = i;
        break;
    }

    if (targetTurn === null || targetTurn < 0) {
        return this.previousRound();
    }

    const advanceTime = this.getTimeDelta(this.round, this.turn, this.round, targetTurn);
    const updateData = { round: this.round, turn: targetTurn };
    const updateOptions = { direction: -1, worldTime: { delta: advanceTime } };
    Hooks.callAll("combatTurn", this, updateData, updateOptions);
    await this.update(updateData, updateOptions);
    return this;
}

/**
 * Check if the given combat encounter is currently on a legendary action placeholder turn.
 * @param {Combat} [combat]
 * @returns {boolean}
 */
export function isLegendaryPlaceholderTurn(combat) {
    if (!getSetting("enableLegendaryActionPlaceholders")) return false;
    if (!combat || (combat.round ?? 0) === 0 || !combat.turns?.length) return false;
    const currentCombatant = combat.combatant;
    return Boolean(currentCombatant?.getFlag(MODULE_ID, "isLegendaryPlaceholder"));
}
