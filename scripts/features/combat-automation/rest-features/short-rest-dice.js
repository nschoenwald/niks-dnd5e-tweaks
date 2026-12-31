/**
 * Rest Features: Song of Rest & Chef. Extra healing at the end of a Short Rest for creatures that spent Hit Point
 * Dice in it.
 *
 * @introduced v14.171.0
 *
 * Rules: Song of Rest (Bard 2014): "If you or any friendly creatures who can hear your performance regain hit points
 * at the end of the short rest by spending one or more Hit Dice, each of those creatures regains an extra 1d6 hit
 * points" (1d8 at 9th, 1d10 at 13th, 1d12 at 17th level). Chef (2014 and 2024): with Cook's Utensils, the chef cooks
 * during a Short Rest; a creature who eats and spends one or more Hit Point Dice regains an extra 1d8 Hit Points.
 *
 * `Actor5e#_rest` is wrapped (resting client): for a Short Rest whose Hit Point Dice went down (`result.dhd < 0`, set
 * by dnd5e's `initiateRest`), the companions (`restingCompanions`: the primary party, or the player-owned characters)
 * are searched for a conscious bard with Song of Rest (identifier `song-of-rest`; the best die when there are
 * several bards) and a conscious chef (identifier `chef`) carrying Cook's Utensils (base item `cook` or identifier
 * `cooks-utensils`). Each applies once. The dice are rolled here, the healing (up to the effective maximum) goes into
 * `result.updateData` and `result.dhp`, the rolls into `result.rolls`, so dnd5e saves them with the rest and shows
 * them on its rest card, which gets a line per bonus. Not checked: hearing the bard, eating the food, or the chef's
 * limit of 4 + Proficiency Bonus creatures.
 */
import { debug } from "../../../context.js";
import { findItem, matchesItem } from "../../../utils/item-match.js";
import { addRestNote, isConscious, restingCompanions } from "./common.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

const SONG_OF_REST = { identifiers: ["song-of-rest"], names: /^Song of Rest$/i };
const CHEF = { identifiers: ["chef"], names: /^Chef$/i };
const COOKS_UTENSILS = { identifiers: ["cooks-utensils"], names: /^Cook's Utensils$/i };

/**
 * The healing formula of a Song of Rest item, with the bard's roll data.
 * @param {Item5e} item
 * @returns {string}
 */
function _songFormula(item) {
    const activity = item.system.activities?.find(a => a.type === "heal");
    return activity?.healing?.formula || "1@scale.bard.song-of-rest";
}

/**
 * The bard whose Song of Rest helps an actor: the conscious one with the largest die.
 * @param {Actor5e[]} companions
 * @returns {{actor: Actor5e, item: Item5e, formula: string, data: object}|null}
 */
function _findBard(companions) {
    let best = null;
    for (const actor of companions) {
        if (!isConscious(actor)) continue;
        const item = findItem(actor, SONG_OF_REST, { types: ["feat"] });
        if (!item) continue;
        const formula = _songFormula(item);
        const data = actor.getRollData();
        let max = 0;
        try {
            // A bard without the Song of Rest scale (e.g. below 2nd level) turns "1@scale.bard.song-of-rest" into a
            // flat "10": only formulas that still have a die count.
            const roll = new Roll(formula, data);
            if (!roll.dice.length) continue;
            max = roll.evaluateSync({ maximize: true, strict: false }).total;
        } catch (err) {
            debug("Song of Rest | formula can't be read:", formula, err);
            continue;
        }
        if (max > 0 && (!best || (max > best.max))) best = { actor, item, formula, data, max };
    }
    return best;
}

/**
 * A conscious chef with Cook's Utensils among the companions.
 * @param {Actor5e[]} companions
 * @returns {{actor: Actor5e, item: Item5e}|null}
 */
function _findChef(companions) {
    for (const actor of companions) {
        if (!isConscious(actor)) continue;
        const item = findItem(actor, CHEF, { types: ["feat"] });
        if (!item) continue;
        const tools = actor.items.some(i => (i.type === "tool")
            && ((i.system?.type?.baseItem === "cook") || matchesItem(i, COOKS_UTENSILS)));
        if (tools) return { actor, item };
    }
    return null;
}

/**
 * Rolls one bonus and returns it with its note.
 * @param {string} formula
 * @param {object} data
 * @param {string} flavor
 * @returns {Promise<Roll|null>}
 */
async function _roll(formula, data, flavor) {
    try {
        const RollClass = CONFIG.Dice.BasicRoll ?? Roll;
        const roll = new RollClass(formula, data, { flavor });
        await roll.evaluate();
        return roll;
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Song of Rest & Chef: roll failed", formula, err);
        return null;
    }
}

/**
 * Adds the Song of Rest and Chef healing to a Short Rest's result before dnd5e performs it.
 * @param {Actor5e} actor
 * @param {object} result  The partial rest result passed to `_rest`.
 */
export async function addShortRestDice(actor, result) {
    if (!(result?.dhd < 0)) return;
    const hp = actor.system?.attributes?.hp;
    if (!hp) return;
    const companions = restingCompanions(actor);
    if (!companions.length) return;

    const bonuses = [];
    const bard = _findBard(companions);
    if (bard) {
        const flavor = bard.item.name;
        const roll = await _roll(bard.formula, bard.data, flavor);
        if (roll) bonuses.push({ roll, feature: bard.item.name, source: bard.actor.name });
    }
    const chef = _findChef(companions);
    if (chef) {
        const roll = await _roll("1d8", {}, chef.item.name);
        if (roll) bonuses.push({ roll, feature: chef.item.name, source: chef.actor.name });
    }
    if (!bonuses.length) return;

    const total = bonuses.reduce((sum, b) => sum + b.roll.total, 0);
    const current = foundry.utils.getProperty(result, "updateData.system.attributes.hp.value") ?? hp.value;
    const gained = Math.max(0, Math.min(total, Math.max(0, hp.effectiveMax ?? hp.max) - current));

    result.rolls = [...(result.rolls ?? []), ...bonuses.map(b => b.roll)];
    if (gained > 0) {
        result.updateData ??= {};
        result.updateData["system.attributes.hp.value"] = current + gained;
        result.dhp = (result.dhp ?? 0) + gained;
    }
    // Each line says what its die added; dice rolled after the creature reached its maximum add nothing
    let left = gained;
    for (const b of bonuses) {
        const applied = Math.min(b.roll.total, left);
        left -= applied;
        const key = (applied < b.roll.total) ? "ND5T.ShortRestDice.Capped" : "ND5T.ShortRestDice.Healed";
        addRestNote(actor, game.i18n.format(key, {
            feature: b.feature, source: b.source, total: b.roll.total, applied
        }));
    }
    debug(`Song of Rest & Chef | ${actor.name}: +${total} rolled, +${gained} HP`);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableShortRestDice", itemRecognizer([SONG_OF_REST, CHEF], { types: ["feat"] }));
