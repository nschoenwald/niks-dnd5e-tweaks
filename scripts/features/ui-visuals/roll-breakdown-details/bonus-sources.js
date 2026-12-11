/**
 * Detailed Roll Breakdown Overlay: Exact sources of the bonuses, roll modes and minimums dnd5e combines into a roll.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * dnd5e 6.1 adds the bonus fields (`system.rolls.attack.bonus`, `system.abilities.str.check.roll.bonus`…) and the
 * Active Effect rules (`attack:bonus`, `check:advantage`, `save:minimum`…) of a d20 roll up in
 * `D20RollModificationField.combineFields` and hands the roll a single `@ruleBonus` (or `@deathBonus`,
 * `@concentrationBonus`). A wrapper around that method records every call; which effect gave which piece is worked
 * out only for the call a roll looks up (the others come from data preparation and are never used). When
 * dnd5e builds the roll (`dnd5e.postBuildRollConfig`), the lump part is replaced with one tagged part per source
 * (`1d4[Bless] + 1[Cloak of Protection]`), provided the pieces add up to exactly what dnd5e combined. Roll modes and
 * minimums / maximums go into the roll's options for the breakdown's notes.
 *
 * Damage rolls take their rule bonuses from `damage:bonus` rules, each rule used by the first damage part it fits.
 * The same consumption is replayed per part to know which rules a part's `@ruleBonus` holds. The actor's raw damage
 * bonus (`system.rolls.damage.<type>.bonus`) is split by the effects that built it.
 */
import { isFeatureActive, debug } from "../../../context.js";
import { patchMethod } from "../../../utils/patch-helper.js";
import { breakdownLabel } from "./labels.js";

/** Path to dnd5e's (unexported) D20RollModificationField class through a field that uses it. */
const COMBINE_FIELDS_TARGET = "CONFIG.Actor.dataModels.character.schema.fields.rolls.fields.attack.constructor.combineFields";

/** The roll data keys dnd5e uses for the combined bonus of a roll. */
const LUMP_KEYS = ["ruleBonus", "deathBonus", "concentrationBonus"];

/** How many recorded combineFields calls are kept. A roll dialog may sit open a while before it builds the roll. */
const MAX_RECORDS = 40;

/**
 * Recorded combineFields calls, newest last. Only the inputs are kept; the sources (`pieces`, `modes`, `range`) are
 * worked out by `describeRecord` when a roll looks the record up. dnd5e also calls combineFields while it prepares
 * every attack activity (`getAttackData` for the to-hit label), so most records are never needed.
 * @type {Array<{ actor: Actor, category: string|null, keyPaths: string[], bonus: string, model: DataModel,
 *   rules: object, result: object, described: boolean, pieces?: BonusPiece[]|null, modes?: ModeSources|null,
 *   range?: RangeSources|null }>}
 */
const _records = [];

/**
 * Damage rule consumption replayed per rolling process.
 * @type {WeakMap<object, { rules: object[], consumed: Set<object> }>}
 */
const _damageRuleState = new WeakMap();

/**
 * @typedef {object} BonusPiece
 * @property {string} value  Formula of this piece.
 * @property {string} label  Where it comes from.
 */

/**
 * @typedef {object} ModeSources
 * @property {string[]} advantage     Sources of advantage.
 * @property {string[]} disadvantage  Sources of disadvantage.
 */

/**
 * @typedef {object} RangeSources
 * @property {Array<{ value: number, label: string }>} minimum
 * @property {Array<{ value: number, label: string }>} maximum
 */

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/**
 * A flavor-safe label: no brackets, single line.
 * @param {string} label
 * @returns {string}
 */
export function cleanSourceLabel(label) {
    return String(label ?? "").replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * The name to show for the effect behind a change or rule.
 * @param {ActiveEffect} effect
 * @returns {string}
 */
function effectLabel(effect) {
    if (!effect) return "";
    return cleanSourceLabel(effect.name || effect.sourceName || "");
}

/**
 * Split a formula into its top-level additive terms, each with its sign (`"1d4 + 2 - @x"` → `["1d4", "2", "-@x"]`).
 * Parentheses, brackets and function calls stay whole.
 * @param {string} formula
 * @returns {string[]}
 */
export function splitTopLevelTerms(formula) {
    const terms = [];
    let depth = 0;
    let bracket = 0;
    let current = "";
    let sign = "";
    const push = () => {
        const t = current.trim();
        if (t) terms.push(sign === "-" ? `-${t}` : t);
        current = "";
    };
    const s = String(formula ?? "");
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === "(") depth++;
        else if (ch === ")") depth--;
        else if (ch === "[") bracket++;
        else if (ch === "]") bracket--;
        if ((ch === "+" || ch === "-") && depth === 0 && bracket === 0) {
            // A sign right after an operator or at the start belongs to the next term
            if (!current.trim()) {
                if (ch === "-") sign = sign === "-" ? "" : "-";
                continue;
            }
            push();
            sign = ch === "-" ? "-" : "";
            continue;
        }
        current += ch;
    }
    push();
    return terms;
}

/**
 * Normalized multiset key of a formula's additive terms, to compare formulas that differ only in order or spacing.
 * @param {string[]} formulas
 * @returns {string}
 */
function termsKey(formulas) {
    return formulas
        .flatMap(f => splitTopLevelTerms(f))
        .map(t => t.replace(/\s+/g, ""))
        .filter(t => t && t !== "0")
        .sort()
        .join("|");
}

/**
 * The label of a bonus field on the actor's data model, localized, or the generic "Bonus".
 * @param {Actor} actor
 * @param {string} keyPath  Path of the roll field (e.g. `rolls.attack.mwak`).
 * @returns {string}
 */
function fieldLabel(actor, keyPath) {
    const generic = game.i18n.localize("DND5E.Bonus");
    try {
        const field = actor?.system?.schema?.getField?.(`${keyPath}.bonus`);
        const key = field?.label;
        if (key && game.i18n.has(key)) return cleanSourceLabel(game.i18n.localize(key));
    } catch {
        // Fall through to the generic label
    }
    return generic;
}

/**
 * Applied changes of the actor's effects that target a data path.
 * @param {Actor} actor
 * @param {string} target       Full path (e.g. `system.rolls.attack.bonus`).
 * @param {object} [options]
 * @param {boolean} [options.addOnly=true]  Only "add" changes.
 * @returns {Array<{ change: object, effect: ActiveEffect }>}
 */
function appliedChanges(actor, target, { addOnly = true } = {}) {
    const out = [];
    if (!actor?.allApplicableEffects) return out;
    const shim = CONFIG.ActiveEffect?.documentClass?.SHIM_FIELDS ?? {};
    for (const effect of actor.allApplicableEffects()) {
        if (effect.disabled || effect.isSuppressed) continue;
        for (const change of effect.changes ?? []) {
            if ((shim[change.key]?.key ?? change.key) !== target) continue;
            if (!change.applied) continue;
            if (addOnly && change.type !== "add") continue;
            out.push({ change, effect });
        }
    }
    return out;
}

/**
 * The pieces a bonus formula field is made of: its own value (typed on the sheet) and the effects that add to it.
 * Falls back to one piece with the field's label when the pieces don't add up to the field's value.
 * @param {Actor} actor
 * @param {string} keyPath    Path of the roll field without `system.` (e.g. `rolls.attack`).
 * @param {string} value      The field's prepared bonus.
 * @returns {BonusPiece[]}
 */
export function fieldBonusPieces(actor, keyPath, value) {
    const label = fieldLabel(actor, keyPath);
    const total = String(value ?? "").trim();
    if (!total) return [];
    const pieces = [];
    const own = String(foundry.utils.getProperty(actor?.system?._source ?? {}, `${keyPath}.bonus`) ?? "").trim();
    if (own) pieces.push({ value: own, label });
    for (const { change, effect } of appliedChanges(actor, `system.${keyPath}.bonus`)) {
        const v = String(change.value ?? "").trim();
        if (v) pieces.push({ value: v, label: effectLabel(effect) || label });
    }
    if (pieces.length && termsKey(pieces.map(p => p.value)) === termsKey([total])) return pieces;
    return [{ value: total, label }];
}

/**
 * The rules of a category that pass their conditions, as dnd5e collects them.
 * @param {string} rule      Rule target and type (e.g. `attack:bonus`).
 * @param {object} rules     dnd5e's rules details: `{ actor, item, rollData }`.
 * @returns {object[]}
 */
function collectRules(rule, { actor, item, rollData } = {}) {
    const AppliedRules = dnd5e?.documents?.AppliedRules;
    if (!AppliedRules || !actor) return [];
    try {
        return AppliedRules.collect(rule, actor, item).filterWith(rollData).toArray();
    } catch (err) {
        debug("Roll Breakdown | collecting rules failed", rule, err);
        return [];
    }
}

/**
 * Value of a rule as dnd5e reads it (`r.value ?? r`), or null when empty.
 * @param {object} rule
 * @returns {string|null}
 */
function ruleValue(rule) {
    const v = rule?.value ?? rule;
    if (v === "" || v == null || typeof v === "object") return null;
    return String(v);
}

/* -------------------------------------------- */
/*  Recording                                   */
/* -------------------------------------------- */

/**
 * Record one combineFields call: only what `findRecord` tests (actor, key paths, combined bonus) and the inputs.
 * @param {DataModel} model
 * @param {string[]} keyPaths
 * @param {object} rules
 * @param {object} result   What combineFields returned.
 * @returns {object}
 */
function recordCall(model, keyPaths, rules, result) {
    return {
        actor: model?.parent ?? null,
        category: rules?.actor ? rules.category : null,
        keyPaths: [...keyPaths],
        bonus: String(result?.bonus ?? ""),
        model, rules, result,
        described: false
    };
}

/**
 * Work out the sources of a recorded combineFields call, once. Called when a roll uses the record, right after
 * dnd5e combined the fields for it, so the actor's effects are still the ones the call saw.
 * @param {object} record   From `recordCall`.
 * @returns {object}        The same record, with `pieces`, `modes` and `range`.
 */
function describeRecord(record) {
    if (record.described) return record;
    record.described = true;
    record.pieces = null;
    record.modes = null;
    record.range = null;
    try {
        Object.assign(record, describeSources(record));
    } catch (err) {
        debug("Roll Breakdown | describing combineFields call failed", err);
    }
    return record;
}

/**
 * The bonus pieces, roll mode sources and minimum / maximum sources of a recorded call.
 * @param {object} record
 * @returns {{ pieces: BonusPiece[]|null, modes: ModeSources|null, range: RangeSources|null }}
 */
function describeSources({ actor, category, keyPaths, bonus, model, rules, result }) {
    // Bonus: rules first, then the fields, as `toFormula(parts)` joins them
    let pieces = null;
    if (bonus) {
        pieces = [];
        if (category) {
            for (const r of collectRules(`${category}:bonus`, rules)) {
                const v = ruleValue(r);
                if (v) pieces.push({ value: v, label: effectLabel(r.effect) || game.i18n.localize("DND5E.Bonus") });
            }
        }
        for (const kp of keyPaths) {
            const data = foundry.utils.getProperty(model, kp) ?? {};
            if (data.bonus) pieces.push(...fieldBonusPieces(actor, kp, data.bonus));
        }
        if (termsKey(pieces.map(p => p.value)) !== termsKey([bonus])) pieces = null;
    }

    // Roll modes
    const modes = { advantage: [], disadvantage: [] };
    const addMode = (value, label) => {
        if (!label) return;
        const n = Number(value);
        const v = String(value).trim();
        if (n > 0 || v === "=1" || v === "=+1") modes.advantage.push(label);
        else if (n < 0 || v === "=-1") modes.disadvantage.push(label);
    };
    for (const kp of keyPaths) {
        const src = foundry.utils.getProperty(model?._source ?? {}, `${kp}.mode`);
        if (src === 1 || src === -1) addMode(src, breakdownLabel("SheetSetting"));
        for (const { change, effect } of appliedChanges(actor, `system.${kp}.mode`, { addOnly: false })) {
            addMode(change.value, effectLabel(effect));
        }
    }
    if (category) {
        for (const r of collectRules(`${category}:advantage`, rules)) addMode(ruleValue(r), effectLabel(r.effect));
    }
    const hasModes = modes.advantage.length || modes.disadvantage.length;

    // Minimum / maximum
    const range = { minimum: [], maximum: [] };
    if (Number.isFinite(result?.minimum) || Number.isFinite(result?.maximum)) {
        for (const kind of ["minimum", "maximum"]) {
            const short = kind === "minimum" ? "min" : "max";
            for (const kp of keyPaths) {
                const own = foundry.utils.getProperty(model?._source ?? {}, `${kp}.${short}`);
                if (Number.isFinite(own)) range[kind].push({ value: own, label: breakdownLabel("SheetSetting") });
                for (const { change, effect } of appliedChanges(actor, `system.${kp}.${short}`, { addOnly: false })) {
                    const n = Number(change.value);
                    if (Number.isFinite(n)) range[kind].push({ value: n, label: effectLabel(effect) });
                }
            }
            if (category) {
                for (const r of collectRules(`${category}:${kind}`, rules)) {
                    const n = Number(dnd5e?.utils?.simplifyBonus?.(ruleValue(r) ?? "", rules.rollData) ?? ruleValue(r));
                    if (Number.isFinite(n) && n) range[kind].push({ value: n, label: effectLabel(r.effect) });
                }
            }
        }
    }
    const hasRange = range.minimum.length || range.maximum.length;

    return { pieces, modes: hasModes ? modes : null, range: hasRange ? range : null };
}

/**
 * Wrap dnd5e's D20RollModificationField.combineFields to record where each combined value comes from.
 */
export function patchCombineFields() {
    const ok = patchMethod(COMBINE_FIELDS_TARGET, function (wrapped, model, keyPaths, options = {}, ...rest) {
        const result = wrapped(model, keyPaths, options, ...rest);
        try {
            if (isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails") && model?.parent) {
                _records.push(recordCall(model, keyPaths ?? [], options?.rules ?? {}, result));
                if (_records.length > MAX_RECORDS) _records.splice(0, _records.length - MAX_RECORDS);
            }
        } catch (err) {
            debug("Roll Breakdown | recording combineFields failed", err);
        }
        return result;
    }, "WRAPPER");
    if (!ok) debug("Roll Breakdown | combineFields could not be wrapped; bonus sources fall back to guessing.");
}

/**
 * Newest recorded call for an actor that matches a test.
 * @param {Actor} actor
 * @param {Function} test
 * @returns {object|null}
 */
function findRecord(actor, test) {
    for (let i = _records.length - 1; i >= 0; i--) {
        const r = _records[i];
        if (r.actor !== actor && r.actor?.uuid !== actor?.uuid) continue;
        if (test(r)) return describeRecord(r);
    }
    return null;
}

/* -------------------------------------------- */
/*  Splitting                                   */
/* -------------------------------------------- */

/**
 * Turn bonus pieces into tagged formula parts: `1d4[Bless]`, `-1[Bane]`. A piece with several terms tags each of
 * them; a term that already carries flavor, or is a parenthesized / function expression, is kept as it is.
 * @param {BonusPiece[]} pieces
 * @returns {string[]}
 */
export function piecesToParts(pieces) {
    const parts = [];
    for (const { value, label } of pieces) {
        const tag = cleanSourceLabel(label);
        for (const term of splitTopLevelTerms(value)) {
            if (!tag || term.includes("[") || term.includes("(")) parts.push(term);
            else parts.push(`${term}[${tag}]`);
        }
    }
    return parts;
}

/**
 * Replace a `@key` part whose value is the combined bonus with its tagged pieces.
 * @param {object} rollConfig
 * @param {string} key
 * @param {BonusPiece[]} pieces
 * @returns {boolean}  Whether a part was replaced.
 */
function replaceLumpPart(rollConfig, key, pieces) {
    const idx = rollConfig.parts.findIndex(p => typeof p === "string" && p.trim() === `@${key}`);
    if (idx < 0 || !pieces?.length) return false;
    const parts = piecesToParts(pieces);
    if (!parts.length) return false;
    rollConfig.parts.splice(idx, 1, ...parts);
    return true;
}

/**
 * The actor a rolling process belongs to.
 * @param {object} process
 * @param {object} rollConfig
 * @returns {Actor|null}
 */
function processActor(process, rollConfig) {
    const s = process?.subject;
    return s?.actor ?? (s instanceof Actor ? s : null) ?? process?.actor ?? rollConfig?.options?.actor ?? null;
}

/**
 * The roll field that marks which kind of d20 roll a recorded call belongs to, from the process's hook names.
 * @param {string[]} hookNames
 * @returns {string|null}
 */
function markerKeyPath(hookNames) {
    const names = new Set((hookNames ?? []).map(h => String(h)));
    if (names.has("attack")) return "rolls.attack";
    if (names.has("concentration")) return "attributes.concentration.roll";
    if (names.has("deathSave")) return "attributes.death.roll";
    if (names.has("initiativeDialog") || names.has("initiative")) return "attributes.init.roll";
    if (names.has("save") || names.has("abilitySave")) return "rolls.ability.save";
    if (names.has("skill") || names.has("tool") || names.has("abilityCheck") || names.has("check")) return "rolls.ability.check";
    return null;
}

/**
 * Split the d20 lump bonus and record the roll mode and range sources of a d20 roll.
 * @param {object} process
 * @param {object} rollConfig
 * @param {Actor} actor
 */
function handleD20(process, rollConfig, actor) {
    const data = rollConfig.data ?? {};
    let record = null;
    for (const key of LUMP_KEYS) {
        const value = data[key];
        if (value === undefined || value === null || value === "") continue;
        const rec = findRecord(actor, r => r.bonus === String(value));
        if (!rec) continue;
        record = rec;
        if (rec.pieces && !String(value).includes("[")) replaceLumpPart(rollConfig, key, rec.pieces);
        break;
    }

    // Without a bonus, the newest call for the same kind of roll. Every roll combines its fields afresh (an attack
    // its roll mode before the dialog opens, its bonus and range when the roll is built), and each call works out
    // roll mode and range sources from the same fields and rules.
    if (!record) {
        const marker = markerKeyPath(process?.hookNames);
        if (marker) record = findRecord(actor, r => r.keyPaths.includes(marker));
    }
    rollConfig.options ??= {};
    if (record?.modes) rollConfig.options.nd5tRuleModeSources = foundry.utils.deepClone(record.modes);
    else delete rollConfig.options.nd5tRuleModeSources;
    if (record?.range) rollConfig.options.nd5tRangeSources = foundry.utils.deepClone(record.range);
    else delete rollConfig.options.nd5tRangeSources;
}

/**
 * Split the rule bonus and the actor's raw damage bonus of a damage roll into their sources.
 * @param {object} process
 * @param {object} rollConfig
 * @param {number} index
 * @param {Actor} actor
 */
function handleDamage(process, rollConfig, index, actor) {
    const activity = process?.subject;
    const item = activity?.item ?? null;
    const data = rollConfig.data ?? {};

    // Replay dnd5e's rule consumption: each rule goes to the first damage part it fits
    let state = _damageRuleState.get(process);
    if (index === 0 || !state) {
        const category = activity?.constructor?.damageRuleCategory ?? "damage";
        const AppliedRules = dnd5e?.documents?.AppliedRules;
        const rules = AppliedRules ? AppliedRules.collect(`${category}:bonus`, actor, item).toArray() : [];
        state = { rules, consumed: new Set() };
        _damageRuleState.set(process, state);
    }
    if (data.ruleBonus && !String(data.ruleBonus).includes("[")) {
        const AppliedRules = dnd5e?.documents?.AppliedRules;
        const used = AppliedRules
            ? AppliedRules.createIterator(state.rules).filterWith(data, { consumed: state.consumed }).toArray()
            : [];
        const pieces = used.map(r => ({ value: ruleValue(r), label: effectLabel(r.effect) })).filter(p => p.value);
        if (pieces.length && pieces.map(p => p.value).join(" + ") === String(data.ruleBonus)) {
            replaceLumpPart(rollConfig, "ruleBonus", pieces);
        }
    }

    // The actor's raw damage bonus and the item's damage bonus, added to the first part as plain formulas
    if (index !== 0 || !actor) return;
    const actionType = activity?.getActionType?.(rollConfig.options?.attackMode ?? process.attackMode);
    const kp = actionType ? `rolls.damage.${actionType}` : null;
    const actorBonus = kp ? String(foundry.utils.getProperty(actor.system, `${kp}.bonus`) ?? "").trim() : "";
    const itemBonus = String(item?.system?.damage?.bonus ?? "").trim();
    let actorDone = false;
    let itemDone = false;
    rollConfig.parts = rollConfig.parts.flatMap(part => {
        if (typeof part !== "string" || part.includes("[")) return [part];
        const p = part.trim();
        if (!actorDone && actorBonus && p === actorBonus) {
            actorDone = true;
            return piecesToParts(fieldBonusPieces(actor, kp, actorBonus));
        }
        if (!itemDone && itemBonus && p === itemBonus && item?.name) {
            itemDone = true;
            return piecesToParts([{ value: itemBonus, label: item.name }]);
        }
        return [part];
    });
}

/**
 * `dnd5e.postBuildRollConfig` step: replace combined bonuses with their sources and record roll mode sources.
 * Runs before the formula tagging, which leaves tagged parts alone.
 * @param {object} process
 * @param {object} rollConfig
 * @param {number} [index=0]
 * @param {object} [context]
 * @param {boolean} context.isDamage
 */
export function splitBonusSources(process, rollConfig, index = 0, { isDamage = false } = {}) {
    if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
    if (!Array.isArray(rollConfig?.parts)) return;
    const actor = processActor(process, rollConfig);
    if (!actor) return;
    try {
        if (isDamage) handleDamage(process, rollConfig, index, actor);
        else handleD20(process, rollConfig, actor);
    } catch (err) {
        debug("Roll Breakdown | splitting bonus sources failed", err);
    }
}
