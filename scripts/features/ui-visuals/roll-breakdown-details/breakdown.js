/**
 * Detailed Roll Breakdown Overlay: Builds the breakdown rows of a roll (dice, pools, modifiers).
 * Part of the feature in `./index.js` (history and overview there).
 */
import { PURE_DAMAGE_ICON, breakdownLabel, getDamageTypeColor, isDamageRoll, localizeBreakdownLabel, normalizeModifierLabel } from "./labels.js";
import { findActiveEffectForDamageBonus, findMatchingActorEffect, isStandardDamageOrAttributeTag } from "./effect-sources.js";

/**
 * Strips damage type names from die flavor if the flavor is simply the damage type.
 *
 * @param {string} rawFlavor
 * @param {Roll} roll
 * @returns {string}
 */
export function extractCleanDieFlavor(rawFlavor, roll) {
    if (!rawFlavor) return "";
    const trimmed = String(rawFlavor).trim();
    if (!trimmed) return "";
    const damageType = String(roll?.options?.type ?? "").toLowerCase();
    const typeConfig = CONFIG.DND5E?.damageTypes?.[damageType] ?? CONFIG.DND5E?.healingTypes?.[damageType] ?? null;
    const typeLabels = [
        damageType,
        String(typeConfig?.label ?? "").toLowerCase(),
        String(typeConfig?.labelShort ?? "").toLowerCase()
    ].filter(Boolean);
    if (typeLabels.includes(trimmed.toLowerCase())) return "";
    return trimmed;
}

/**
 * Ability order ranking (standard 5e ability score order: STR, DEX, CON, INT, WIS, CHA).
 * @type {Record<string, number>}
 */
const ABILITY_ORDER = {
    str: 1,
    dex: 2,
    con: 3,
    int: 4,
    wis: 5,
    cha: 6
};

/**
 * Returns the ability rank for a modifier label, or 999 if not an ability modifier.
 *
 * @param {string} label
 * @returns {number}
 */
function getAbilityRank(label) {
    if (!label) return 999;
    const clean = String(label).trim().toLowerCase();
    if (clean in ABILITY_ORDER) return ABILITY_ORDER[clean];
    const firstWord = clean.split(/[\s_-]+/)[0];
    if (firstWord in ABILITY_ORDER) return ABILITY_ORDER[firstWord];
    const threeLetter = clean.slice(0, 3);
    if (threeLetter in ABILITY_ORDER && (clean.length === 3 || clean.startsWith(threeLetter))) {
        return ABILITY_ORDER[threeLetter];
    }
    return 999;
}

/**
 * Sorts breakdown dice rows:
 * 1. Base weapon damage / base d20 at the top.
 * 2. Additional dice sorted alphabetically by flavor/name if present, or denomination.
 *
 * @param {object[]} diceRows
 * @returns {object[]}
 */
export function sortBreakdownDiceRows(diceRows) {
    if (!Array.isArray(diceRows) || diceRows.length <= 1) return diceRows ?? [];

    return diceRows.slice().sort((a, b) => {
        // 1. Base weapon damage / base die at the top
        if (a.isBase && !b.isBase) return -1;
        if (!a.isBase && b.isBase) return 1;

        // 2. Additional dice sorted alphabetically by flavor or denomination
        const labelA = String(a.flavor || a.denomination || "").trim();
        const labelB = String(b.flavor || b.denomination || "").trim();
        return labelA.localeCompare(labelB, undefined, { sensitivity: "base" });
    });
}

/**
 * Sorts breakdown modifiers:
 * 1. Dice modifiers (if any remain) before flat modifiers.
 * 2. Ability modifiers at the top (ordered STR, DEX, CON, INT, WIS, CHA).
 * 3. Modifiers sorted alphabetically by modifier name.
 *
 * @param {object[]} modifiers
 * @returns {object[]}
 */
export function sortBreakdownModifiers(modifiers) {
    if (!Array.isArray(modifiers) || modifiers.length <= 1) return modifiers ?? [];

    return modifiers.slice().sort((a, b) => {
        // 1. Dice modifiers always before flat modifiers
        if (a.isDie && !b.isDie) return -1;
        if (!a.isDie && b.isDie) return 1;

        if (a.isDie && b.isDie) {
            const nameA = String(a.rawLabel || a.formula || a.displayLabel || "").trim();
            const nameB = String(b.rawLabel || b.formula || b.displayLabel || "").trim();
            return nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
        }

        // 2. Ability modifiers at the top
        const rankA = getAbilityRank(a.rawLabel || a.displayLabel);
        const rankB = getAbilityRank(b.rawLabel || b.displayLabel);
        if (rankA !== rankB) {
            return rankA - rankB;
        }

        // 3. Modifiers sorted alphabetically by modifier name
        const nameA = String(a.displayLabel || a.rawLabel || "").trim();
        const nameB = String(b.displayLabel || b.rawLabel || "").trim();
        return nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
    });
}

/**
 * Creates a structured die row representation for breakdown display.
 *
 * @param {DiceTerm} die
 * @param {Roll} roll
 * @param {object} [options={}]
 * @param {boolean} [options.isBase=false]
 * @param {number} [options.currentSign=1]
 * @param {string} [options.fallbackFlavor=""]
 * @returns {object}
 */
/**
 * Evaluate an arithmetic expression of numbers and operators safely.
 * @param {string} expr
 * @returns {number}
 */
export function evaluateTermExpression(expr) {
    if (typeof Roll?.safeEval === "function") {
        try {
            const res = Roll.safeEval(expr);
            if (!isNaN(res) && Number.isFinite(res)) return res;
        } catch {
            // fallback below
        }
    }
    try {
        if (/^[\d\s+\-*/%().]+$/.test(expr)) {
            const res = Function(`"use strict"; return (${expr});`)();
            if (!isNaN(res) && Number.isFinite(res)) return res;
        }
    } catch {
        // Return 0 if failed
    }
    return 0;
}

/**
 * Splits roll terms into additive chunks based on top-level addition and subtraction operators.
 * Terms bound by multiplication, division, and modulo remain grouped together.
 *
 * @param {RollTerm[]} terms
 * @returns {{ sign: number, terms: RollTerm[] }[]}
 */
export function splitIntoAdditiveChunks(terms) {
    const chunks = [];
    let currentChunk = null;
    let currentSign = 1;

    for (const term of terms) {
        if (term instanceof foundry.dice.terms.OperatorTerm && (term.operator === "+" || term.operator === "-")) {
            if (currentChunk) {
                chunks.push(currentChunk);
                currentChunk = null;
                currentSign = 1;
            }
            if (term.operator === "-") {
                currentSign = -currentSign;
            }
            continue;
        }

        if (!currentChunk) {
            currentChunk = {
                sign: currentSign,
                terms: []
            };
        }
        currentChunk.terms.push(term);
    }

    if (currentChunk && currentChunk.terms.length > 0) {
        chunks.push(currentChunk);
    }

    return chunks;
}

/**
 * Checks whether an additive chunk contains any dice terms.
 * @param {object} chunk
 * @returns {boolean}
 */
export function chunkHasDice(chunk) {
    return chunk.terms.some(t => {
        if (t instanceof foundry.dice.terms.DiceTerm || t instanceof foundry.dice.terms.PoolTerm) return true;
        if (t instanceof foundry.dice.terms.ParentheticalTerm && t.dice?.length) return true;
        return false;
    });
}

/**
 * Extract dice, multiplier formula, and total from an additive chunk containing dice.
 *
 * @param {object} chunk - { sign: number, terms: RollTerm[] }
 * @returns {{ dieTerm: DiceTerm|PoolTerm|null, multiplierFormula: string, hasMultiplier: boolean, signedTotal: number }}
 */
export function processDiceChunk(chunk) {
    const { sign, terms } = chunk;
    const expr = terms.map(t => t.total).join(" ");
    const chunkVal = evaluateTermExpression(expr);
    const signedTotal = chunkVal * sign;

    const dieTerm = terms.find(t =>
        t instanceof foundry.dice.terms.DiceTerm
        || t instanceof foundry.dice.terms.PoolTerm
        || (t instanceof foundry.dice.terms.ParentheticalTerm && t.dice?.length)
    ) ?? null;

    const nonDieTerms = terms.filter(t => t !== dieTerm && !(t instanceof foundry.dice.terms.ParentheticalTerm && t.dice?.includes(dieTerm)));
    const hasMultiplier = nonDieTerms.length > 0;

    let multiplierFormula = "";
    if (hasMultiplier) {
        const opTerm = nonDieTerms.find(t => t instanceof foundry.dice.terms.OperatorTerm);
        const numTerms = nonDieTerms.filter(t => !(t instanceof foundry.dice.terms.OperatorTerm));
        if (opTerm?.operator === "*" && numTerms.length === 1) {
            multiplierFormula = `× ${numTerms[0].total}`;
        } else if (opTerm?.operator === "/" && numTerms.length === 1) {
            multiplierFormula = `/ ${numTerms[0].total}`;
        } else {
            multiplierFormula = nonDieTerms.map(t => {
                if (t instanceof foundry.dice.terms.OperatorTerm) {
                    return t.operator === "*" ? "×" : t.operator;
                }
                return String(t.total ?? "");
            }).join(" ").trim();
        }
    }

    return { dieTerm, multiplierFormula, hasMultiplier, signedTotal };
}

/**
 * Process a modifier chunk (no dice) into a structured breakdown modifier object.
 *
 * @param {object} chunk - { sign: number, terms: RollTerm[] }
 * @param {Roll} roll
 * @param {object} [options={}]
 * @returns {object}
 */
export function processModifierChunk(chunk, roll, { actor = null, claimedEffectIds = null, isBase = false } = {}) {
    const { sign, terms } = chunk;
    const expr = terms.map(t => t.total).join(" ");
    const chunkVal = evaluateTermExpression(expr);
    const signedTotal = chunkVal * sign;
    const signStr = signedTotal >= 0 ? "+" : "-";
    const absVal = Math.abs(signedTotal);
    const isPositive = signedTotal >= 0;

    let isCompound = terms.length > 1;
    let formula = "";
    if (isCompound) {
        formula = terms.map(t => {
            if (t instanceof foundry.dice.terms.OperatorTerm) {
                return t.operator === "*" ? "×" : t.operator;
            }
            return String(t.total ?? "");
        }).join(" ").trim();
    } else if (terms.length === 1 && terms[0] instanceof foundry.dice.terms.ParentheticalTerm && terms[0].roll?.terms?.length > 1) {
        const innerTerms = terms[0].roll.terms;
        isCompound = true;
        formula = innerTerms.map(t => {
            if (t instanceof foundry.dice.terms.OperatorTerm) {
                return t.operator === "*" ? "×" : t.operator;
            }
            return String(t.total ?? "");
        }).join(" ").trim();
    }

    let label = "";
    let modDamageType = null;
    for (const t of terms) {
        const flav = (t.flavor ? t.flavor.trim() : (t.options?.flavor ? String(t.options.flavor).trim() : "")).toLowerCase();
        if (CONFIG.DND5E?.damageTypes?.[flav] || CONFIG.DND5E?.healingTypes?.[flav]) {
            modDamageType = flav;
        }
        const formulaMatch = t.formula ? t.formula.match(/\[([a-zA-Z0-9_-]+)\]/) : null;
        if (formulaMatch) {
            const formType = formulaMatch[1].trim().toLowerCase();
            if (CONFIG.DND5E?.damageTypes?.[formType] || CONFIG.DND5E?.healingTypes?.[formType]) {
                modDamageType = formType;
            }
        }
        if (flav && !label) {
            label = t.flavor ? t.flavor.trim() : (t.options?.flavor ? String(t.options.flavor).trim() : "");
        }
        if (t instanceof foundry.dice.terms.ParentheticalTerm && t.roll?.terms) {
            for (const pt of t.roll.terms) {
                const pfl = pt.flavor ? pt.flavor.trim() : (pt.options?.flavor ? String(pt.options.flavor).trim() : "");
                if (pfl && !label) {
                    label = pfl;
                }
            }
        }
    }

    if (label) label = normalizeModifierLabel(label);

    if (/^PB(?:\s*\(.*\))?$/i.test(label) || /^Proficiency(?:\s+Bonus)?$/i.test(label)) {
        if (formula.includes("× 2") || formula.includes("2 ×") || expr.includes("* 2") || expr.includes("2 *")) {
            label = "PB (Expertise)";
        } else if (formula.includes("/ 2") || formula.includes("0.5") || expr.includes("/ 2") || expr.includes("* 0.5")) {
            label = "PB (Half)";
        }
    }

    if (!label && actor) {
        const profVal = Number(actor.system?.attributes?.prof ?? 0);
        if (profVal > 0 && isCompound) {
            const baseTerm = terms.find(t => !(t instanceof foundry.dice.terms.OperatorTerm));
            if (baseTerm && Number(baseTerm.total) === profVal) {
                if (formula.includes("× 2") || formula.includes("2 ×") || expr.includes("* 2") || expr.includes("2 *")) {
                    label = "PB (Expertise)";
                } else if (formula.includes("/ 2") || formula.includes("0.5") || expr.includes("/ 2") || expr.includes("* 0.5")) {
                    label = "PB (Half)";
                }
            }
        }
    }

    const isModFlavorStandardTag = !label || isStandardDamageOrAttributeTag(label) || (modDamageType && label.toLowerCase() === modDamageType);
    if (isModFlavorStandardTag && actor && isDamageRoll(roll)) {
        const damageTypeForLookup = modDamageType || String(roll.options?.type ?? "").trim().toLowerCase();
        const effectName = findActiveEffectForDamageBonus(actor, absVal, {
            roll,
            damageType: damageTypeForLookup,
            isBase,
            claimedEffectIds
        });
        if (effectName) {
            label = effectName;
        } else if (modDamageType && label.toLowerCase() === modDamageType) {
            label = "";
        }
    }

    if (claimedEffectIds && label && !isStandardDamageOrAttributeTag(label)) {
        claimedEffectIds.add(label.toLowerCase());
        const matched = findMatchingActorEffect(actor, label);
        if (matched) {
            claimedEffectIds.add(matched.id);
            if (matched.uuid) claimedEffectIds.add(matched.uuid);
        }
    }

    const displayLabel = label || (formula ? formula : "Modifier");

    return {
        sign: signStr,
        absVal,
        signedTotal,
        formattedValue: `${signStr}${absVal}`,
        label: label ? `(${label})` : "",
        displayLabel,
        rawLabel: label,
        formula: (label && isCompound) ? formula : "",
        isPositive,
        isDie: false,
        damageType: modDamageType || roll.options?.type || null
    };
}

/**
 * Creates a structured die row representation for breakdown display.
 *
 * @param {DiceTerm} die
 * @param {Roll} roll
 * @param {object} [options={}]
 * @param {boolean} [options.isBase=false]
 * @param {number} [options.currentSign=1]
 * @param {string} [options.fallbackFlavor=""]
 * @param {boolean} [options.hasMultiplier=false]
 * @param {string} [options.multiplierFormula=""]
 * @param {number|null} [options.overrideTotal=null]
 * @returns {object}
 */
function createDieRow(die, roll, {
    isBase = false,
    currentSign = 1,
    actor = null,
    item = null,
    claimedEffectIds = null,
    flavor = "",
    fallbackFlavor = "",
    hasMultiplier = false,
    multiplierFormula = "",
    overrideTotal = null
} = {}) {
    const isD20 = die instanceof CONFIG.Dice?.D20Die || die.faces === 20;
    const critThreshold = die.options?.criticalSuccess ?? CONFIG.Dice?.D20Die?.CRITICAL_SUCCESS_TOTAL ?? 20;
    const fumbleThreshold = die.options?.criticalFailure ?? CONFIG.Dice?.D20Die?.CRITICAL_FAILURE_TOTAL ?? 1;

    const rolls = die.results?.map(r => {
        const isCrit = isD20 ? r.result >= critThreshold : Boolean(r.critical || die.options?.critical);
        const isFumble = isD20 ? r.result <= fumbleThreshold : Boolean(r.fumble);
        const cssArray = die.getResultCSS ? die.getResultCSS(r) : [];
        const coreClasses = typeof cssArray.filterJoin === "function" ? cssArray.filterJoin(" ") : (Array.isArray(cssArray) ? cssArray.filter(Boolean).join(" ") : String(cssArray || ""));
        const discardedClass = (r.discarded || r.active === false) ? "discarded" : "";
        const extraClasses = isD20 ? (isCrit ? "critical max" : (isFumble ? "fumble min" : "")) : (isCrit ? "critical" : (isFumble ? "fumble" : ""));
        const combinedClasses = Array.from(new Set([coreClasses, discardedClass, extraClasses].join(" ").split(/\s+/).filter(Boolean))).join(" ");

        return {
            result: die.getResultLabel ? die.getResultLabel(r) : r.result,
            classes: combinedClasses,
            active: r.active !== false && !r.discarded,
            isCritical: isCrit,
            isFumble: isFumble
        };
    }) ?? [];

    const activeRolls = rolls.filter(r => r.active !== false);
    const discardedRolls = rolls.filter(r => r.active === false);
    const isSingleDie = !hasMultiplier && activeRolls.length === 1 && discardedRolls.length === 0;
    const hasAdvantageOrDisadvantage = !hasMultiplier && activeRolls.length === 1 && discardedRolls.length > 0;
    const isFormula = !hasMultiplier && activeRolls.length > 1;
    const isSingleDieRoll = activeRolls.length === 1 && discardedRolls.length === 0;

    const rawFormulaMatch = die?.formula ? die.formula.match(/\[(.*?)\]/) : null;
    const rawFlavor = die?.flavor || die?.options?.flavor || flavor || fallbackFlavor || (rawFormulaMatch ? rawFormulaMatch[1] : "");
    let cleanFlavor = extractCleanDieFlavor(rawFlavor, roll);

    if (!cleanFlavor && (flavor || fallbackFlavor)) {
        cleanFlavor = extractCleanDieFlavor(flavor || fallbackFlavor, roll);
    }

    let dieDamageType = null;
    const candidateType = (rawFlavor || "").trim().toLowerCase();
    if (CONFIG.DND5E?.damageTypes?.[candidateType] || CONFIG.DND5E?.healingTypes?.[candidateType]) {
        dieDamageType = candidateType;
    } else if (rawFormulaMatch) {
        const formulaType = rawFormulaMatch[1].trim().toLowerCase();
        if (CONFIG.DND5E?.damageTypes?.[formulaType] || CONFIG.DND5E?.healingTypes?.[formulaType]) {
            dieDamageType = formulaType;
        }
    }

    const isFlavorStandardTag = !cleanFlavor || isStandardDamageOrAttributeTag(cleanFlavor) || (dieDamageType && cleanFlavor.toLowerCase() === dieDamageType);
    if (isFlavorStandardTag && actor && isDamageRoll(roll)) {
        const expression = die?.expression || (die?.faces ? `${die.number ?? 1}d${die.faces}` : "");
        const damageTypeForLookup = dieDamageType || String(roll.options?.type ?? "").trim().toLowerCase();
        const effectName = findActiveEffectForDamageBonus(actor, expression, {
            claimedEffectIds,
            roll,
            damageType: damageTypeForLookup,
            isBase
        });
        if (effectName) {
            cleanFlavor = effectName;
        } else if (dieDamageType && cleanFlavor.toLowerCase() === dieDamageType) {
            cleanFlavor = "";
        }
    }

    if (claimedEffectIds && cleanFlavor && !isStandardDamageOrAttributeTag(cleanFlavor)) {
        claimedEffectIds.add(cleanFlavor.toLowerCase());
        const matched = findMatchingActorEffect(actor, cleanFlavor);
        if (matched) {
            claimedEffectIds.add(matched.id);
            if (matched.uuid) claimedEffectIds.add(matched.uuid);
        }
    }

    if (!cleanFlavor && isBase && item?.name) {
        cleanFlavor = item.name;
    }

    const rawDenom = die?.expression || (die?.faces ? `d${die.faces}` : "d20");
    const denomination = rawDenom.replace(/\[.*?\]/g, "").trim().toUpperCase();

    const signedTotal = overrideTotal !== null
        ? overrideTotal
        : (Number(die?.total ?? 0) * currentSign);
    const sign = currentSign < 0 ? "-" : "";

    return {
        denomination,
        flavor: cleanFlavor,
        total: signedTotal,
        sign,
        rolls,
        activeRolls,
        discardedRolls,
        isSingleDie,
        singleRoll: (isSingleDie || isSingleDieRoll) ? activeRolls[0] : null,
        hasAdvantageOrDisadvantage,
        isFormula,
        isSingleDieRoll,
        hasMultiplier,
        multiplierFormula,
        isCritical: Boolean(roll?.isCritical || (isD20 && die.isCriticalSuccess) || die?.options?.critical),
        isFumble: Boolean(roll?.isFumble || (isD20 && die.isCriticalFailure)),
        hasAdvantage: Boolean(roll?.hasAdvantage),
        hasDisadvantage: Boolean(roll?.hasDisadvantage),
        isBase,
        damageType: dieDamageType || roll.options?.type || null
    };
}

/**
 * Create die row(s) for a PoolTerm (e.g. Savage Attacker {1d8, 1d8}kh).
 * If the pool consists of single candidate dice, combines them into an advantage/disadvantage
 * style roll row showing kept and discarded dice. Otherwise extracts dice from the winning roll.
 *
 * @param {PoolTerm} poolTerm
 * @param {Roll} roll
 * @param {object} [options={}]
 * @returns {object[]}
 */
function createPoolDieRows(poolTerm, roll, {
    isBase = false,
    currentSign = 1,
    actor = null,
    item = null,
    claimedEffectIds = null,
    defaultFlavor = "",
    hasMultiplier = false,
    multiplierFormula = "",
    overrideTotal = null
} = {}) {
    if (!poolTerm) return [];
    const poolResults = poolTerm.results ?? [];
    const isSavage = Boolean(roll?.options?._nd5tSavageAttacker || roll?.options?.savageAttacker || poolTerm.options?._nd5tSavageAttacker);
    const subRolls = poolTerm.rolls ?? [];

    const signedTotal = overrideTotal !== null
        ? overrideTotal
        : (Number(poolTerm.total ?? 0) * currentSign);

    const isSingleDicePool = subRolls.length > 1
        && subRolls.every(r => r.dice?.length === 1 && (r.dice[0].number ?? 1) === 1);

    if (isSingleDicePool) {
        const combinedRolls = [];
        for (let rIdx = 0; rIdx < subRolls.length; rIdx++) {
            const subRoll = subRolls[rIdx];
            const poolRes = poolResults[rIdx];
            const d = subRoll.dice[0];
            // A rerolled die (Dice Rerolls) keeps its old results in front of the one that counts
            const dieRes = d.results?.find(r => r.active !== false) ?? d.results?.[0] ?? { result: subRoll.total };
            for (const old of d.results ?? []) {
                if (old === dieRes) continue;
                combinedRolls.push({
                    result: d.getResultLabel ? d.getResultLabel(old) : old.result,
                    classes: "rerolled discarded",
                    active: false,
                    isCritical: false,
                    isFumble: false
                });
            }
            const isActive = poolRes ? (poolRes.active !== false && !poolRes.discarded) : true;
            const isCrit = Boolean(d.isCriticalSuccess || d.options?.critical || poolTerm.options?.critical || (d.faces === 20 && dieRes.result === 20));
            const isFumble = Boolean(d.isCriticalFailure || (d.faces === 20 && dieRes.result === 1));
            const cssArray = d.getResultCSS ? d.getResultCSS(dieRes) : [];
            const coreClasses = typeof cssArray.filterJoin === "function" ? cssArray.filterJoin(" ") : (Array.isArray(cssArray) ? cssArray.filter(Boolean).join(" ") : String(cssArray || ""));
            const discardedClass = !isActive ? "discarded" : "";
            const extraClasses = isCrit ? "critical" : (isFumble ? "fumble" : "");
            const combinedClasses = Array.from(new Set([coreClasses, discardedClass, extraClasses].join(" ").split(/\s+/).filter(Boolean))).join(" ");
            combinedRolls.push({
                result: d.getResultLabel ? d.getResultLabel(dieRes) : dieRes.result,
                classes: combinedClasses,
                active: isActive,
                isCritical: isCrit,
                isFumble: isFumble
            });
        }

        const winningRoll = subRolls.find((_, idx) => poolResults[idx]?.active !== false && !poolResults[idx]?.discarded) ?? subRolls[0];
        const winningDie = winningRoll?.dice?.[0];
        const activeRolls = combinedRolls.filter(r => r.active !== false);
        const discardedRolls = combinedRolls.filter(r => r.active === false);
        const fallbackFaces = poolTerm.terms?.[0]?.match?.(/d(\d+)/i)?.[1];
        const denomination = winningDie ? `D${winningDie.faces}` : (fallbackFaces ? `D${fallbackFaces}` : "D8");
        const savageLabel = defaultFlavor || (poolTerm.options?.critical ? "Savage Attacker (Crit)" : "Savage Attacker");
        const cleanFlavor = isSavage
            ? savageLabel
            : (poolTerm.flavor || defaultFlavor || (isBase && item?.name ? item.name : ""));

        return [{
            denomination,
            flavor: cleanFlavor,
            total: signedTotal,
            sign: currentSign < 0 ? "-" : "",
            rolls: combinedRolls,
            activeRolls,
            discardedRolls,
            isSingleDie: false,
            singleRoll: null,
            hasAdvantageOrDisadvantage: !hasMultiplier,
            isFormula: false,
            isSingleDieRoll: false,
            hasMultiplier,
            multiplierFormula,
            isCritical: Boolean(roll?.isCritical || winningDie?.options?.critical || poolTerm.options?.critical),
            isFumble: Boolean(roll?.isFumble),
            hasAdvantage: true,
            hasDisadvantage: false,
            isBase,
            damageType: roll?.options?.type || null
        }];
    }

    // Fallback for multi-die pools (e.g. {2d6, 2d6}kh)
    const activeSubRolls = subRolls.filter((_, idx) => {
        const res = poolResults[idx];
        return res ? (res.active !== false && !res.discarded) : true;
    });
    const rollsToUse = activeSubRolls.length ? activeSubRolls : subRolls;
    const savageMultiLabel = defaultFlavor || (poolTerm.options?.critical ? "Savage Attacker (Crit)" : "Savage Attacker");
    const poolFlavor = isSavage ? savageMultiLabel : (poolTerm.flavor || defaultFlavor || (isBase && item?.name ? item.name : ""));

    const rows = [];
    for (const subRoll of rollsToUse) {
        for (const d of subRoll.dice ?? []) {
            rows.push(createDieRow(d, roll, {
                isBase,
                currentSign,
                actor,
                item,
                claimedEffectIds,
                flavor: d.flavor || poolFlavor,
                hasMultiplier,
                multiplierFormula,
                overrideTotal: hasMultiplier ? signedTotal : null
            }));
        }
    }
    return rows;
}

/**
 * Show the tags our formula tagging stored (English) in the viewer's language. Runs after sorting, which reads the
 * stored tags.
 * @param {object[]} diceRows
 * @param {object[]} modifiers
 */
function localizeRowLabels(diceRows, modifiers) {
    for (const row of diceRows) {
        if (row.flavor) row.flavor = localizeBreakdownLabel(row.flavor);
    }
    for (const mod of modifiers) {
        if (mod.rawLabel) {
            const loc = localizeBreakdownLabel(mod.rawLabel);
            mod.label = `(${loc})`;
            if (mod.displayLabel === mod.rawLabel) mod.displayLabel = loc;
        } else if (mod.displayLabel === "Modifier") {
            mod.displayLabel = breakdownLabel("Modifier");
        }
    }
}

/**
 * Notes under a d20 roll's breakdown: why it had advantage or disadvantage, its minimum or maximum and their
 * sources, Halfling Lucky rerolls and Elven Accuracy's third die.
 * Sources come from the roll's options: `nd5tModeSources` (our own automation, see `addRollModes`),
 * `nd5tRuleModeSources` and `nd5tRangeSources` (Active Effects, recorded while dnd5e built the roll).
 * @param {D20Roll} roll
 * @param {D20Die} d20
 * @returns {Array<{ kind: string, icon: string, label: string, text: string }>}
 */
export function buildD20Notes(roll, d20) {
    const notes = [];
    const options = roll?.options ?? {};
    const unique = list => [...new Set(list.filter(Boolean))];

    // Advantage and disadvantage
    const own = options.nd5tModeSources ?? {};
    const rules = options.nd5tRuleModeSources ?? {};
    const adv = unique([...(own.advantage ?? []), ...(rules.advantage ?? [])]);
    const dis = unique([...(own.disadvantage ?? []), ...(rules.disadvantage ?? [])]);
    if (roll.hasAdvantage && adv.length) {
        notes.push({ kind: "advantage", icon: "fa-angles-up", label: game.i18n.localize("DND5E.Advantage"), text: adv.join(", ") });
    } else if (roll.hasDisadvantage && dis.length) {
        notes.push({ kind: "disadvantage", icon: "fa-angles-down", label: game.i18n.localize("DND5E.Disadvantage"), text: dis.join(", ") });
    } else if (!roll.hasAdvantage && !roll.hasDisadvantage && adv.length && dis.length) {
        notes.push({ kind: "cancel", icon: "fa-scale-balanced", label: breakdownLabel("ModesCancel"), text: [...adv, ...dis].join(", ") });
    }

    // Elven Accuracy: a third d20 with advantage
    if (options.elvenAccuracy && roll.hasAdvantage && ((d20?.number ?? 0) > 2)) {
        notes.push({ kind: "elven-accuracy", icon: "fa-dice", label: game.i18n.localize("DND5E.FlagsElvenAccuracy"), text: "" });
    }

    // Halfling Lucky: only when a 1 was rerolled
    if (options.halflingLucky && (d20?.results ?? []).some(r => r.rerolled && !r.active && (r.result === 1))) {
        notes.push({ kind: "halfling-lucky", icon: "fa-clover", label: game.i18n.localize("DND5E.FlagsHalflingLucky"), text: breakdownLabel("Rerolled") });
    }

    // Minimum and maximum (null after a round trip through the database when they were infinite)
    const range = options.nd5tRangeSources ?? {};
    let minimum = Number.isFinite(options.minimum) ? options.minimum : -Infinity;
    if (options.reliableTalent) minimum = Math.max(minimum, 10);
    if (Number.isFinite(minimum) && (minimum > 1)) {
        const sources = (range.minimum ?? []).filter(s => s.value === minimum).map(s => s.label);
        if (options.reliableTalent && (minimum === 10)) sources.push(game.i18n.localize("DND5E.FlagsReliableTalent"));
        notes.push({ kind: "minimum", icon: "fa-arrow-up-wide-short", label: breakdownLabel("Minimum", { value: minimum }), text: unique(sources).join(", ") });
    }
    const maximum = Number.isFinite(options.maximum) ? options.maximum : Infinity;
    if (Number.isFinite(maximum) && (maximum < (d20?.faces ?? 20))) {
        const sources = (range.maximum ?? []).filter(s => s.value === maximum).map(s => s.label);
        notes.push({ kind: "maximum", icon: "fa-arrow-down-wide-short", label: breakdownLabel("Maximum", { value: maximum }), text: unique(sources).join(", ") });
    }

    return notes;
}

/**
 * Notes for the dice rerolled by Dice Rerolls: "Piercer: d8, 2 → 7".
 * @param {Roll} roll
 * @returns {Array<{ kind: string, icon: string, label: string, text: string }>}
 */
function buildRerollNotes(roll) {
    const byFeature = Map.groupBy(roll?.options?.nd5tRerolls ?? [], r => r.feature);
    return Array.from(byFeature, ([feature, dice]) => ({
        kind: "reroll",
        icon: "fa-dice",
        label: game.i18n.localize(`ND5T.Reroll.Feature.${feature.charAt(0).toUpperCase()}${feature.slice(1)}`),
        text: dice.map(d => `d${d.faces}, ${d.from} → ${d.to}`).join("; ")
    }));
}

/**
 * Generate structured breakdown data for a Roll instance.
 *
 * @param {BasicRoll} roll
 * @param {object} [options={}]
 * @param {boolean} [options.isBase] - Explicit override for whether the primary die is base weapon damage.
 * @param {Actor5e} [options.actor]
 * @param {Item5e} [options.item]
 * @returns {Promise<object|null>}
 */
export async function getDetailedRollBreakdown(roll, options = {}) {
    if (!roll?._evaluated) return null;

    const terms = roll.terms ?? [];
    if (!terms.length) return null;

    const actor = options.actor
        ?? (typeof roll.parent?.getAssociatedActor === "function" ? roll.parent.getAssociatedActor() : null)
        ?? roll.parent?.actor
        ?? (roll.parent?.speaker ? ChatMessage.getSpeakerActor(roll.parent.speaker) : null)
        ?? (roll.options?.actor ? game.actors?.get(roll.options.actor) : null)
        ?? null;
    const item = options.item
        ?? roll.item
        ?? (typeof roll.parent?.getAssociatedItem === "function" ? roll.parent.getAssociatedItem() : null)
        ?? roll.parent?.item
        ?? (roll.options?.item ? game.items?.get(roll.options.item) : null)
        ?? null;
    const claimedEffectIds = options.claimedEffectIds ?? new Set();

    // Pre-populate claimedEffectIds from any terms that already contain flavor
    if (actor && isDamageRoll(roll)) {
        for (const term of terms) {
            const rawFlv = String(term.options?.flavor || term.flavor || "").trim();
            const cleanFlv = extractCleanDieFlavor(rawFlv, roll).toLowerCase();
            if (cleanFlv && !isStandardDamageOrAttributeTag(cleanFlv)) {
                claimedEffectIds.add(cleanFlv);
                const matched = findMatchingActorEffect(actor, cleanFlv);
                if (matched) {
                    claimedEffectIds.add(matched.id);
                    if (matched.uuid) claimedEffectIds.add(matched.uuid);
                }
            }
        }
    }

    const diceRows = [];
    const modifiers = [];
    const isBase = options.isBase ?? Boolean(roll.options?.base || roll.base);

    const chunks = splitIntoAdditiveChunks(terms);
    if (!chunks.length) return null;

    // Identify which chunk contains the primary/base die.
    const d20 = roll.d20 ?? (terms[0] instanceof CONFIG.Dice?.D20Die ? terms[0] : null);
    const baseChunkIndex = d20
        ? chunks.findIndex(chunk => chunk.terms.includes(d20) || chunk.terms.some(t => t instanceof CONFIG.Dice?.D20Die || t.faces === 20))
        : chunks.findIndex(chunk => chunkHasDice(chunk));

    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const isBaseChunk = (i === baseChunkIndex) && (isBase || baseChunkIndex === 0);

        if (chunkHasDice(chunk)) {
            const { dieTerm, multiplierFormula, hasMultiplier, signedTotal } = processDiceChunk(chunk);

            if (dieTerm instanceof foundry.dice.terms.PoolTerm) {
                const isSavage = Boolean(roll.options?._nd5tSavageAttacker || roll.options?.savageAttacker || dieTerm.options?._nd5tSavageAttacker);
                const defaultFlavor = (dieTerm.options?.critical || roll.isCritical)
                    ? (isSavage ? "Savage Attacker (Crit)" : (game.i18n?.localize("DND5E.CriticalHit") || "Critical Hit"))
                    : (isSavage ? "Savage Attacker" : "");

                const poolRows = createPoolDieRows(dieTerm, roll, {
                    isBase: isBaseChunk,
                    currentSign: chunk.sign,
                    actor,
                    item,
                    claimedEffectIds,
                    defaultFlavor,
                    hasMultiplier,
                    multiplierFormula,
                    overrideTotal: hasMultiplier ? signedTotal : null
                });

                diceRows.push(...poolRows);
            } else if (dieTerm instanceof foundry.dice.terms.ParentheticalTerm && dieTerm.dice?.length) {
                for (const d of dieTerm.dice) {
                    const dieMultiplierTotal = hasMultiplier
                        ? evaluateTermExpression(`${d.total} ${multiplierFormula.replace(/×/g, "*")}`) * chunk.sign
                        : null;
                    diceRows.push(createDieRow(d, roll, {
                        isBase: isBaseChunk,
                        currentSign: chunk.sign,
                        actor,
                        item,
                        claimedEffectIds,
                        hasMultiplier,
                        multiplierFormula,
                        overrideTotal: dieMultiplierTotal ?? (hasMultiplier ? signedTotal : null)
                    }));
                }
            } else if (dieTerm instanceof foundry.dice.terms.DiceTerm) {
                diceRows.push(createDieRow(dieTerm, roll, {
                    isBase: isBaseChunk,
                    currentSign: chunk.sign,
                    actor,
                    item,
                    claimedEffectIds,
                    hasMultiplier,
                    multiplierFormula,
                    overrideTotal: hasMultiplier ? signedTotal : null
                }));
            }
        } else {
            // Modifier chunk (no dice)
            modifiers.push(processModifierChunk(chunk, roll, { actor, claimedEffectIds, isBase: isBaseChunk }));
        }
    }

    const sortedDice = sortBreakdownDiceRows(diceRows);
    const sortedMods = sortBreakdownModifiers(modifiers);

    const isDamage = isDamageRoll(roll);
    let damageType = null;
    let typeConfig = null;
    let typeLabel = "";
    let typeIcon = null;
    let typeColor = null;

    if (isDamage) {
        const rawType = (typeof roll.options?.type === "string") ? roll.options.type.trim() : "";
        const isUntyped = !rawType || rawType.toLowerCase() === "untyped" || rawType.toLowerCase() === "none" || rawType.toLowerCase() === "pure";
        damageType = isUntyped ? "untyped" : rawType.toLowerCase();
        typeConfig = CONFIG.DND5E?.damageTypes?.[damageType] ?? CONFIG.DND5E?.healingTypes?.[damageType] ?? null;
        const pureLabel = game.i18n?.localize?.("ND5T.DamageType.Pure") || "Pure";
        typeLabel = typeConfig?.labelShort ?? typeConfig?.label ?? (isUntyped ? pureLabel.toUpperCase() : rawType.toUpperCase());
        typeIcon = typeConfig?.icon ?? (isUntyped ? PURE_DAMAGE_ICON : null);
        typeColor = getDamageTypeColor(damageType);
    }

    const totalLabel = game.i18n.localize("ND5T.RollBreakdownDetails.Total");
    localizeRowLabels(sortedDice, sortedMods);

    return {
        baseDie: sortedDice[0] ?? null,
        diceRows: sortedDice,
        modifiers: sortedMods,
        notes: [...(d20 ? buildD20Notes(roll, d20) : []), ...buildRerollNotes(roll)],
        total: roll.total,
        totalLabel,
        damageType,
        typeLabel,
        typeIcon,
        typeColor
    };
}
