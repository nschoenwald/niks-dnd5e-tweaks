/**
 * Detailed Roll Breakdown Overlay: Tags the formula parts of a roll while dnd5e builds it, and splits typed bonus damage.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { isFeatureActive } from "../../../context.js";
import { ABILITY_SHORTHANDS, getExplicitDamageTypeFromPart } from "./labels.js";
import { detectActiveEffectSource, findActiveEffectForDamageBonus, findMatchingActorEffect, isAc5eOptinActive, isStandardDamageOrAttributeTag } from "./effect-sources.js";

/**
 * Splits a composite formula string on top-level addition and subtraction operators (+ and -),
 * respecting nested parentheses, bracket tags and hyphenated roll data paths.
 *
 * @param {string} formulaStr
 * @returns {string[]}
 */
export function splitAdditiveFormulaParts(formulaStr) {
    if (typeof formulaStr !== "string") return [formulaStr];
    const parts = [];
    let depth = 0;
    let current = "";
    // Inside an @-reference, "-" belongs to the key (e.g. "@scale.barbarian.rage-damage"),
    // matching Foundry's own Roll.replaceFormulaData pattern /@([a-z.0-9_-]+)/i.
    let inDataPath = false;
    for (let i = 0; i < formulaStr.length; i++) {
        const char = formulaStr[i];
        if (char === "@") inDataPath = true;
        else if (inDataPath && !/[\w.-]/.test(char)) inDataPath = false;

        if (char === "[" || char === "(") depth++;
        else if (char === "]" || char === ")") depth = Math.max(0, depth - 1);

        if (depth === 0 && !inDataPath && (char === "+" || char === "-") && current.trim()) {
            parts.push(current.trim());
            current = char === "-" ? "-" : "";
        } else {
            current += char;
        }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
}

/**
 * Inspects a pending damage roll configuration and splits any formula parts that declare an
 * explicit damage type differing from the parent roll's damage type into their own distinct
 * roll configuration entry (e.g. `1d8[radiant]` from Radiant Strikes / Divine Favor).
 *
 * @param {DamageRollProcessConfiguration} config
 * @param {DamageRollDialogConfiguration} [dialog]
 * @param {DamageRollMessageConfiguration} [message]
 */
export function splitTypedDamageParts(config, dialog, message) {
    if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
    if (!config?.rolls?.length) return;

    const newRolls = [];
    for (const rollConfig of config.rolls) {
        if (!Array.isArray(rollConfig.parts) || rollConfig.parts.length === 0) {
            newRolls.push(rollConfig);
            continue;
        }

        // Avoid re-splitting conditional damage rolls, AC5e synthetic bonus rolls, or already split rolls
        if (
            rollConfig.options?._nd5tTypedBonus
            || rollConfig.options?._nd5tConditionalId
            || rollConfig.options?.["automated-conditions-5e"]?.syntheticBonusRoll
            || rollConfig.options?.ac5e?.syntheticBonusRoll
        ) {
            newRolls.push(rollConfig);
            continue;
        }

        const baseType = (typeof rollConfig.options?.type === "string") ? rollConfig.options.type.trim().toLowerCase() : "";

        // Flatten any composite formula parts by top-level addition/subtraction
        const flattenedParts = [];
        for (const rawPart of rollConfig.parts) {
            if (typeof rawPart === "string" && (rawPart.includes("+") || rawPart.includes("-")) && rawPart.includes("[")) {
                flattenedParts.push(...splitAdditiveFormulaParts(rawPart));
            } else {
                flattenedParts.push(rawPart);
            }
        }

        const partsToKeep = [];
        const typedPartsByType = new Map(); // damageType -> string[]

        for (const part of flattenedParts) {
            const detectedType = getExplicitDamageTypeFromPart(part);
            if (detectedType && detectedType !== baseType) {
                if (!typedPartsByType.has(detectedType)) {
                    typedPartsByType.set(detectedType, []);
                }
                typedPartsByType.get(detectedType).push(part);
            } else {
                partsToKeep.push(part);
            }
        }

        if (!typedPartsByType.size) {
            rollConfig.parts = flattenedParts;
            newRolls.push(rollConfig);
            continue;
        }

        // If all parts were typed and belong to a single new type, retype rollConfig in-place
        if (partsToKeep.length === 0 && typedPartsByType.size === 1) {
            const [singleType, parts] = typedPartsByType.entries().next().value;
            rollConfig.parts = parts;
            rollConfig.options = rollConfig.options ?? {};
            rollConfig.options.type = singleType;
            rollConfig.options.types = [singleType];
            if (rollConfig.data?.roll?.damage) {
                rollConfig.data.roll.damage.type = singleType;
            }
            newRolls.push(rollConfig);
            continue;
        }

        // Keep remaining parts in rollConfig (if any)
        if (partsToKeep.length > 0) {
            rollConfig.parts = partsToKeep;
            newRolls.push(rollConfig);
        }

        // Create new roll configurations for each distinct typed damage part
        for (const [damageType, parts] of typedPartsByType.entries()) {
            const newRollConfig = foundry.utils.deepClone(rollConfig);
            newRollConfig.parts = parts;

            newRollConfig.options = newRollConfig.options ?? {};
            newRollConfig.options.type = damageType;
            newRollConfig.options.types = [damageType];
            newRollConfig.options._nd5tTypedBonus = true;

            newRollConfig.data = newRollConfig.data ?? {};
            if (newRollConfig.data.roll?.damage) {
                newRollConfig.data.roll.damage.type = damageType;
            }

            // Propagate critical hit flag if present on parent process config or roll
            if (config.isCritical || rollConfig.options?.isCritical || rollConfig.data?.roll?.isCritical) {
                newRollConfig.options.isCritical = true;
                foundry.utils.setProperty(newRollConfig, "data.roll.isCritical", true);
            }

            newRolls.push(newRollConfig);
        }
    }

    config.rolls = newRolls;
}

/**
 * Proactively tag roll configuration parts with bracketed flavor tags
 * during roll creation (e.g. @mod[STR], @prof[PB], @reductions.exhaustion[Exhaustion 1]).
 *
 * Foundry natively parses bracketed syntax [flavor] into term.options.flavor,
 * which persists through database storage and chat rendering.
 *
 * @param {object} processConfig - Full rolling process configuration.
 * @param {object} rollConfig    - Current roll configuration being built.
 * @param {number} [index=0]     - Index of the roll being prepared within processConfig.
 * @param {object} [hookOptions] - Additional hook options including app and formData.
 */
export function tagRollConfigParts(processConfig, rollConfig, index = 0, hookOptions = null) {
    if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
    if (!rollConfig?.parts || !Array.isArray(rollConfig.parts)) return;

    const data = rollConfig.data ?? {};
    const actor = processConfig?.subject?.actor
        ?? (processConfig?.subject instanceof Actor ? processConfig.subject : null)
        ?? processConfig?.actor
        ?? rollConfig?.options?.actor
        ?? rollConfig?.data?.actor
        ?? null;

    const hookNames = (Array.isArray(processConfig?.hookNames) ? processConfig.hookNames : []).map(h => String(h).toLowerCase());
    const rollType = String(rollConfig?.options?.type ?? data.roll?.damage?.type ?? data.roll?.type ?? "").toLowerCase();
    const isInitiative = hookNames.includes("initiativedialog")
        || hookNames.includes("initiative")
        || rollType === "initiative"
        || String(rollConfig?.options?.flavor ?? "").toLowerCase().includes("initiative");

    const isDamage = !isInitiative && Boolean(
        hookNames.includes("damage")
        || (rollType && Boolean(CONFIG.DND5E?.damageTypes?.[rollType] || CONFIG.DND5E?.healingTypes?.[rollType]))
        || (Array.isArray(rollConfig?.options?.types) && rollConfig.options.types.some(t => CONFIG.DND5E?.damageTypes?.[t] || CONFIG.DND5E?.healingTypes?.[t]))
        || (processConfig?.subject?.type === "damage")
    );

    // Identify ability shorthand
    let rawAbility = data.roll?.ability
        || rollConfig.options?.ability
        || processConfig?.ability
        || processConfig?.subject?.attack?.ability
        || processConfig?.subject?.ability
        || processConfig?.subject?.item?.system?.ability
        || null;

    if (!rawAbility && actor?.system?.abilities && data.mod !== undefined) {
        const modNum = Number(data.mod);
        const matchedKey = Object.keys(ABILITY_SHORTHANDS).find(key => actor.system.abilities[key]?.mod === modNum);
        if (matchedKey) rawAbility = matchedKey;
    }

    const abilityKey = String(rawAbility || "mod").toLowerCase();
    const abilityLabel = ABILITY_SHORTHANDS[abilityKey] ?? (abilityKey === "mod" ? "MOD" : abilityKey.toUpperCase());

    // Identify exhaustion level
    const exhaustionLevel = actor?.system?.attributes?.exhaustion
        ?? processConfig?.subject?.system?.attributes?.exhaustion
        ?? 1;

    // Identify proficiency level
    const profTerm = rollConfig.options?.profTerm ?? data.prof;
    const isExpertise = Number(data.roll?.proficient) === 2
        || String(profTerm).includes("* 2")
        || String(profTerm).includes("2 *");
    const isHalf = Number(data.roll?.proficient) === 0.5
        || String(profTerm).includes("/ 2")
        || String(profTerm).includes("* 0.5");
    const pbLabel = isExpertise ? "PB (Expertise)" : (isHalf ? "PB (Half)" : "PB");

    // Claimed effect IDs are tracked across all rolls in the same rolling process configuration
    if (processConfig) {
        if (index === 0 || !processConfig._claimedDamageEffectIds) {
            processConfig._claimedDamageEffectIds = new Set();
        }
    }
    const claimedEffectIds = processConfig?._claimedDamageEffectIds ?? new Set();

    // Pre-populate claimedEffectIds from any parts that already contain flavor tags
    const partsToScan = [];
    if (index === 0 && Array.isArray(processConfig?.rolls)) {
        for (const r of processConfig.rolls) {
            if (Array.isArray(r?.parts)) partsToScan.push(...r.parts);
        }
    } else {
        partsToScan.push(...rollConfig.parts);
    }

    for (const p of partsToScan) {
        if (typeof p !== "string") continue;
        for (const match of p.matchAll(/\[(.*?)\]/g)) {
            const flv = match[1]?.trim().toLowerCase();
            if (!flv || isStandardDamageOrAttributeTag(flv)) continue;
            claimedEffectIds.add(flv);
            const matchedEffect = findMatchingActorEffect(actor, flv);
            if (matchedEffect) {
                claimedEffectIds.add(matchedEffect.id);
                if (matchedEffect.uuid) claimedEffectIds.add(matchedEffect.uuid);
            }
        }
    }

    const rollDamageType = String(
        rollConfig?.options?.type
        ?? (Array.isArray(rollConfig?.options?.types) ? rollConfig.options.types[0] : "")
        ?? data.roll?.damage?.type
        ?? data.roll?.type
        ?? ""
    ).trim().toLowerCase();

    const isSyntheticBonusRoll = Boolean(
        rollConfig?.options?.["automated-conditions-5e"]?.syntheticBonusRoll
        || rollConfig?.options?.ac5e?.syntheticBonusRoll
    );

    const ac5eConfig = processConfig?.["automated-conditions-5e"]
        ?? processConfig?.ac5e
        ?? processConfig?.options?.["automated-conditions-5e"]
        ?? processConfig?.options?.ac5e
        ?? processConfig?.rolls?.[0]?.options?.["automated-conditions-5e"]
        ?? processConfig?.rolls?.[index]?.options?.["automated-conditions-5e"]
        ?? rollConfig?.options?.["automated-conditions-5e"]
        ?? rollConfig?.options?.ac5e
        ?? null;

    rollConfig.parts = rollConfig.parts.map(part => {
        if (typeof part !== "string") return part;
        const trimmed = part.trim();

        // If part already has flavor bracket, do not re-tag
        if (trimmed.includes("[") && trimmed.includes("]")) return part;

        // Extract any leading sign e.g. "+@scale.barbarian.rage-damage", "+4", "-2"
        const signMatch = trimmed.match(/^([+-])\s*(.*)$/);
        const sign = signMatch ? signMatch[1] : "";
        let clean = signMatch ? signMatch[2].trim() : trimmed;

        let modified = false;

        // Attribute tags must only match standalone terms or arithmetic operands (+, -, *, /, %, or in parentheses/commas).
        // They must never match attributes inside dice term definitions or modifiers (e.g. exploding dice "1d8x@mod=8",
        // keep dice "1d8kh@mod", reroll "1d8ro<=@mod", faces "1d@mod", or count "(@mod)d6").
        const lookbehind = "(?<=^|[\\s+\\-*/(%])";
        const lookahead = "(?=$|[\\s+\\-*/%,]|\\)(?!\\s*[dD]))";

        const modRegex = new RegExp(`${lookbehind}@mod${lookahead}`, "g");
        const replacedMod = clean.replace(modRegex, `@mod[${abilityLabel}]`);
        if (replacedMod !== clean) {
            clean = replacedMod;
            modified = true;
        }

        const ablRegex = new RegExp(`${lookbehind}@abilities\\.([a-z]{3})\\.mod${lookahead}`, "gi");
        const replacedAbl = clean.replace(ablRegex, (match, ablKey) => {
            const abl = ABILITY_SHORTHANDS[ablKey.toLowerCase()] ?? ablKey.toUpperCase();
            return `${match}[${abl}]`;
        });
        if (replacedAbl !== clean) {
            clean = replacedAbl;
            modified = true;
        }

        const profRegex = new RegExp(`${lookbehind}@prof${lookahead}`, "g");
        if (profRegex.test(clean)) {
            const isPartExpertise = /\*\s*2\b/.test(clean) || /\b2\s*\*/.test(clean) || isExpertise;
            const isPartHalf = /\/\s*2\b/.test(clean) || /\*\s*0?\.5\b/.test(clean) || isHalf;
            const targetPbLabel = isPartExpertise ? "PB (Expertise)" : (isPartHalf ? "PB (Half)" : pbLabel);
            const replacedProf = clean.replace(new RegExp(`${lookbehind}@prof${lookahead}`, "g"), `@prof[${targetPbLabel}]`);
            if (replacedProf !== clean) {
                clean = replacedProf;
                modified = true;
            }
        }

        if (clean === "@toHit") {
            clean = `${clean}[ATK]`;
            modified = true;
        }

        if (clean === "@extraBonus") {
            const extraVal = String(data.extraBonus ?? "").trim();
            if (!extraVal.includes("[")) {
                clean = `${clean}[Bonus]`;
                modified = true;
            }
        }

        if (clean === "@weaponMagic" || clean === "@magicalBonus") {
            clean = `${clean}[MGC]`;
            modified = true;
        }

        if (clean === "@ammoMagic" || clean === "@ammoBonus") {
            clean = `${clean}[AMMO]`;
            modified = true;
        }

        if (clean === "@cover") {
            const coverVal = Number(data.cover ?? 0);
            const coverText = coverVal === 2 ? "Half Cover" : (coverVal === 5 ? "Three-Quarters Cover" : "Cover");
            clean = `${clean}[${coverText}]`;
            modified = true;
        }

        // (?![\w.-]) stops the key from backtracking to a partial match, e.g. tagging "rage" inside
        // "(@scale.barbarian.rage-damage)d6" and producing "(@scale.barbarian.rage[Rage]-damage)d6".
        const scaleRegex = new RegExp(`${lookbehind}@scale\\.([\\w.-]+)(?![\\w.-])${lookahead}`, "g");
        if (scaleRegex.test(clean)) {
            let scaleHandled = false;
            clean = clean.replace(new RegExp(`${lookbehind}@scale\\.([\\w.-]+)(?![\\w.-])${lookahead}`, "g"), (match, scaleKey) => {
                const scaleVal = foundry.utils.getProperty(data, `scale.${scaleKey}`) ?? "";
                if (String(scaleVal).includes("[")) return match;

                let tag = null;
                if (scaleKey.includes("rage")) {
                    const effectName = (actor && isDamage) ? findActiveEffectForDamageBonus(actor, match, {
                        rollData: data,
                        isDamageRoll: isDamage,
                        damageType: rollDamageType,
                        claimedEffectIds
                    }) : null;
                    tag = effectName || "Rage";
                }
                else if (scaleKey.includes("sneak-attack")) tag = "Sneak Attack";
                else if (scaleKey.includes("divine-strike")) tag = "Divine Strike";
                else if (scaleKey.includes("brutal-strike")) tag = "Brutal Strike";
                else if (scaleKey.includes("inspiration")) tag = "Bardic Inspiration";
                else {
                    const parts = scaleKey.split(".");
                    tag = parts[parts.length - 1].replace(/-/g, " ").capitalize();
                }
                scaleHandled = true;
                return `${match}[${tag}]`;
            });
            if (scaleHandled) modified = true;
        }

        if (clean.startsWith("@reductions.")) {
            const statusKey = clean.replace("@reductions.", "");
            if (statusKey === "exhaustion") {
                return `@reductions.exhaustion[Exhaustion ${exhaustionLevel}]`;
            }
            const statusLabel = CONFIG.DND5E?.conditionTypes?.[statusKey]?.label
                ? game.i18n.localize(CONFIG.DND5E.conditionTypes[statusKey].label)
                : statusKey.capitalize();
            return `@reductions.${statusKey}[${statusLabel}]`;
        }

        if (clean === "@situational") {
            const sitVal = String(data.situational ?? "").trim();
            // If the user already provided their own flavor brackets (e.g. 1d6[necrotic]), don't append [Situational]
            // which causes double-bracket syntax errors in Foundry's RollParser: 1d6[necrotic][Situational]
            if (sitVal.includes("[")) return part;
            clean = `${clean}[Situational]`;
            modified = true;
        }

        if (clean === "@bonus") {
            const bonusVal = String(data.bonus ?? "").trim();
            if (bonusVal.includes("[")) return part;
            clean = `${clean}[Item Bonus]`;
            modified = true;
        }

        if (clean === "@ruleBonus") {
            const ruleVal = String(data.ruleBonus ?? "").trim();
            if (ruleVal.includes("[")) return part;
            const effectName = detectActiveEffectSource(actor, data.ruleBonus, processConfig, rollConfig);
            const tag = effectName || "Bonus";
            clean = `${clean}[${tag}]`;
            modified = true;
        }

        // Check if this part matches an active effect damage bonus on the actor (strictly for damage rolls)
        if (!modified && actor && isDamage) {
            const cleanKey = clean.replace(/^@/, "");
            const partVal = data[cleanKey] ?? foundry.utils.getProperty(data, cleanKey);
            if (partVal && String(partVal).includes("[")) return part;

            // 1. Direct AC5e runtime config matching if AC5e configuration is available
            let effectName = null;
            if (ac5eConfig) {
                const bonusEntries = [
                    ...(Array.isArray(ac5eConfig.subject?.bonus) ? ac5eConfig.subject.bonus : []),
                    ...(Array.isArray(ac5eConfig.opponent?.bonus) ? ac5eConfig.opponent.bonus : [])
                ];
                const optinSelected = ac5eConfig.optinSelected ?? {};
                for (const entry of bonusEntries) {
                    if (!entry) continue;
                    if (!isAc5eOptinActive(entry, optinSelected)) continue;

                    const entryKey = entry.id || entry.effectUuid || entry.name;
                    if (
                        (entry.id && claimedEffectIds.has(entry.id))
                        || (entry.effectUuid && claimedEffectIds.has(entry.effectUuid))
                        || (entry.name && claimedEffectIds.has(entry.name.toLowerCase()))
                        || (entry.customName && claimedEffectIds.has(entry.customName.toLowerCase()))
                        || (entryKey && claimedEffectIds.has(entryKey))
                    ) continue;

                    let entryTypes = Array.isArray(entry.requiredDamageTypes) ? entry.requiredDamageTypes.map(t => String(t).toLowerCase()) : [];
                    if (Array.isArray(entry.types)) entryTypes.push(...entry.types.map(t => String(t).toLowerCase()));
                    if (Array.isArray(entry.damageTypes)) entryTypes.push(...entry.damageTypes.map(t => String(t).toLowerCase()));
                    if (typeof entry.damageType === "string") entryTypes.push(entry.damageType.toLowerCase());

                    const rawBonus = String(entry.bonus ?? "");
                    for (const typeMatch of rawBonus.matchAll(/\[([a-zA-Z0-9_,\s-]+)\]/g)) {
                        entryTypes.push(...typeMatch[1].split(",").map(t => t.trim().toLowerCase()));
                    }
                    entryTypes = Array.from(new Set(entryTypes.filter(Boolean)));
                    if (rollDamageType && entryTypes.length && !entryTypes.includes(rollDamageType)) continue;

                    const cleanBonus = rawBonus.replace(/\[[^\]]+\]/g, "").replace(/^[+-]\s*/, "").trim();
                    let evaluatedBonus = cleanBonus;
                    if (cleanBonus.includes("@") && data) {
                        try {
                            evaluatedBonus = Roll.replaceFormulaData(cleanBonus, data).replace(/^[+-]\s*/, "").trim();
                        } catch {
                            // Keep cleanBonus
                        }
                    }
                    const numBonus = Number(evaluatedBonus);
                    const numClean = Number(clean);
                    const hasValidCleanNum = clean !== "" && !isNaN(numClean) && Number.isFinite(numClean) && numClean !== 0;
                    const hasValidBonusNum = !isNaN(numBonus) && Number.isFinite(numBonus) && numBonus !== 0;
                    const matches = (cleanBonus && cleanBonus.toLowerCase() === clean.toLowerCase())
                        || (evaluatedBonus && evaluatedBonus.toLowerCase() === clean.toLowerCase())
                        || (hasValidCleanNum && hasValidBonusNum && numBonus === numClean);

                    if (matches) {
                        effectName = entry.customName || entry.name || entry.label?.replace(/\s*\([^)]*\)\s*$/, "") || entry.label;
                        if (entryKey) claimedEffectIds.add(entryKey);
                        if (entry.id) claimedEffectIds.add(entry.id);
                        if (entry.effectUuid) claimedEffectIds.add(entry.effectUuid);
                        if (entry.name) claimedEffectIds.add(entry.name.toLowerCase());
                        if (entry.customName) claimedEffectIds.add(entry.customName.toLowerCase());
                        if (effectName) claimedEffectIds.add(effectName.toLowerCase());
                        break;
                    }
                }
            }

            // 2. ActiveEffect change matching on the actor
            if (!effectName) {
                effectName = findActiveEffectForDamageBonus(actor, clean, {
                    rollData: data,
                    isDamageRoll: isDamage,
                    damageType: rollDamageType,
                    isSyntheticBonus: isSyntheticBonusRoll,
                    isBase: (index === 0),
                    rollConfig,
                    processConfig,
                    claimedEffectIds
                });
            }

            if (effectName) {
                clean = `${clean}[${effectName}]`;
                modified = true;
                claimedEffectIds.add(effectName.toLowerCase());
            }
        }

        if (modified) {
            return sign === "-" ? `-${clean}` : clean;
        }

        return part;
    });
}
