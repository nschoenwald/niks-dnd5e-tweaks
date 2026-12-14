/**
 * Retroactive Critical Hit: turns finished damage rolls into critical ones and back.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * Works on copies of a message's rolls and writes nothing. dnd5e applies a critical hit to the formula before the dice
 * are rolled (`DamageRoll#configureDamage`), so this does the same to rolled terms, with the same settings
 * (`roll.options.critical`: multiplier, extra dice of Brutal Critical and Piercer, the world's two critical settings):
 *  - Plain dice get more dice in the same term (2d6 → 4d6).
 *  - Dice with modifiers, pools and parentheses get copies behind them (`2d6min3 + 2d6min3`), wrapped in parentheses
 *    when a multiplication follows.
 *  - The maximized-dice setting adds a flat bonus instead, the other one multiplies flat modifiers.
 *  - The weapon's extra critical damage is added at the end.
 *
 * Because the shape is the same, the way back works for critical hits rolled by dnd5e and for converted ones. The dice
 * that are taken out are kept in `roll.options.nd5tCriticalExtras` and come back with the next change, so switching
 * back and forth can't be used to fish for better dice.
 */

const EXTRAS = "nd5tCriticalExtras";

/** Thrown when a roll doesn't have the shape a critical hit gives it. */
export class CriticalConversionError extends Error {}

/**
 * @typedef {object} NewDie
 * @property {{faces: number, type: string}} die
 * @property {number} result
 */

/**
 * The critical settings of a roll. Older rolls don't have all of them.
 * @param {DamageRoll} roll
 * @returns {{multiplier: number, bonusDice: number, bonusDamage: string, multiplyNumeric: boolean, powerful: boolean}}
 */
function _configOf(roll) {
    const critical = roll.options.critical ?? {};
    return {
        multiplier: critical.multiplier ?? 2,
        bonusDice: Number.parseInt(critical.bonusDice ?? 0) || 0,
        bonusDamage: critical.bonusDamage ? String(critical.bonusDamage) : "",
        multiplyNumeric: critical.multiplyNumeric ?? game.settings.get("dnd5e", "criticalDamageModifiers"),
        powerful: critical.powerfulCritical ?? game.settings.get("dnd5e", "criticalDamageMaxDice")
    };
}

const _isOperator = term => term instanceof foundry.dice.terms.OperatorTerm;

/** Whether an operator binds its neighbors together before anything is added. */
const _binds = term => _isOperator(term) && ["*", "/", "%"].includes(term.operator);

function _operator(operator) {
    const term = new foundry.dice.terms.OperatorTerm({ operator });
    term._evaluated = true;
    return term;
}

const _copy = term => foundry.dice.terms.RollTerm.fromJSON(JSON.stringify(term));

/** The flat bonus of the maximized-dice setting for a term. */
function _powerfulBonus(term, config, copies) {
    const maximum = Roll.create(term.formula).evaluateSync({ maximize: true }).total;
    return maximum * (Math.max(1, config.multiplier - 1) + (copies - (config.multiplier - 1)));
}

/** Every die of some terms, for the 3D dice. */
function _diceOf(terms) {
    const { DiceTerm } = foundry.dice.terms;
    return terms.flatMap(term => ((term instanceof DiceTerm) ? [term] : (term.dice ?? [])));
}

/**
 * The results of a die in groups: each group is one die, with the results a reroll replaced before the one that counts.
 * @param {DiceTerm} die
 * @returns {DiceTermResult[][]}
 */
function _groups(die) {
    const groups = [];
    let current = [];
    for (const result of die.results) {
        current.push(result);
        if (!result.active) continue;
        groups.push(current);
        current = [];
    }
    if (current.length) throw new CriticalConversionError("A die has results that don't count");
    return groups;
}

/* -------------------------------------------- */
/*  Normal to critical                          */
/* -------------------------------------------- */

async function _toCritical(roll, data, fresh) {
    const { DiceTerm, NumericTerm, ParentheticalTerm } = foundry.dice.terms;
    const config = _configOf(roll);
    const type = String(roll.options.type ?? "");
    const kept = roll.options[EXTRAS] ?? {};
    const show = dice => {
        for (const die of dice) {
            for (const { result } of die.results) fresh.push({ die: { faces: die.faces, type }, result });
        }
    };

    const terms = [];
    for (const [index, term] of roll.terms.entries()) {
        if (_isOperator(term)) {
            terms.push(term);
            continue;
        }
        if (term instanceof NumericTerm) {
            if (config.multiplyNumeric) term.number *= config.multiplier;
            term.options.critical = true;
            terms.push(term);
            continue;
        }
        const copies = (config.multiplier - 1) + (index ? 0 : config.bonusDice);
        let extras = [];
        if (config.powerful) {
            const number = _powerfulBonus(term, config, copies);
            if (number > 0) {
                const flavor = term.flavor.toLowerCase().trim();
                extras = [new NumericTerm({ number, options: { flavor } })];
                extras[0]._evaluated = true;
            }
        } else if ((term instanceof DiceTerm) && (!term.modifiers.length || kept[index]?.results)) {
            const base = term.number;
            const added = Math.round(base * config.multiplier) + (index ? 0 : config.bonusDice) - base;
            const old = kept[index]?.results;
            if (old) {
                term.results.push(...foundry.utils.deepClone(old));
            } else {
                for (let i = 0; i < added; i++) {
                    const { result } = await term.roll();
                    fresh.push({ die: { faces: term.faces, type }, result });
                }
            }
            term.number = base + added;
        } else if (!term.isDeterministic && (copies > 0)) {
            const old = kept[index]?.terms;
            if ((old?.length === copies) && (kept[index].formula === term.formula)) {
                extras = old.map(_copy);
            } else {
                for (let i = 0; i < copies; i++) {
                    const extra = (await Roll.create(term.formula).evaluate({ allowInteractive: false })).terms[0];
                    extra.options = { ...foundry.utils.deepClone(term.options), critical: true };
                    extras.push(extra);
                }
                show(_diceOf(extras));
            }
        }
        term.options.critical = true;
        if (!extras.length) {
            terms.push(term);
        } else if (_binds(roll.terms[index - 1]) || _binds(roll.terms[index + 1])) {
            // As dnd5e: the wrapper carries the damage type, so the terms inside lose theirs
            const options = foundry.utils.deepClone(term.options);
            const group = [term, ...extras.flatMap(extra => [_operator("+"), extra])];
            for (const t of group) t.options.flavor = "";
            const wrapper = ParentheticalTerm.fromTerms(group, options);
            wrapper.term = wrapper.roll.formula;
            wrapper._evaluated = true;
            terms.push(wrapper);
        } else {
            const before = roll.terms[index - 1];
            const sign = _isOperator(before) ? before.operator : "+";
            terms.push(term, ...extras.flatMap(extra => [_operator(sign), extra]));
        }
    }

    if (config.bonusDamage) {
        let bonus = kept.bonus?.map(_copy);
        if (!bonus) {
            bonus = (await new Roll(config.bonusDamage, data).evaluate({ allowInteractive: false })).terms;
            show(_diceOf(bonus));
        }
        for (const term of bonus) term._evaluated = true;
        if (!_isOperator(bonus[0])) terms.push(_operator("+"));
        terms.push(...bonus);
    }
    roll.terms = terms;
    delete roll.options[EXTRAS];
}

/* -------------------------------------------- */
/*  Critical to normal                          */
/* -------------------------------------------- */

/**
 * Take the weapon's extra critical damage off the end of a roll's terms.
 * @param {RollTerm[]} terms
 * @param {string} formula
 * @param {object} data
 * @returns {object[]}  The removed terms.
 */
function _removeBonusDamage(terms, formula, data) {
    const expected = new Roll(formula, data).terms;
    const tail = terms.splice(terms.length - expected.length);
    // Without the actor's data an @ reference can't be found again
    const matches = (tail.length === expected.length)
        && tail.every((term, i) => term.constructor.name === expected[i].constructor.name);
    if (!matches || !terms.length) throw new CriticalConversionError("The extra critical damage wasn't found");
    if (!_isOperator(tail[0])) {
        if (!_isOperator(terms.at(-1))) throw new CriticalConversionError("The extra critical damage wasn't found");
        terms.pop();
    }
    return tail.map(term => term.toJSON());
}

/**
 * How many of the terms behind a term are its critical copies.
 * @param {RollTerm[]} terms
 * @param {number} position  The term's place.
 * @param {number} copies    How many there should be.
 * @param {(extra: RollTerm) => boolean} matches
 * @returns {RollTerm[]|null}  The copies, or null when they aren't all there.
 */
function _copiesBehind(terms, position, copies, matches) {
    const found = [];
    for (let i = 1; i <= copies; i++) {
        const extra = terms[position + (2 * i)];
        if (!extra || !_isOperator(terms[position + (2 * i) - 1]) || !matches(extra)) return null;
        found.push(extra);
    }
    return found;
}

function _toNormal(roll, data) {
    const { DiceTerm, NumericTerm, ParentheticalTerm } = foundry.dice.terms;
    const config = _configOf(roll);
    const kept = {};
    const source = [...roll.terms];
    if (config.bonusDamage) kept.bonus = _removeBonusDamage(source, config.bonusDamage, data);

    const terms = [];
    for (let position = 0; position < source.length; position++) {
        let term = source[position];
        if (_isOperator(term)) {
            terms.push(term);
            continue;
        }
        // The place the term has in the normal roll, which dnd5e counts by
        const index = terms.length;
        delete term.options.critical;
        if (term instanceof NumericTerm) {
            if (config.multiplyNumeric) term.number /= config.multiplier;
            terms.push(term);
            continue;
        }
        const copies = (config.multiplier - 1) + (index ? 0 : config.bonusDice);

        // Terms wrapped because of a multiplication
        let group = source;
        let start = position;
        const bound = _binds(source[position - 1]) || _binds(source[position + 1]);
        const isWrapper = bound && (term instanceof ParentheticalTerm)
            && (term.roll?.terms.length === (config.powerful ? 3 : (1 + (2 * copies))));
        if (isWrapper) {
            const inner = term.roll.terms[0];
            const { flavor } = term.options;
            group = term.roll.terms;
            start = 0;
            term = inner;
            delete term.options.critical;
            if (flavor) term.options.flavor = flavor;
            else delete term.options.flavor;
        }

        let extras = [];
        if (config.powerful) {
            const number = _powerfulBonus(term, config, copies);
            if (number > 0) {
                extras = _copiesBehind(group, start, 1, extra => (extra instanceof NumericTerm) && (extra.number === number));
                if (!extras) throw new CriticalConversionError("The maximized dice weren't found");
            }
        } else if (!term.isDeterministic && (copies > 0)) {
            const plain = (term instanceof DiceTerm) && !term.modifiers.length;
            const { formula, expression } = term;
            extras = plain ? null : _copiesBehind(group, start, copies, extra => extra.expression === expression);
            if (extras) {
                for (const extra of extras) if (term.flavor) extra.options.flavor = term.flavor;
                kept[index] = { formula, terms: extras.map(extra => extra.toJSON()) };
            } else if (term instanceof DiceTerm) {
                // More dice in one term, also when a modifier was added later (Elemental Adept)
                const bonus = index ? 0 : config.bonusDice;
                const base = (term.number - bonus) / config.multiplier;
                const dice = _groups(term);
                if (!Number.isInteger(base) || (base < 1) || (dice.length !== term.number)) {
                    throw new CriticalConversionError("The critical dice can't be told apart");
                }
                term.results = dice.slice(0, base).flat();
                term.number = base;
                kept[index] = { results: dice.slice(base).flat() };
                extras = [];
            } else throw new CriticalConversionError("The critical copies weren't found");
        }
        terms.push(term);
        if (!isWrapper) position += 2 * extras.length;
    }
    roll.terms = terms;
    roll.options[EXTRAS] = JSON.parse(JSON.stringify(kept));
}

/* -------------------------------------------- */

/**
 * Whether a card's damage counts as critical.
 * @param {Roll[]} rolls
 * @returns {boolean}
 */
export function isCriticalDamage(rolls) {
    return (rolls ?? []).some(roll => roll.options?.isCritical === true);
}

/**
 * Change damage rolls to critical or normal ones, on copies.
 * @param {DamageRoll[]} rolls
 * @param {boolean} critical
 * @param {object} [data]  Roll data for the weapon's extra critical damage.
 * @returns {Promise<{rolls: DamageRoll[], fresh: NewDie[]}>}  The copies, and the dice that were really rolled.
 * @throws {CriticalConversionError}
 */
export async function convertRolls(rolls, critical, data = {}) {
    const copies = rolls.map(roll => Roll.fromJSON(JSON.stringify(roll)));
    const fresh = [];
    for (const roll of copies) {
        if (!(roll instanceof CONFIG.Dice.DamageRoll) || (roll.isCritical === critical)) continue;
        if (critical) await _toCritical(roll, data, fresh);
        else _toNormal(roll, data);
        roll.options.isCritical = critical;
        roll.resetFormula();
        roll._total = roll._evaluateTotal();
    }
    return { rolls: copies, fresh };
}
