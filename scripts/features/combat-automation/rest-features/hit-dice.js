/**
 * Rest Features: Hit Point Die Bonuses. Changes the formula of Hit Point Die rolls for the items and traits that
 * affect them.
 *
 * @introduced v14.171.0
 *
 * `dnd5e.preRollHitDieV2` (rolling client). dnd5e's formula is `max(<min>, 1dX + @abilities.con.mod)` (min 1 with the
 * 2024 rules, else 0). While it is unchanged, the die is rebuilt: advantage `2dXkh`, maximized `X`, Black Blood Healing
 * `r<3` (rerolls a 1 or 2 once). When another module already changed it, only the outer parts are added:
 * - Hit Point Die bonus (Special Traits, `flags.dnd5e.hitDieBonus`, a formula): added inside the minimum.
 * - Durable (2014 version only, by `system.source.rules` or the world's rules): at least 2 × Con modifier, minimum 2.
 *   The 2024 Durable has no such floor (Speedy Recovery is an activity of the item).
 * - Periapt of Wound Closure (equipped, attuned when it requires attunement) or Blessing of Wound Closure: the whole
 *   result is doubled, Con modifier included ("double the number of Hit Points it restores").
 *
 * Special Traits added to characters: Hit Point Die Bonus (formula), Hit Point Die Advantage, Maximize Hit Point
 * Dice, stored in `flags.dnd5e` (`hitDieBonus`, `hitDieAdvantage`, `hitDieMaximize`), so Active Effects can set them.
 * `hitDieBonus` and `hitDieAdvantage` are the same flags Rest Recovery for 5E uses, so values set there keep working.
 */
import { debug } from "../../../context.js";
import { findItem } from "../../../utils/item-match.js";
import { itemRules } from "./common.js";
import { registerRecognition, itemRecognizer, recognizeItem } from "../../../utils/automation-registry.js";

const PERIAPT = { identifiers: ["periapt-of-wound-closure"], names: /^Periapt of Wound Closure$/i };
const BLESSING = { identifiers: ["blessing-of-wound-closure"], names: /^Blessing of Wound Closure$/i };
const DURABLE = { identifiers: ["durable"], names: /^Durable$/i };
const BLACK_BLOOD = { identifiers: ["black-blood-healing"], names: /^Black Blood Healing$/i };

/**
 * Registers the Special Traits. Called once at setup when the feature is on (the setting needs a reload).
 */
export function registerHitDieTraits() {
    const section = game.i18n.localize("ND5T.HitDieTraits.Section");
    const flags = CONFIG.DND5E.characterFlags;
    flags.hitDieBonus ??= {
        name: game.i18n.localize("ND5T.HitDieTraits.Bonus.Name"),
        hint: game.i18n.localize("ND5T.HitDieTraits.Bonus.Hint"),
        section,
        type: String,
        placeholder: "0"
    };
    flags.hitDieAdvantage ??= {
        name: game.i18n.localize("ND5T.HitDieTraits.Advantage.Name"),
        hint: game.i18n.localize("ND5T.HitDieTraits.Advantage.Hint"),
        section,
        type: Boolean
    };
    flags.hitDieMaximize ??= {
        name: game.i18n.localize("ND5T.HitDieTraits.Maximize.Name"),
        hint: game.i18n.localize("ND5T.HitDieTraits.Maximize.Hint"),
        section,
        type: Boolean
    };
}

/**
 * Whether a Periapt of Wound Closure is worn: equipped, and attuned if it requires attunement.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isWorn(item) {
    const sys = item.system ?? {};
    return Boolean(sys.equipped) && ((sys.attunement !== "required") || Boolean(sys.attuned));
}

/**
 * What changes an actor's Hit Point Die rolls.
 * @param {Actor5e} actor
 * @returns {{advantage: boolean, maximize: boolean, bonus: string, reroll: boolean, durable: boolean,
 *   double: boolean}}
 */
export function hitDieModifiers(actor) {
    const flags = actor.flags?.dnd5e ?? {};
    let bonus = String(flags.hitDieBonus ?? "").trim();
    if (bonus && ((bonus === "0") || !Roll.validate(bonus))) bonus = "";
    return {
        advantage: Boolean(flags.hitDieAdvantage),
        maximize: Boolean(flags.hitDieMaximize),
        bonus,
        reroll: Boolean(findItem(actor, BLACK_BLOOD, { types: ["feat"] })),
        durable: Boolean(findItem(actor, DURABLE, { types: ["feat"], filter: i => itemRules(i) === "2014" })),
        double: Boolean(findItem(actor, PERIAPT, { types: ["equipment"], filter: _isWorn })
            || findItem(actor, BLESSING, { types: ["feat"] }))
    };
}

/**
 * The changed formula of a Hit Point Die roll, or null when nothing changes it.
 * @param {string} base           The formula as it is now.
 * @param {string} denomination   e.g. "d8".
 * @param {ReturnType<typeof hitDieModifiers>} mods
 * @returns {string|null}
 */
export function buildHitDieFormula(base, denomination, mods) {
    const dieChanged = mods.advantage || mods.maximize || mods.reroll;
    if (!dieChanged && !mods.bonus && !mods.durable && !mods.double) return null;

    const minimum = (game.settings.get("dnd5e", "rulesVersion") === "modern") ? 1 : 0;
    const faces = Number(String(denomination ?? "").slice(1));
    const systemFormula = `max(${minimum}, 1${denomination} + @abilities.con.mod)`;
    const bonus = mods.bonus ? ` + (${mods.bonus})` : "";

    let formula = base;
    if ((base === systemFormula) && faces) {
        let die;
        if (mods.maximize) die = String(faces);
        else {
            die = `${mods.advantage ? 2 : 1}d${faces}`;
            if (mods.reroll) die += "r<3";
            if (mods.advantage) die += "kh";
        }
        formula = `max(${minimum}, ${die} + @abilities.con.mod${bonus})`;
    } else {
        if (dieChanged) debug("Hit Point Die Bonuses | formula already changed, die modifiers skipped:", base);
        if (bonus) formula = `${base}${bonus}`;
    }
    if (mods.durable) formula = `max(2, 2 * @abilities.con.mod, ${formula})`;
    if (mods.double) formula = `2 * (${formula})`;
    return formula;
}

/**
 * Hook: rebuilds the formula of a Hit Point Die roll.
 * @param {object} config  The roll process configuration (`subject`, `denomination`, `rolls`).
 * @param {() => boolean} isActive
 */
export function onPreRollHitDie(config, isActive) {
    if (!isActive()) return;
    const actor = config?.subject;
    const roll = config?.rolls?.[0];
    if (!actor || !config.denomination || !roll?.parts?.length) return;
    const formula = buildHitDieFormula(roll.parts[0], config.denomination, hitDieModifiers(actor));
    if (!formula) return;
    debug(`Hit Point Die Bonuses | ${actor.name}: ${roll.parts[0]} → ${formula}`);
    roll.parts[0] = formula;
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableHitDieBonuses", itemRecognizer(PERIAPT, { types: ["equipment"] }));
registerRecognition("enableHitDieBonuses", itemRecognizer([BLESSING, BLACK_BLOOD], { types: ["feat"] }));
registerRecognition("enableHitDieBonuses", item => (((item instanceof Item) && (itemRules(item) === "2014"))
    ? recognizeItem(item, DURABLE, { types: ["feat"] }) : null));
