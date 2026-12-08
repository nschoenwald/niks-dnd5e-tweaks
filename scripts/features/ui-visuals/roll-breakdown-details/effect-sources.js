/**
 * Detailed Roll Breakdown Overlay: Finds the active effect (or Automated Conditions 5e entry) behind a bonus.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { matchesEffect } from "../../../utils/item-match.js";
import { isDamageRoll } from "./labels.js";

/** 1d4 spell bonuses and penalties that are labelled even when their effect changes don't show the formula. */
const D4_SPELLS = [
    { label: "Bless", penalty: false, applies: r => r.isAttack || r.isSave, matcher: { identifiers: ["bless"], names: /^bless(?:ed)?\b/i } },
    { label: "Guidance", penalty: false, applies: r => r.isCheck, matcher: { identifiers: ["guidance"], names: /^guidance\b/i } },
    { label: "Bane", penalty: true, applies: r => r.isAttack || r.isSave, matcher: { identifiers: ["bane"], names: /^bane\b/i } },
    { label: "Emboldening Bond", penalty: false, applies: r => r.isAttack || r.isSave || r.isCheck,
        matcher: { identifiers: ["emboldening-bond"], names: /^emboldening bond\b/i } }
];

/** Rage effects: from the Rage item, or named Rage / Raging. */
const RAGE_MATCHER = { identifiers: ["rage"], names: /^rag(?:e|ing)\b/i };

/**
 * Check whether an AC5e entry is active according to opt-in selections.
 *
 * @param {object} entry
 * @param {object} [optinSelected]
 * @returns {boolean}
 */
export function isAc5eOptinActive(entry, optinSelected) {
    if (!entry) return false;
    if (!entry.optin && !entry.forceOptin) return true;
    if (entry.forceOptin) return true;
    if (!optinSelected || typeof optinSelected !== "object") return false;

    const checkValue = (val) => {
        if (val === undefined || val === null) return null;
        if (typeof val === "object") return ("enabled" in val) ? Boolean(val.enabled) : true;
        return Boolean(val);
    };

    const idActive = entry.id ? checkValue(optinSelected[entry.id]) : null;
    const optinIdActive = entry.optinId ? checkValue(optinSelected[entry.optinId]) : null;
    if (idActive !== null) return idActive;
    if (optinIdActive !== null) return optinIdActive;
    return false;
}

/**
 * Parses an AC5e active effect change value expression into structured metadata.
 *
 * @param {string} changeValue - Raw change.value from an ActiveEffect.
 * @param {object} [rollData]   - Optional actor rollData for replacing formula references.
 * @returns {{ customName: string|null, bonusExpr: string, damageType: string|null, damageTypes: string[], cleanFormula: string, evaluatedStr: string }|null}
 */
/**
 * Checks whether a label or tag represents a standard D&D 5e damage/healing type or system attribute shorthand.
 * Prevents standard mechanics labels from being treated as active effect identifiers.
 *
 * @param {string} tag
 * @returns {boolean}
 */
export function isStandardDamageOrAttributeTag(tag) {
    if (!tag || typeof tag !== "string") return false;
    const clean = tag.trim().toLowerCase();
    if (!clean) return false;

    if (CONFIG.DND5E?.damageTypes?.[clean] || CONFIG.DND5E?.healingTypes?.[clean]) return true;

    const STANDARD_TAGS = new Set([
        "str", "dex", "con", "int", "wis", "cha", "mod",
        "strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma",
        "pb", "pb (expertise)", "pb (half)", "proficiency", "proficiency bonus",
        "mgc", "magic weapon", "magic ammo", "ammo", "ammunition",
        "situational", "item bonus", "bonus", "attack bonus", "atk",
        "cover", "half cover", "three-quarters cover"
    ]);
    if (STANDARD_TAGS.has(clean)) return true;
    if (/^exhaustion\s+\d+$/i.test(clean)) return true;

    return false;
}

/**
 * Determines whether a dnd5e rule change (e.g. type "dnd5e.bonus" with key "damage") could have contributed
 * to a damage or healing roll. dnd5e only collects "damage" rules for damage activities and "healing" rules for
 * heal activities, and filters them by their per-change and per-effect conditions.
 * Non-rule changes always return true so the caller's existing matching applies.
 *
 * @param {ActiveEffect5e} effect
 * @param {object} change
 * @param {object} [options]
 * @param {string} [options.damageType] - Damage or healing type of the roll, if known.
 * @param {object} [options.rollData]   - Roll data used for the roll; conditions are only checked if it has item data.
 * @returns {boolean}
 */
export function ruleChangeAppliesToDamageRoll(effect, change, { damageType = "", rollData = null } = {}) {
    const type = String(change?.type ?? "");
    if (!type.startsWith("dnd5e.")) return true;
    if (type !== "dnd5e.bonus") return false;

    const key = String(change.key ?? "").trim().toLowerCase();
    const cleanType = String(damageType ?? "").trim().toLowerCase();
    if (cleanType) {
        const expectedKey = CONFIG.DND5E?.healingTypes?.[cleanType] ? "healing" : "damage";
        if (key !== expectedKey) return false;
    } else if (key !== "damage" && key !== "healing") return false;

    // Roll data is not persisted with chat message rolls, so conditions can only be evaluated while it is present
    if (!rollData?.item) return true;
    try {
        const conditionData = effect?.getRuleConditionData?.(rollData) ?? rollData;
        if (effect?.system?.conditions?.check?.(conditionData) === false) return false;
        if (change.conditions?.check?.(conditionData) === false) return false;
    } catch {
        // Ignore condition evaluation errors and fall back to value matching
    }
    return true;
}

/**
 * Finds an ActiveEffect on an actor whose name or AC5e customName matches a given label.
 *
 * @param {Actor5e|null} actor
 * @param {string} label
 * @returns {ActiveEffect|null}
 */
export function findMatchingActorEffect(actor, label) {
    if (!actor || !label || typeof label !== "string") return null;
    const cleanLabel = label.trim().toLowerCase();
    if (!cleanLabel) return null;

    const effects = actor.appliedEffects ?? (actor.effects ? Array.from(actor.effects.values()) : []);
    for (const effect of effects) {
        if (effect.name?.trim().toLowerCase() === cleanLabel) return effect;
        for (const change of effect.changes ?? []) {
            const parsed = parseAc5eBonusChange(change.value);
            if (parsed?.customName?.trim().toLowerCase() === cleanLabel) return effect;
        }
    }
    return null;
}

/**
 * Parses an AC5e active effect change value expression into structured metadata.
 *
 * @param {string} changeValue - Raw change.value from an ActiveEffect.
 * @param {object} [rollData]   - Optional actor rollData for replacing formula references.
 * @returns {{ customName: string|null, bonusExpr: string, damageType: string|null, damageTypes: string[], cleanFormula: string, evaluatedStr: string }|null}
 */
export function parseAc5eBonusChange(changeValue, rollData = null) {
    if (typeof changeValue !== "string" || !changeValue.trim()) return null;
    const raw = changeValue.trim();

    // 1. Extract custom name if specified via name= or name:
    const nameMatch = raw.match(/(?:^|;)\s*name\s*[:=]\s*([^;]+)/i);
    const customName = nameMatch ? nameMatch[1].trim() : null;

    // 2. Extract bonus formula
    let bonusExpr = null;
    const bonusMatch = raw.match(/(?:^|;)\s*(?:bonus|value|formula)\s*[:=]\s*([^;]+)/i);
    const keywordRegex = /^(?:optin|name|condition|chance|cadence|priority|optinid|override|threshold|modify|modifier|preselected|radius|allies|enemies|wallsBlock|includeSelf|singleAura|criticalStatic|addTo|usesCount)\b/i;
    if (bonusMatch) {
        bonusExpr = bonusMatch[1].trim();
    } else {
        // Fallback: search all segments before any semicolon for the first non-keyword segment
        for (const seg of raw.split(";")) {
            const trimmedSeg = seg.trim();
            if (trimmedSeg && !keywordRegex.test(trimmedSeg)) {
                bonusExpr = trimmedSeg;
                break;
            }
        }
    }

    if (!bonusExpr) return null;

    // 3. Extract bracketed damage type if any e.g. [radiant], [fire, cold], or multiple [fire] + [cold]
    const damageTypes = [];
    for (const typeMatch of bonusExpr.matchAll(/\[([a-zA-Z0-9_,\s-]+)\]/g)) {
        const types = typeMatch[1].split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
        damageTypes.push(...types);
    }
    const damageType = damageTypes[0] || null;

    // 4. Clean formula without bracketed damage type or leading +/-
    const cleanFormula = bonusExpr.replace(/\[[^\]]+\]/g, "").replace(/^[+-]\s*/, "").trim();

    // 5. Evaluate formula if rollData is provided
    let evaluatedStr = cleanFormula;
    if (rollData && cleanFormula.includes("@")) {
        try {
            evaluatedStr = Roll.replaceFormulaData(cleanFormula, rollData).replace(/^[+-]\s*/, "").trim();
        } catch {
            // Keep cleanFormula on evaluation error
        }
    }
    if (evaluatedStr && !evaluatedStr.includes("d") && /[+\-*/]/.test(evaluatedStr)) {
        try {
            const mathResult = Roll.safeEval(evaluatedStr);
            if (mathResult !== undefined && !isNaN(mathResult)) {
                evaluatedStr = String(mathResult);
            }
        } catch {
            // Keep evaluatedStr on eval error
        }
    }

    return {
        raw,
        customName,
        bonusExpr,
        damageType,
        damageTypes,
        cleanFormula,
        evaluatedStr
    };
}

/**
 * Detect name of an active effect or feature providing a specific rule bonus.
 *
 * @param {Actor5e|null} actor
 * @param {string|number} bonusValue
 * @param {object} processConfig
 * @param {object} [rollConfig]
 * @returns {string|null}
 */
export function detectActiveEffectSource(actor, bonusValue, processConfig, rollConfig = null) {
    if (!actor?.appliedEffects?.length && !actor?.effects?.size) return null;
    const effects = actor.appliedEffects ?? Array.from(actor.effects.values());
    const bonusStr = String(bonusValue ?? "").toLowerCase().trim();
    if (!bonusStr) return null;
    const rollData = _getCachedRollData(actor);

    const hookNames = (Array.isArray(processConfig?.hookNames) ? processConfig.hookNames : []).map(h => String(h).toLowerCase());
    const rollType = String(rollConfig?.options?.type ?? rollConfig?.data?.roll?.type ?? processConfig?.options?.type ?? "").toLowerCase();
    const rollFlavor = String(rollConfig?.options?.flavor ?? "").toLowerCase();

    const isInitiative = hookNames.includes("initiativedialog")
        || hookNames.includes("initiative")
        || rollType === "initiative"
        || rollFlavor.includes("initiative");

    const isSave = !isInitiative && Boolean(
        hookNames.some(h => h.includes("save") || h.includes("concentration"))
        || ["save", "death", "concentration"].includes(rollType)
        || rollFlavor.includes("save")
    );

    const isAttack = !isInitiative && !isSave && Boolean(
        hookNames.includes("attack")
        || rollType === "attack"
        || rollFlavor.includes("attack")
    );

    const isDamage = !isInitiative && !isSave && !isAttack && Boolean(
        hookNames.includes("damage")
        || (rollType && Boolean(CONFIG.DND5E?.damageTypes?.[rollType] || CONFIG.DND5E?.healingTypes?.[rollType]))
        || (Array.isArray(rollConfig?.options?.types) && rollConfig.options.types.some(t => CONFIG.DND5E?.damageTypes?.[t] || CONFIG.DND5E?.healingTypes?.[t]))
        || (processConfig?.subject?.type === "damage")
    );

    const isCheck = !isSave && !isAttack && !isDamage && Boolean(
        isInitiative
        || hookNames.some(h => h.includes("check") || h.includes("skill") || h.includes("tool"))
        || ["check", "ability", "skill", "tool"].includes(rollType)
        || rollFlavor.includes("check")
    );

    const isPenalty = bonusStr.startsWith("-");
    const cleanBonus = bonusStr.replace(/^[+-]\s*/, "").trim();

    // Matcher helper avoiding substring false positives (e.g. "1d6" containing "1")
    const matchesBonus = (val) => {
        if (val === undefined || val === null || val === "") return false;
        const valStr = String(val).toLowerCase().trim();
        const isValNeg = valStr.startsWith("-");
        if (isPenalty !== isValNeg) return false;

        const cleanVal = valStr.replace(/^[+-]\s*/, "").trim();
        if (cleanVal === cleanBonus) return true;

        const numVal = Number(cleanVal);
        const numBonus = Number(cleanBonus);
        if (!isNaN(numVal) && !isNaN(numBonus) && Number.isFinite(numVal) && Number.isFinite(numBonus)) {
            return numVal === numBonus;
        }

        // Token-boundary match for compound expressions (e.g. "1d4" in "1d4 + 2", but never "1" in "1d6")
        const escaped = cleanBonus.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const tokenRegex = new RegExp(`(?:^|[^\\w])${escaped}(?:$|[^\\w])`, "i");
        return tokenRegex.test(cleanVal);
    };

    // Check active effects for matching changes
    for (const effect of effects) {
        if (effect.disabled || effect.isSuppressed) continue;
        for (const change of effect.changes ?? []) {
            const key = String(change.key ?? "").toLowerCase();

            // Strict category filtering to prevent cross-contamination across roll types
            if (isInitiative && (key.includes("damage") || key.includes("attack") || key.includes("save"))) continue;
            if (isCheck && !isInitiative && (key.includes("damage") || key.includes("attack") || key.includes("save") || key.includes("init"))) continue;
            if (isSave && (key.includes("damage") || key.includes("attack") || key.includes("check") || key.includes("skill") || key.includes("tool") || key.includes("init"))) continue;
            if (isAttack && (key.includes("damage") || key.includes("save") || key.includes("check") || key.includes("skill") || key.includes("tool") || key.includes("init"))) continue;
            if (isDamage && (key.includes("attack") || key.includes("save") || key.includes("check") || key.includes("skill") || key.includes("tool") || key.includes("init"))) continue;
            if (isDamage && !ruleChangeAppliesToDamageRoll(effect, change, {
                damageType: rollConfig?.options?.type ?? rollConfig?.data?.roll?.damage?.type ?? "",
                rollData: rollConfig?.data
            })) continue;

            const isAc5eChange = key.startsWith("flags.automated-conditions-5e.")
                || key.startsWith("flags.ac5e.")
                || String(change.mode) === "ac5e"
                || change.type === "ac5e";

            let rawVal = String(change.value ?? "").toLowerCase().trim();
            if (isAc5eChange) {
                const isOptin = /(?:^|[;|])\s*optin\b/i.test(rawVal);
                if (isOptin) {
                    const ac5eConfig = processConfig?.["automated-conditions-5e"]
                        ?? processConfig?.ac5e
                        ?? processConfig?.options?.["automated-conditions-5e"]
                        ?? rollConfig?.options?.["automated-conditions-5e"]
                        ?? null;
                    if (ac5eConfig?.optinSelected) {
                        const optinIdMatch = rawVal.match(/(?:^|;)\s*optinId\s*[:=]\s*([^;]+)/i);
                        const optinId = optinIdMatch ? optinIdMatch[1].trim() : null;
                        const fakeEntry = { id: effect.id, optinId, optin: true, forceOptin: false };
                        if (!isAc5eOptinActive(fakeEntry, ac5eConfig.optinSelected)) continue;
                    }
                }
                const parsed = parseAc5eBonusChange(change.value, rollData);
                if (parsed) {
                    if (parsed.evaluatedStr && matchesBonus(parsed.evaluatedStr)) {
                        return parsed.customName || effect.name;
                    }
                    if (parsed.cleanFormula && matchesBonus(parsed.cleanFormula.toLowerCase())) {
                        return parsed.customName || effect.name;
                    }
                }
            } else if (matchesBonus(rawVal)) {
                return effect.name;
            }
            if (rawVal.includes("@")) {
                try {
                    const replaced = Roll.replaceFormulaData(rawVal, rollData).toLowerCase().trim();
                    if (matchesBonus(replaced)) {
                        return effect.name;
                    }
                } catch {
                    // Ignore replacement errors
                }
            }
        }
    }

    // Common 1d4 spells (filtered strictly by roll category and polarity): by the identifier of the effect's item,
    // English name as the fallback. The label is the effect's own (translated) name.
    if (cleanBonus === "1d4") {
        for (const effect of effects) {
            if (effect.disabled || effect.isSuppressed) continue;
            const spell = D4_SPELLS.find(s => (s.penalty === isPenalty) && s.applies({ isAttack, isSave, isCheck })
                && matchesEffect(effect, s.matcher));
            if (spell) return effect.name || spell.label;
        }
    }

    return null;
}

/**
 * Per-task cache of actor roll data. `Actor5e#getRollData` builds a fresh object graph on every call,
 * and breakdown generation looks up effect sources once per dice row and modifier. Roll data is only
 * read here, so a single copy per actor is shared until the current synchronous task completes.
 * @type {WeakMap<Actor, object>|null}
 */
let _rollDataCache = null;

/**
 * Get roll data for an actor, reusing the copy built earlier in the same task.
 * @param {Actor5e} actor
 * @returns {object}
 */
function _getCachedRollData(actor) {
    if (!actor?.getRollData) return {};
    if (!_rollDataCache) {
        _rollDataCache = new WeakMap();
        queueMicrotask(() => { _rollDataCache = null; });
    }
    let data = _rollDataCache.get(actor);
    if (!data) {
        data = actor.getRollData();
        _rollDataCache.set(actor, data);
    }
    return data;
}

/**
 * Find the name of an active effect providing a specific damage bonus on an actor.
 *
 * @param {Actor5e|null} actor
 * @param {string|number} targetVal - Numeric value or formula string of the bonus.
 * @param {object} [options={}]
 * @param {object} [options.rollData]
 * @param {Roll} [options.roll]
 * @param {object} [options.rollConfig]
 * @param {object} [options.processConfig]
 * @param {string} [options.damageType]
 * @param {boolean} [options.isSyntheticBonus]
 * @param {Set<string>} [options.claimedEffectIds]
 * @returns {string|null}
 */
export function findActiveEffectForDamageBonus(actor, targetVal, options = {}) {
    if (!actor || targetVal === undefined || targetVal === null) return null;
    if (options.isDamageRoll === false) return null;
    if (options.roll && !isDamageRoll(options.roll)) return null;
    const effects = actor.appliedEffects ?? (actor.effects ? Array.from(actor.effects.values()) : []);
    if (!effects.length) return null;

    const rollData = options.rollData ?? _getCachedRollData(actor);
    const claimedEffectIds = options.claimedEffectIds;

    const targetDamageType = String(
        options.damageType
        ?? options.roll?.options?.type
        ?? options.rollConfig?.options?.type
        ?? options.rollConfig?.data?.roll?.damage?.type
        ?? options.rollConfig?.data?.roll?.type
        ?? options.roll?.data?.roll?.damage?.type
        ?? ""
    ).trim().toLowerCase();

    const isSynthetic = Boolean(
        options.isSyntheticBonus
        || options.roll?.options?.["automated-conditions-5e"]?.syntheticBonusRoll
        || options.roll?.options?.ac5e?.syntheticBonusRoll
        || options.rollConfig?.options?.["automated-conditions-5e"]?.syntheticBonusRoll
        || options.rollConfig?.options?.ac5e?.syntheticBonusRoll
    );

    // Roll data that includes item data, used to evaluate dnd5e rule conditions
    const conditionRollData = [options.rollData, options.roll?.data, options.rollConfig?.data].find(d => d?.item) ?? null;

    const DAMAGE_KEY_REGEX = /(?:bonuses\.(?:[a-z]{4}|all)\.damage|rolls\.damage\.[a-z]{4}\.bonus)/i;

    const targetNum = Number(targetVal);
    const hasTargetNum = !isNaN(targetNum) && Number.isFinite(targetNum) && targetNum !== 0;
    const targetStr = String(targetVal).replace(/^[+-]\s*/, "").trim().toLowerCase();

    for (const effect of effects) {
        if (effect.disabled || effect.isSuppressed) continue;
        if (claimedEffectIds && (
            claimedEffectIds.has(effect.id)
            || (effect.uuid && claimedEffectIds.has(effect.uuid))
            || (effect.name && claimedEffectIds.has(effect.name.toLowerCase()))
        )) continue;

        const changes = effect.changes ?? [];
        for (const change of changes) {
            const key = String(change.key ?? "");
            const keyLower = key.toLowerCase();
            const rawVal = String(change.value ?? "").trim();
            if (!rawVal) continue;

            // 1. AC5e active effect change format
            const isAc5eChange = /^(?:flags\.(?:automated-conditions-5e|ac5e)\.(?:aura\.|grants\.)?(?:damage|all)\.bonus)/i.test(keyLower)
                || ((String(change.mode) === "ac5e" || change.type === "ac5e") && (keyLower.includes("damage") || keyLower.includes("all")));

            if (isAc5eChange) {
                const isOptin = /(?:^|[;|])\s*optin\b/i.test(rawVal);
                if (isOptin) {
                    const ac5eConfig = options.processConfig?.["automated-conditions-5e"]
                        ?? options.processConfig?.ac5e
                        ?? options.rollConfig?.options?.["automated-conditions-5e"]
                        ?? options.roll?.options?.["automated-conditions-5e"]
                        ?? null;
                    if (ac5eConfig?.optinSelected) {
                        const optinIdMatch = rawVal.match(/(?:^|;)\s*optinId\s*[:=]\s*([^;]+)/i);
                        const optinId = optinIdMatch ? optinIdMatch[1].trim() : null;
                        const fakeEntry = { id: effect.id, optinId, optin: true, forceOptin: false };
                        if (!isAc5eOptinActive(fakeEntry, ac5eConfig.optinSelected)) continue;
                    }
                }

                const parsed = parseAc5eBonusChange(rawVal, rollData);
                if (!parsed) continue;

                // Damage type filtering: if both roll and change specify damage types, target must be included
                if (targetDamageType && parsed.damageTypes?.length && !parsed.damageTypes.includes(targetDamageType)) {
                    continue;
                }
                if (targetDamageType && parsed.damageType && !parsed.damageTypes?.length && parsed.damageType !== targetDamageType) {
                    continue;
                }

                // If label was already claimed, skip
                const label = parsed.customName || effect.name;
                if (claimedEffectIds && label && claimedEffectIds.has(label.toLowerCase())) {
                    continue;
                }

                // Match against target formula or numeric value
                const matchesFormula = targetStr && (
                    parsed.cleanFormula.toLowerCase() === targetStr
                    || parsed.evaluatedStr.toLowerCase() === targetStr
                );
                const evalNum = Number(parsed.evaluatedStr);
                const matchesNum = hasTargetNum && !isNaN(evalNum) && Math.abs(evalNum) === Math.abs(targetNum);

                if (matchesFormula || matchesNum) {
                    if (claimedEffectIds) {
                        claimedEffectIds.add(effect.id);
                        if (effect.uuid) claimedEffectIds.add(effect.uuid);
                        if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                        if (label) claimedEffectIds.add(label.toLowerCase());
                    }
                    return label;
                }
                continue;
            }

            // 2. dnd5e rule changes must target this roll's category and pass their conditions
            if (!ruleChangeAppliesToDamageRoll(effect, change, { damageType: targetDamageType, rollData: conditionRollData })) continue;

            // 3. Standard 5e damage bonus keys (and dnd5e "damage"/"healing" rule keys)
            if (!DAMAGE_KEY_REGEX.test(key) && !keyLower.includes("damage") && keyLower !== "healing") continue;

            const strippedVal = rawVal.replace(/^[+-]\s*/, "").trim().toLowerCase();

            // Extract any bracketed damage type from standard change (e.g. "2[fire]" or "1d4[radiant]")
            const stdTypeMatch = rawVal.match(/\[([a-zA-Z0-9_-]+)\]/);
            const stdDamageType = stdTypeMatch ? stdTypeMatch[1].toLowerCase() : null;

            if (targetDamageType && stdDamageType && stdDamageType !== targetDamageType) {
                continue;
            }

            const cleanVal = strippedVal.replace(/\[[^\]]+\]/g, "").trim();

            // If the roll is a synthetic bonus roll or secondary damage roll,
            // generic weapon attack bonuses (bonuses.mwak.damage / rolls.damage.mwak.bonus)
            // that don't specify this damage type should NOT match it
            const isSecondaryOrSynthetic = isSynthetic || (options.isBase === false);
            if (isSecondaryOrSynthetic && !stdDamageType && (/bonuses\.(?:[mr][ws]ak|weapon|all)\.damage/i.test(key) || /rolls\.damage\.(?:[mr][ws]ak|weapon|all)\.bonus/i.test(key))) {
                continue;
            }

            if (claimedEffectIds && (
                claimedEffectIds.has(effect.id)
                || (effect.uuid && claimedEffectIds.has(effect.uuid))
                || (effect.name && claimedEffectIds.has(effect.name.toLowerCase()))
            )) {
                continue;
            }

            // Direct formula string comparison (e.g. "@scale.barbarian.rage-damage")
            if (targetStr && (cleanVal === targetStr || strippedVal === targetStr || rawVal.toLowerCase() === targetStr)) {
                if (claimedEffectIds) {
                    claimedEffectIds.add(effect.id);
                    if (effect.uuid) claimedEffectIds.add(effect.uuid);
                    if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                }
                return effect.name;
            }

            // Resolve rollData in the change value
            let evaluatedStr = cleanVal;
            if (evaluatedStr.includes("@")) {
                try {
                    evaluatedStr = Roll.replaceFormulaData(cleanVal, rollData).replace(/^[+-]\s*/, "").trim().toLowerCase();
                } catch {
                    // Ignore formula evaluation errors
                }
            }
            if (evaluatedStr && !evaluatedStr.includes("d") && /[+\-*/]/.test(evaluatedStr)) {
                try {
                    const mathResult = Roll.safeEval(evaluatedStr);
                    if (mathResult !== undefined && !isNaN(mathResult)) {
                        evaluatedStr = String(mathResult);
                    }
                } catch {
                    // Ignore safeEval error
                }
            }

            // String match after rollData replacement
            if (targetStr && evaluatedStr === targetStr) {
                if (claimedEffectIds) {
                    claimedEffectIds.add(effect.id);
                    if (effect.uuid) claimedEffectIds.add(effect.uuid);
                    if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                }
                return effect.name;
            }

            // Numeric comparison if target is numeric
            if (hasTargetNum) {
                const evalNum = Number(evaluatedStr);
                if (!isNaN(evalNum) && Math.abs(evalNum) === Math.abs(targetNum)) {
                    if (claimedEffectIds) {
                        claimedEffectIds.add(effect.id);
                        if (effect.uuid) claimedEffectIds.add(effect.uuid);
                        if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                    }
                    return effect.name;
                }
            }
        }
    }

    // Fallback for Rage effects: the Rage item's identifier, English name for effects without that origin
    for (const effect of effects) {
        if (effect.disabled || effect.isSuppressed) continue;
        if (claimedEffectIds && (
            claimedEffectIds.has(effect.id)
            || (effect.uuid && claimedEffectIds.has(effect.uuid))
            || (effect.name && claimedEffectIds.has(effect.name.toLowerCase()))
        )) continue;
        if (matchesEffect(effect, RAGE_MATCHER)) {
            if (hasTargetNum) {
                const rageScale = actor.system?.scale?.barbarian?.["rage-damage"]?.value
                    ?? actor.system?.scale?.barbarian?.["rage-damage"]
                    ?? null;
                const rageNum = rageScale !== null ? Number(rageScale) : null;
                if (rageNum !== null && !isNaN(rageNum) && Math.abs(rageNum) === Math.abs(targetNum)) {
                    if (claimedEffectIds) {
                        claimedEffectIds.add(effect.id);
                        if (effect.uuid) claimedEffectIds.add(effect.uuid);
                        if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                    }
                    return effect.name;
                }
            }
            if (targetStr.includes("rage")) {
                if (claimedEffectIds) {
                    claimedEffectIds.add(effect.id);
                    if (effect.uuid) claimedEffectIds.add(effect.uuid);
                    if (effect.name) claimedEffectIds.add(effect.name.toLowerCase());
                }
                return effect.name;
            }
        }
    }

    return null;
}
