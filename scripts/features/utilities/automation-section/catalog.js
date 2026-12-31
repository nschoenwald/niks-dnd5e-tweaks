/**
 * Automation Section: the automations homebrew can be given through this module's flags.
 *
 * Every entry is one flag (`flags.niks-dnd5e-tweaks.<key>`). Creature traits (`trait`) are actor flags, set by a change
 * of an effect; the others sit on the item or effect itself. The feature files read the flags: keep the values here as
 * they expect them.
 */
import { MODULE_ID } from "../../../context.js";
import { parseListValue } from "../../../utils/list-value.js";
import { getMarkRules } from "../../combat-automation/combat-marks.js";
import { NOUNS, rollingActivity } from "../../combat-automation/projectile-targeting/config.js";

/** @param {string} key @param {object} [data] */
export const t = (key, data) => (data ? game.i18n.format(`ND5T.Automation.${key}`, data)
    : game.i18n.localize(`ND5T.Automation.${key}`));

/**
 * @typedef {object} CatalogField
 * @property {string} id
 * @property {"select"|"multi"|"number"|"text"|"check"} type
 * @property {(doc: Document) => {value: string, label: string}[]} [options]
 * @property {any|((doc: Document) => any)} default
 */

/**
 * @typedef {object} CatalogEntry
 * @property {string} key              Flag key, also the lang key below `ND5T.Automation.Entry`.
 * @property {string} setting          World setting of the feature that reads the flag.
 * @property {string} group            Lang key below `ND5T.Automation.Group`.
 * @property {string[]} [items]        Item types it can be set on.
 * @property {boolean} [effects]       Can be set on an effect.
 * @property {boolean} [trait]         Actor flag, set with an effect's change.
 * @property {CatalogField[]} fields
 * @property {(flag: any) => object} read     Field values of a stored flag.
 * @property {(values: object) => any} write  The flag for field values.
 * @property {(values: object, doc: Document) => string} [summary]  What it does with these values, one sentence.
 * @property {(doc: Document, values: object) => string|null} [problem]  Lang key (`Problem.…`) of what is missing.
 */

const ACTIVITY_ITEMS = ["weapon", "equipment", "consumable", "tool", "feat", "spell"];
const CHARGED_ITEMS = ["weapon", "equipment", "consumable", "tool"];
const TRAIT_ITEMS = ["feat", "weapon", "equipment"];

const byLabel = (a, b) => a.label.localeCompare(b.label, game.i18n.lang);
const texts = (field, values) => values.map(value => ({ value, label: t(`Option.${field}.${value}`) }));
const damageTypes = () => Object.entries(CONFIG.DND5E.damageTypes)
    .map(([value, c]) => ({ value, label: game.i18n.localize(c.label) })).sort(byLabel);
const anyDamage = () => [{ value: "", label: t("Option.AllDamage") }, ...damageTypes()];
const conditions = () => Object.entries(CONFIG.DND5E.conditionTypes).filter(([, c]) => !c.pseudo)
    .map(([value, c]) => ({ value, label: game.i18n.localize(c.name ?? c.label) })).sort(byLabel);
const damageLabel = type => (type ? t("TypedDamage", { type: game.i18n.localize(CONFIG.DND5E.damageTypes[type]?.label ?? type) })
    : t("AnyDamage"));

const hasActivity = (item, test) => Array.from(item.system?.activities ?? []).some(test);
const rollsDamage = a => (a.type === "save") || (a.type === "damage");

/** A trait that is only on or off. */
function _trait(key, setting, extra = {}) {
    return { key, setting, group: "Traits", items: TRAIT_ITEMS, trait: true, fields: [], read: () => ({}), write: () => "true", ...extra };
}

/** Condition ids, comma-separated. */
const CONDITION_LIST = {
    fields: [{ id: "conditions", type: "multi", options: conditions, default: ["charmed"] }],
    read: value => ({ conditions: parseListValue(value).map(c => c.toLowerCase()) }),
    write: v => v.conditions.join(", "),
    problem: (doc, v) => (v.conditions.length ? null : "NoConditions")
};

/** @type {CatalogEntry[]} */
export const CATALOG = [
    {
        key: "projectileSpell", setting: "enableProjectileTargeting", group: "Damage", items: ["spell"],
        fields: [
            { id: "kind", type: "select", options: () => texts("kind", ["attack", "darts"]),
                default: item => (hasActivity(item, a => a.type === "attack") ? "attack" : "darts") },
            { id: "noun", type: "select", default: "Bolt",
                options: () => NOUNS.map(value => ({ value, label: game.i18n.localize(`ND5T.ProjectileTargeting.Noun.${value}.one`) })).sort(byLabel) },
            { id: "count", type: "number", min: 1, max: 30, default: item => (item.system.level ? 3 : 1) },
            { id: "more", type: "select", default: item => (item.system.level ? "slot" : "cantrip"),
                options: item => texts("more", [item.system.level ? "slot" : "cantrip", "none"]) },
            { id: "distinct", type: "check", default: false }
        ],
        read: f => ({ kind: f?.kind ?? "attack", noun: f?.noun ?? "Bolt", count: Number(f?.count) || 1, more: f?.more ?? "none", distinct: Boolean(f?.distinct) }),
        write: v => ({ ...v }),
        summary: (v, item) => {
            const level = Number(item.system.level) || 0;
            if ((v.more === "slot") && level) {
                return [0, 1, 2].filter(i => (level + i) <= 9)
                    .map(i => t("Preview.Slot", { level: level + i, count: v.count + i })).join(" · ");
            }
            if ((v.more === "cantrip") && !level) {
                return [1, 5, 11, 17].map((l, i) => t("Preview.Character", { level: l, count: v.count + i })).join(" · ");
            }
            return t("Preview.Fixed", { count: v.count });
        },
        problem: (item, v) => (rollingActivity({ item, type: null }, v) ? null : ((v.kind === "attack") ? "NoAttack" : "NoDamage"))
    },
    {
        key: "lifesteal", setting: "enableLifesteal", group: "Damage", items: ACTIVITY_ITEMS,
        fields: [
            { id: "type", type: "select", options: anyDamage, default: "" },
            { id: "amount", type: "select", options: () => texts("amount", ["half", "full"]), default: "half" },
            { id: "as", type: "select", options: () => texts("as", ["hp", "temp"]), default: "hp" }
        ],
        read: f => ({ type: f?.type ?? "", amount: f?.half ? "half" : "full", as: f?.temp ? "temp" : "hp" }),
        write: v => ({ type: v.type || null, half: v.amount === "half", temp: v.as === "temp" }),
        summary: v => t("Preview.Lifesteal", {
            damage: damageLabel(v.type), healed: (v.amount === "half") ? 7 : 14, points: t(`Option.as.${v.as}`)
        })
    },
    {
        key: "maxHpDrain", setting: "enableMaxHpReduction", group: "Damage", items: ACTIVITY_ITEMS,
        fields: [{ id: "type", type: "select", options: anyDamage, default: "" }],
        read: f => ({ type: (typeof f === "string") ? f : "" }),
        write: v => v.type || true,
        summary: v => t("Preview.Drain", { damage: damageLabel(v.type) })
    },
    {
        key: "retaliation", setting: "enableRetaliationDamage", group: "Damage", effects: true,
        fields: [
            { id: "formula", type: "text", default: "2d8" },
            { id: "type", type: "select", options: damageTypes, default: "fire" },
            { id: "range", type: "number", min: 0, max: 1000, default: 5 }
        ],
        read: f => ({ formula: String(f?.formula ?? ""), type: f?.type ?? "", range: Number(f?.range) || 0 }),
        write: v => ({ ...v }),
        summary: v => t(v.range ? "Preview.RetaliationRange" : "Preview.Retaliation", {
            formula: v.formula, damage: damageLabel(v.type), range: v.range
        })
    },
    {
        key: "deathBurst", setting: "enableDeathBursts", group: "Damage", items: ["feat"],
        fields: [], read: () => ({}), write: () => true,
        problem: item => (hasActivity(item, rollsDamage) ? null : "NoBurst")
    },
    {
        key: "combatMark", setting: "enableCombatMarks", group: "Effects", effects: true,
        fields: [{ id: "mark", type: "select", default: "faerie-fire",
            options: () => getMarkRules().map(r => ({ value: r.id, label: r.label })).sort(byLabel) }],
        read: f => ({ mark: String(f ?? "") }),
        write: v => v.mark,
        summary: v => _describeMark(getMarkRules().find(r => r.id === v.mark))
    },
    {
        key: "endOnDamage", setting: "enableEndOnDamage", group: "Effects", items: ACTIVITY_ITEMS, effects: true,
        fields: [{ id: "ends", type: "select", options: () => texts("ends", ["end", "wake"]), default: "end" }],
        read: f => ({ ends: (f === "wake") ? "wake" : "end" }),
        write: v => v.ends
    },
    ...[["deathWard", "enableDeathWard"], ["holyAura", "enableHolyAura"], ["circleOfPower", "enableCircleOfPower"]].map(([key, setting]) => ({
        key, setting, group: "Effects", effects: true, fields: [], read: () => ({}), write: () => true
    })),
    {
        key: "lastCharge", setting: "enableLastChargeRoll", group: "Item", items: CHARGED_ITEMS,
        fields: [{ id: "one", type: "select", options: () => texts("one", ["destroyed", "nonmagical"]), default: "destroyed" }],
        read: f => ({ one: (f === "nonmagical") ? "nonmagical" : "destroyed" }),
        write: v => v.one,
        problem: item => ((Number(item.system.uses?.max) > 0) ? null : "NoUses")
    },
    _trait("evasion", "enableEvasion"),
    _trait("magicResistance", "enableMagicResistance", {
        fields: [{ id: "against", type: "select", options: () => texts("against", ["magic", "spell"]), default: "magic" }],
        read: value => ({ against: (value === "spell") ? "spell" : "magic" }),
        write: v => v.against
    }),
    _trait("conditionSaveAdvantage", "enableConditionSaveAdvantage", CONDITION_LIST),
    _trait("conditionSaveDisadvantage", "enableConditionSaveAdvantage", CONDITION_LIST),
    _trait("packTactics", "enablePackTactics"),
    _trait("bloodiedFury", "enableBloodiedAdvantage"),
    _trait("bloodFrenzy", "enableBloodiedAdvantage"),
    _trait("mageSlayer", "enableMageSlayerConcentration"),
    _trait("undeadFortitude", "enableUndeadFortitude"),
    _trait("indomitableMight", "enableIndomitableMight")
];

const BY_KEY = new Map(CATALOG.map(e => [e.key, e]));
/** @param {string|null} key @returns {CatalogEntry|undefined} */
export const catalogEntry = key => BY_KEY.get(key);
export const entryLabel = entry => t(`Entry.${entry.key}.Label`);
export const entryHint = entry => t(`Entry.${entry.key}.Hint`);
export const traitKey = entry => `flags.${MODULE_ID}.${entry.key}`;

/**
 * Whether an automation can be set on a document.
 * @param {CatalogEntry} entry
 * @param {Item5e|ActiveEffect5e} doc
 * @returns {boolean}
 */
export function appliesTo(entry, doc) {
    return (doc instanceof Item) ? Boolean(entry.items?.includes(doc.type)) : Boolean(entry.effects);
}

/**
 * The values a new automation starts with.
 * @param {CatalogEntry} entry
 * @param {Item5e|ActiveEffect5e} doc
 * @returns {object}
 */
export function defaultValues(entry, doc) {
    return Object.fromEntries(entry.fields.map(f => [f.id, (typeof f.default === "function") ? f.default(doc) : f.default]));
}

/**
 * What a combat mark does, from its rule.
 * @param {object|undefined} rule
 * @returns {string}
 */
function _describeMark(rule) {
    if (!rule) return t("Mark.Unknown");
    const mode = m => t(`Mark.${m.mode}`);
    const abilities = m => (m.abilities ? ` (${m.abilities.map(a => CONFIG.DND5E.abilities[a]?.label ?? a).join(", ")})` : "");
    const line = (key, m) => t(`Mark.${key}`, { mode: mode(m) }) + (m.consume ? ` ${t("Mark.Once")}` : "");
    const lines = [];
    if (rule.against) lines.push(line(`Against.${rule.against.who}`, rule.against));
    if (rule.own) lines.push(line(`Own.${rule.own.versus}`, rule.own));
    if (rule.saves) lines.push(line(`Saves.${rule.saves.from ?? "any"}`, rule.saves) + abilities(rule.saves));
    if (rule.checks) lines.push(line("Checks", rule.checks) + abilities(rule.checks));
    if (rule.revealsInvisible) lines.push(t("Mark.Revealed"));
    return lines.join(" · ");
}

/**
 * The creature flags, for modules that help with effect changes (Nik's DnD5e Effects Helper): `api.getCreatureFlags()`.
 * @returns {{key: string, label: string, hint: string, value: "boolean"|"choice"|"list", example: string,
 *            choices: {value: string, label: string}[]}[]}
 */
export function getCreatureFlags() {
    return [...CATALOG.filter(e => e.trait), BY_KEY.get("deathWard")].map(entry => {
        const field = entry.fields[0];
        const choices = field?.options?.(null) ?? [];
        return {
            key: traitKey(entry), label: entryLabel(entry), hint: entryHint(entry),
            value: !field ? "boolean" : ((field.type === "multi") ? "list" : "choice"),
            example: field ? ((field.type === "multi") ? "charmed, frightened" : field.default) : "true",
            choices
        };
    });
}
