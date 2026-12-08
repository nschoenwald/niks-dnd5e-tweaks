/**
 * Detailed Roll Breakdown Overlay: Labels, damage type colors and small roll tests.
 * Part of the feature in `./index.js` (history and overview there).
 */

/**
 * Standard ability labels in 5e.
 * @type {Record<string, string>}
 */
export const ABILITY_SHORTHANDS = {
    str: "STR",
    dex: "DEX",
    con: "CON",
    int: "INT",
    wis: "WIS",
    cha: "CHA"
};

/**
 * English fallbacks of the breakdown's own labels (`ND5T.RollBreakdown.<key>`).
 * @type {Record<string, string>}
 */
const LABEL_FALLBACKS = {
    PB: "PB",
    PBExpertise: "PB (Expertise)",
    PBHalf: "PB (Half)",
    ATK: "ATK",
    MGC: "MGC",
    AMMO: "AMMO",
    Bonus: "Bonus",
    ItemBonus: "Item Bonus",
    Situational: "Situational",
    Cover: "Cover",
    HalfCover: "Half Cover",
    ThreeQuartersCover: "Three-Quarters Cover",
    Exhaustion: "Exhaustion {level}",
    Rage: "Rage",
    SneakAttack: "Sneak Attack",
    DivineStrike: "Divine Strike",
    BrutalStrike: "Brutal Strike",
    BardicInspiration: "Bardic Inspiration",
    SavageAttacker: "Savage Attacker",
    SavageAttackerCrit: "Savage Attacker (Crit)",
    Alert: "Alert",
    Tiebreaker: "Tiebreaker",
    Modifier: "Modifier",
    SheetSetting: "Character sheet",
    ModesCancel: "Advantage and disadvantage cancel out",
    Minimum: "Minimum {value}",
    Maximum: "Maximum {value}",
    Rerolled: "Rerolled a 1"
};

/**
 * One of the breakdown's own labels in the current language.
 * @param {string} key    Key below `ND5T.RollBreakdown.`.
 * @param {object} [data] Values for the label's placeholders.
 * @returns {string}
 */
export function breakdownLabel(key, data) {
    const full = `ND5T.RollBreakdown.${key}`;
    if (game.i18n?.has?.(full)) return data ? game.i18n.format(full, data) : game.i18n.localize(full);
    let text = LABEL_FALLBACKS[key] ?? key;
    for (const [k, v] of Object.entries(data ?? {})) text = text.replaceAll(`{${k}}`, String(v));
    return text;
}

/**
 * The flavor tags our formula tagging writes into rolls, by label key. Rolls store these English tags, so the
 * breakdown shows them in the language of whoever looks at it, old rolls included.
 * @type {Record<string, string>}
 */
const STORED_TAGS = {
    "pb": "PB",
    "pb (expertise)": "PBExpertise",
    "pb (half)": "PBHalf",
    "atk": "ATK",
    "mgc": "MGC",
    "ammo": "AMMO",
    "bonus": "Bonus",
    "item bonus": "ItemBonus",
    "situational": "Situational",
    "cover": "Cover",
    "half cover": "HalfCover",
    "three-quarters cover": "ThreeQuartersCover",
    "rage": "Rage",
    "sneak attack": "SneakAttack",
    "divine strike": "DivineStrike",
    "brutal strike": "BrutalStrike",
    "bardic inspiration": "BardicInspiration",
    "savage attacker": "SavageAttacker",
    "savage attacker (crit)": "SavageAttackerCrit",
    "alert": "Alert",
    "tiebreaker": "Tiebreaker",
    "modifier": "Modifier"
};

/**
 * Show a stored breakdown tag in the current language: `PB` → `ÜB`, `STR` → `STÄ`, `Exhaustion 2` →
 * `Erschöpfung 2`. Anything else (effect and item names) is returned unchanged.
 * @param {string} label
 * @returns {string}
 */
export function localizeBreakdownLabel(label) {
    if (typeof label !== "string" || !label.trim()) return label;
    const clean = label.trim();
    const lower = clean.toLowerCase();
    if (STORED_TAGS[lower]) return breakdownLabel(STORED_TAGS[lower]);
    const exhaustion = clean.match(/^Exhaustion (\d+)$/i);
    if (exhaustion) return breakdownLabel("Exhaustion", { level: exhaustion[1] });
    const ability = Object.entries(ABILITY_SHORTHANDS).find(([, short]) => short === clean);
    if (ability) {
        const abbr = CONFIG.DND5E?.abilities?.[ability[0]]?.abbreviation;
        return abbr ? game.i18n.localize(abbr).toUpperCase() : clean;
    }
    return label;
}

/**
 * Shorten a long modifier label to the tag our own formula tagging uses: "Strength" → "STR",
 * "Proficiency" → "PB", "Magical Bonus" → "MGC", "Ammunition" → "AMMO", "Attack Bonus" → "ATK". midi-qol (14.6.7,
 * `labelAttackParts` on `dnd5e.postBuildAttackRollConfig`) tags attack parts with these localized
 * labels before our `dnd5e.postBuildRollConfig` tagging runs, so ours skips them. Matches the English names and the labels of the current language. Anything else is
 * returned unchanged.
 * @param {string} label
 * @returns {string}
 */
export function normalizeModifierLabel(label) {
    if (typeof label !== "string") return label;
    const clean = label.trim();
    if (!clean) return label;
    const lower = clean.toLowerCase();
    const loc = key => (game.i18n?.has?.(key) ? game.i18n.localize(key).toLowerCase() : null);

    const abilityMatch = clean.match(/^(STR|DEX|CON|INT|WIS|CHA|Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:\s+(?:bonus|penalty|modifier))?$/i);
    if (abilityMatch) {
        const key = abilityMatch[1].slice(0, 3).toLowerCase();
        return ABILITY_SHORTHANDS[key] ?? key.toUpperCase();
    }
    for (const [key, short] of Object.entries(ABILITY_SHORTHANDS)) {
        const cfg = CONFIG.DND5E?.abilities?.[key];
        const names = [cfg?.label, cfg?.abbreviation].filter(Boolean).map(n => game.i18n.localize(n).toLowerCase());
        if (names.includes(lower)) return short;
    }

    const profNames = ["proficiency", "proficiency bonus", loc("DND5E.Proficiency"), loc("DND5E.ProficiencyBonus")];
    if (profNames.includes(lower)) return "PB";

    const magicNames = ["magic weapon", "magic weapon bonus", "magical bonus", loc("DND5E.MagicalBonus")];
    if (magicNames.includes(lower)) return "MGC";

    const attackNames = ["attack bonus", loc("DND5E.BonusAttack")];
    if (attackNames.includes(lower)) return "ATK";

    const ammoNames = ["ammunition", "magic ammo", loc("DND5E.ConsumeAmmunition")];
    if (ammoNames.includes(lower)) return "AMMO";

    return label;
}

/**
 * Replace long modifier labels in a formula's flavor tags with their short tags
 * (`3[Strength] + 3[Proficiency]` → `3[STR] + 3[PB]`).
 * @param {string} formula
 * @returns {string}
 */
export function normalizeFormulaLabels(formula) {
    if (typeof formula !== "string") return formula;
    return formula.replace(/\[([^\]]+)\]/g, (match, flavor) => {
        const short = normalizeModifierLabel(flavor);
        return short === flavor ? match : `[${short}]`;
    });
}

/**
 * Tuned accent colors for DnD5e damage types sourced from Nik's Action HUD.
 * @type {Record<string, string>}
 */
export const DAMAGE_TYPE_COLORS = Object.freeze({
    acid: "#9ecc4e",
    bludgeoning: "#799fe0",
    cold: "#8be0f7",
    fire: "#ff6e42",
    force: "#b86bfc",
    lightning: "#4dc2ff",
    necrotic: "#6bbe6b",
    piercing: "#cbd5e1",
    poison: "#b066f5",
    psychic: "#ff54ad",
    radiant: "#ffd154",
    slashing: "#f05252",
    thunder: "#63a4d8",
    healing: "#48d689",
    temphp: "#38bdf8",
    all: "#e2e8f0",
    any: "#e2e8f0",
    untyped: "#e2e8f0",
    pure: "#e2e8f0"
});

/**
 * Built-in pure/untyped damage icon asset path.
 * @type {string}
 */
export const PURE_DAMAGE_ICON = "systems/dnd5e/icons/svg/damage/all.svg";


/**
 * Retrieve the subtle accent color for a given damage type key.
 * @param {string} typeKey
 * @returns {string}
 */
export function getDamageTypeColor(typeKey) {
    if (!typeKey) return "#191813";
    const key = String(typeKey).toLowerCase().trim();
    return DAMAGE_TYPE_COLORS[key] ?? CONFIG.DND5E?.damageTypes?.[key]?.color?.css ?? "#191813";
}

/**
 * Determine if a roll or roll config represents a damage or healing roll.
 *
 * @param {Roll|object} roll
 * @returns {boolean}
 */
export function isDamageRoll(roll) {
    if (!roll) return false;
    // D20 rolls (attacks, saves, checks) are never damage rolls in D&D 5e
    if (CONFIG.Dice?.D20Roll && (roll instanceof CONFIG.Dice.D20Roll)) return false;
    const type = roll.options?.type;
    if (type && ["attack", "save", "check", "skill", "tool", "initiative", "death", "concentration"].includes(type)) return false;
    if (CONFIG.Dice?.DamageRoll && (roll instanceof CONFIG.Dice.DamageRoll)) return true;
    if (roll.options?.rollType === "damage" || type === "damage") return true;
    if (roll.data?.roll?.type === "damage" || String(roll.options?.flavor ?? "").toLowerCase().includes("damage")) return true;
    if (type && type !== "initiative" && Boolean(CONFIG.DND5E?.damageTypes?.[type] || CONFIG.DND5E?.healingTypes?.[type])) return true;
    if (Array.isArray(roll.options?.types) && roll.options.types.some(t => CONFIG.DND5E?.damageTypes?.[t] || CONFIG.DND5E?.healingTypes?.[t])) return true;
    if (Array.isArray(roll.hookNames) && roll.hookNames.some(h => String(h).toLowerCase().includes("damage"))) return true;
    return false;
}

