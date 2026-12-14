/**
 * Dice Rerolls: The dice engine. Lists the dice of finished rolls that can be rerolled and rolls chosen ones again.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * Works on copies of a message's rolls and writes nothing. A die is named by its key: roll index, index of its term
 * in the order `_walkDice` visits them, index of its result. `gm.js` compares the value as well, since the index can
 * have moved when another die of the card was rerolled meanwhile.
 *
 * The d20 of a D20 Test is special: with Advantage or Disadvantage all its dice can be rerolled, also the ones that
 * don't count, and the one that counts is chosen again afterwards.
 */
import { extractCleanDieFlavor, localizeBreakdownLabel } from "../../ui-visuals/roll-breakdown-details/index.js";

/**
 * @typedef {object} RerollDie
 * @property {string} key        Names the die: "roll.term.result".
 * @property {number} faces
 * @property {number} value      What the die counts for (after a minimum or maximum).
 * @property {number} gain       Average gain of rolling it again.
 * @property {string} source     Where the die comes from, for display ("Longbow", "Sneak Attack"; "" if unknown).
 * @property {string} type       Damage or healing type key ("" if none).
 * @property {string} group      Dice of one group are shown together.
 * @property {boolean} test      Whether it is the d20 of a D20 Test.
 * @property {number} rolled     The number rolled, without a minimum or maximum.
 * @property {boolean} [dropped] A d20 that Advantage or Disadvantage doesn't count right now.
 */

/** Pool modifiers that only choose which set counts: the choice made when the damage was rolled stays. */
const POOL_KEEP = /^[kd][hl]?\d*$/i;

/** Die modifiers that turn results into successes or margins: such a die has no value of its own to reroll. */
const COUNTING = /^(?:cs|cf|df|sf|ms|mf|even|odd)/i;

/**
 * Visit every dice term whose results count towards a roll, in a fixed order. Sets a pool dropped (Savage Attacker's
 * other set) are skipped, but still take up a place in the order.
 * @param {Roll} roll
 * @param {(die: DiceTerm) => void} visit
 * @param {{index: number}} [counter]
 * @param {boolean} [counts]
 */
function _walkDice(roll, visit, counter = { index: 0 }, counts = true) {
    const { DiceTerm, PoolTerm, ParentheticalTerm } = foundry.dice.terms;
    for (const term of roll?.terms ?? []) {
        if (term instanceof DiceTerm) {
            const index = counter.index++;
            if (counts && !term.modifiers.some(m => COUNTING.test(m))) visit(term, index);
        } else if (term instanceof PoolTerm) {
            const keepsOnly = term.modifiers.every(m => POOL_KEEP.test(m));
            term.rolls.forEach((inner, i) => {
                _walkDice(inner, visit, counter, counts && keepsOnly && (term.results[i]?.active !== false));
            });
        } else if ((term instanceof ParentheticalTerm) && term.roll) {
            _walkDice(term.roll, visit, counter, counts);
        }
    }
}

/**
 * The minimum and maximum a die's modifiers set (Elemental Adept: `min2`).
 * @param {DiceTerm} die
 * @returns {{min: number, max: number}}
 */
function _limits(die) {
    let min = -Infinity;
    let max = Infinity;
    for (const modifier of die.modifiers ?? []) {
        const match = /^(min|max)(\d+)$/i.exec(modifier);
        if (!match) continue;
        if (match[1].toLowerCase() === "min") min = Math.max(min, Number(match[2]));
        else max = Math.min(max, Number(match[2]));
    }
    return { min, max };
}

/**
 * What one result of a die counts for.
 * @param {DiceTermResult} result
 * @returns {number}
 */
function _valueOf(result) {
    return result.count ?? result.result;
}

/**
 * The average of a die with its minimum and maximum.
 * @param {DiceTerm} die
 * @returns {number}
 */
function _average(die) {
    const { min, max } = _limits(die);
    let sum = 0;
    for (let face = 1; face <= die.faces; face++) sum += Math.min(max, Math.max(min, face));
    return sum / die.faces;
}

/** Whether a die is the d20 of a D20 Test, whose Advantage or Disadvantage is decided again after a reroll. */
function _isD20(die) {
    return die instanceof CONFIG.Dice.D20Die;
}

/** The results a d20 chooses from: not the ones Halfling Luck or an earlier reroll replaced. */
function _livingResults(die) {
    return die.results.filter(r => r.active || r.discarded);
}

/** Which of some values a d20 counts: the highest with Advantage, the lowest with Disadvantage. */
function _choose(die, values) {
    const mode = die.options.advantageMode ?? 0;
    return (mode > 0) ? Math.max(...values) : (mode < 0) ? Math.min(...values) : values[0];
}

/**
 * What rolling one of a d20's results again gains on average, with the others staying as they are.
 * @param {D20Die} die
 * @param {DiceTermResult} result
 * @returns {number}
 */
function _d20Gain(die, result) {
    const { min, max } = _limits(die);
    const living = _livingResults(die);
    const others = living.filter(r => r !== result).map(_valueOf);
    let sum = 0;
    for (let face = 1; face <= die.faces; face++) {
        sum += _choose(die, [Math.min(max, Math.max(min, face)), ...others]);
    }
    return (sum / die.faces) - _choose(die, living.map(_valueOf));
}

/**
 * Put the new result of a d20 in the old one's place and choose again which one counts.
 * @param {D20Roll} roll
 * @param {D20Die} die
 * @param {DiceTermResult} old
 * @param {DiceTermResult} fresh  The last of the die's results.
 */
function _replaceD20(roll, die, old, fresh) {
    // Retroactive Advantage reuses the dice it remembers: without this it would bring the old one back
    const remembered = roll.options.nd5tOriginalResults;
    const place = Array.isArray(remembered) ? remembered.indexOf(old.result) : -1;
    if (place >= 0) roll.options.nd5tOriginalResults = remembered.with(place, fresh.result);

    die.results.splice(die.results.indexOf(fresh), 1);
    die.results.splice(die.results.indexOf(old) + 1, 0, fresh);
    const living = _livingResults(die);
    // By the number rolled, as dnd5e does: a minimum applies afterwards
    const value = _choose(die, living.map(r => r.result));
    const counts = living.find(r => r.result === value);
    for (const result of living) {
        result.active = result === counts;
        if (result === counts) delete result.discarded;
        else result.discarded = true;
    }
}

/**
 * The dice of a message's rolls that can be rerolled: those that count towards the total, and all d20s of a roll
 * with Advantage or Disadvantage.
 * @param {Roll[]} rolls
 * @param {object} [options]
 * @param {Item5e|null} [options.item]  The item the damage belongs to, as the source of its own dice.
 * @returns {RerollDie[]}
 */
export function listDice(rolls, { item = null } = {}) {
    const dice = [];
    (rolls ?? []).forEach((roll, rollIndex) => {
        const type = String(roll.options?.type ?? "");
        _walkDice(roll, (die, termIndex) => {
            if (!Number.isInteger(die.faces) || (die.faces < 2)) return;
            const flavor = extractCleanDieFlavor(die.flavor, roll);
            const source = flavor ? localizeBreakdownLabel(flavor) : ((rollIndex === 0) ? (item?.name ?? "") : "");
            const average = _average(die);
            die.results.forEach((result, resultIndex) => {
                const dropped = _isD20(die) && Boolean(result.discarded);
                if (!result.active && !dropped) return;
                const value = _valueOf(result);
                dice.push({
                    key: `${rollIndex}.${termIndex}.${resultIndex}`,
                    faces: die.faces,
                    value,
                    gain: _isD20(die) ? _d20Gain(die, result) : (average - value),
                    source,
                    type,
                    test: _isD20(die),
                    rolled: result.result,
                    dropped,
                    // The d20 stands alone, also when a bonus rolls another one
                    group: `${source}|${type}|${_isD20(die) ? "test" : die.faces}`
                });
            });
        });
    });
    return dice;
}

/**
 * The dice worth rerolling: the most average gain first, never one that is already average or better.
 * @param {RerollDie[]} dice
 * @param {number} max
 * @returns {Set<string>}  Their keys.
 */
export function suggestDice(dice, max) {
    const worth = dice.filter(d => d.gain > 0).sort((a, b) => b.gain - a.gain);
    return new Set(worth.slice(0, max).map(d => d.key));
}

/**
 * Recalculate a roll from the inside out after some of its dice changed. Pools keep the set they chose: running
 * keep-highest again could switch to the set that was dropped, but the new roll must be used.
 * @param {Roll} roll
 */
function _recalculate(roll) {
    const { PoolTerm, ParentheticalTerm } = foundry.dice.terms;
    for (const term of roll.terms) {
        if (term instanceof PoolTerm) {
            term.rolls.forEach((inner, i) => {
                _recalculate(inner);
                if (term.results[i]) term.results[i].result = inner.total;
            });
        } else if ((term instanceof ParentheticalTerm) && term.roll) {
            _recalculate(term.roll);
        }
    }
    roll._total = roll._evaluateTotal();
}

/**
 * Roll chosen dice again, on copies of the rolls. The old result stays in the roll, struck through.
 * @param {Roll[]} rolls
 * @param {RerollDie[]} chosen  Entries from `listDice` of the same rolls.
 * @param {string} feature      Id of the rule, recorded on the roll for the breakdown.
 * @param {{value: number, label: string}|null} [bonus]  Added to the rerolled roll (Indomitable).
 * @returns {Promise<{rolls: Roll[], changes: {die: RerollDie, from: number, to: number, result: number}[]}>}
 */
export async function rerollDice(rolls, chosen, feature, bonus = null) {
    const copies = rolls.map(roll => Roll.fromJSON(JSON.stringify(roll)));
    const changes = [];
    // Found before anything changes, since a reroll can move the results after it
    const targets = chosen.map(die => {
        const [rollIndex, termIndex, resultIndex] = die.key.split(".").map(Number);
        const roll = copies[rollIndex];
        let term = null;
        _walkDice(roll, (candidate, index) => {
            if (index === termIndex) term = candidate;
        });
        const old = term?.results[resultIndex];
        if (!old || !(old.active || (_isD20(term) && old.discarded))) throw new Error(`Die ${die.key} can't be rerolled`);
        return { die, roll, term, old };
    });
    for (const { die, roll, term, old } of targets) {
        old.active = false;
        old.rerolled = true;
        delete old.discarded;
        let fresh = await term.roll();
        if ((fresh.result === 1) && _isD20(term) && term.options.halflingLucky) {
            // Halfling Luck replaces a 1 on a D20 Test, also this one
            fresh.active = false;
            fresh.rerolled = true;
            fresh = await term.roll();
        }
        const { min, max } = _limits(term);
        const limited = Math.min(max, Math.max(min, fresh.result));
        if (limited !== fresh.result) {
            // As Foundry's own minimum / maximum modifiers record it
            fresh.count = limited;
            fresh.rerolled = true;
        }
        if (_isD20(term)) _replaceD20(roll, term, old, fresh);
        else {
            // Next to the die it replaces: Retroactive Critical Hit tells the critical dice apart by their place
            term.results.splice(term.results.indexOf(fresh), 1);
            term.results.splice(term.results.indexOf(old) + 1, 0, fresh);
        }
        const change = { die, from: die.value, to: limited, result: fresh.result };
        changes.push(change);
        (roll.options.nd5tRerolls ??= []).push({ feature, faces: die.faces, from: change.from, to: change.to });
    }
    if (bonus?.value) {
        const { OperatorTerm, NumericTerm } = foundry.dice.terms;
        const { roll } = targets[0];
        const terms = [
            new OperatorTerm({ operator: "+" }),
            new NumericTerm({ number: bonus.value, options: { flavor: bonus.label } })
        ];
        for (const term of terms) term._evaluated = true;
        roll.terms.push(...terms);
        roll.resetFormula();
    }
    for (const roll of copies) _recalculate(roll);
    return { rolls: copies, changes };
}

/**
 * The total a card shows for its rolls: the sum of a damage card, the first D20 Test of any other.
 * @param {Roll[]} rolls
 * @returns {number}
 */
export function cardTotal(rolls) {
    const test = rolls.find(roll => roll instanceof CONFIG.Dice.D20Roll);
    if (test) return test.total;
    return rolls.reduce((sum, roll) => sum + Math.max(0, roll.total ?? 0), 0);
}
