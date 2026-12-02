/**
 * Conditional Damage Bonuses: Cunning Strike options for Sneak Attack (2024 Rogue).
 * Part of the feature in `./index.js` (history and overview there).
 *
 * Options: the save, utility and damage activities of the actor's features that grant Cunning Strike options
 * (identifiers `cunning-strike`, `devious-strikes`, `supreme-sneak`, `envenom-weapons`, Heroes of Faerûn's
 * `strike-fear`, World of Warcraft's `panache` and `dashing-strikes`; other feats whose description mentions
 * "Cunning Strike option(s)", e.g. homebrew), except activities named like Sneak Attack (the books' "Cunning Sneak
 * Attack" damage activity, which the dropdown replaces). The die cost comes from the feature's description: the
 * activity's embed caption ("{Poison (Cost: 1d6)}"), else "<name> (Cost: Nd6)" in the text, else "Cost: Nd6" in the
 * activity's own description, else 1. An option named "<base> (…)" without a cost of its own replaces the option
 * <base> and takes its cost (Envenom Weapons' "Poison (Envenomed)").
 * Improved Cunning Strike (`improved-cunning-strike`) allows two options.
 *
 * Dialog: one or two dropdowns below the Sneak Attack toggle, starting at "no Cunning Strike" on every roll. Options
 * that cost more dice than are left are disabled, and the same option can't be picked twice. The Sneak Attack roll
 * loses the dice before it is rolled (`applyCunningStrikeToRoll`) and keeps the picks in `options.nd5tCunningStrike`.
 *
 * After the roll (`dnd5e.rollDamage`, rolling client): each picked option's activity is used without consumption or
 * dialog, which posts its own card: save button with the feature's DC, effects in the card's effect tray (applied
 * with the save as usual), or the reminder text of utility options (Withdraw, Stealth Attack).
 */
import { MODULE_ID, debug } from "../../../context.js";
import { identifierOf } from "./feature-helpers.js";

const OPTION_FEATURES = new Set([
    "cunning-strike", "devious-strikes", "supreme-sneak", "envenom-weapons", "strike-fear", "panache", "dashing-strikes"
]);
const OPTION_TEXT = /cunning strike options?\b/i;
const IMPROVED = new Set(["improved-cunning-strike"]);
const IMPROVED_NAME = /^improved cunning strike$/i;
const OPTION_TYPES = new Set(["save", "utility", "damage", "check"]);
const SNEAK_NAME = /sneak attack/i;
export const CUNNING_FIELD = "nd5t.cunningStrike";

/**
 * Strip HTML tags.
 * @param {string} html
 * @returns {string}
 */
function _text(html) {
    return String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
}

/**
 * The die cost of an option, from the feature's or the activity's description.
 * @param {Item5e} item
 * @param {Activity} activity
 * @returns {number|null}
 */
function _cost(item, activity) {
    const html = item.system?.description?.value ?? "";
    const id = foundry.utils.escapeRegExp(activity.id);
    const embed = html.match(new RegExp(`Activity\\.${id}\\b[^\\]]*\\]\\{[^}]*?Cost:\\s*(\\d+)\\s*d\\d+`, "i"));
    if (embed) return Number(embed[1]);
    const name = foundry.utils.escapeRegExp((activity.name ?? "").trim());
    const text = name ? _text(html).match(new RegExp(`${name}\\s*\\(\\s*Cost:\\s*(\\d+)\\s*d\\d+`, "i")) : null;
    if (text) return Number(text[1]);
    const own = _text(activity.description?.chatFlavor ?? activity.description ?? "").match(/Cost:\s*(\d+)\s*d\d+/i);
    return own ? Number(own[1]) : null;
}

/**
 * Whether the actor carries a Poisoner's Kit.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _hasPoisonersKit(actor) {
    return actor.items.some(i => (i.type === "tool")
        && ((i.system?.type?.baseItem === "pois") || /poisoner/i.test(i.name ?? "")));
}

/**
 * The Cunning Strike options of an actor whose Sneak Attack formula is plain dice ("5d6").
 * @param {Actor5e} actor
 * @param {string} formula  The Sneak Attack dice.
 * @returns {{dice: number, faces: number, slots: number, options: object[]}|null}
 */
export function getCunningStrike(actor, formula) {
    const match = String(formula ?? "").trim().match(/^(\d+)d(\d+)$/i);
    if (!actor?.items || !match) return null;
    const feats = actor.items.filter(i => i.type === "feat");
    const sources = feats.filter(i => OPTION_FEATURES.has(identifierOf(i))
        || (!IMPROVED.has(identifierOf(i)) && OPTION_TEXT.test(_text(i.system?.description?.value))));
    if (!sources.length) return null;

    let options = [];
    for (const item of sources) {
        for (const activity of item.system.activities ?? []) {
            if (!OPTION_TYPES.has(activity.type) || SNEAK_NAME.test(activity.name ?? "")) continue;
            const abilities = Array.from(activity.save?.ability ?? []);
            options.push({
                uuid: activity.uuid,
                name: (activity.name || item.name).trim(),
                cost: _cost(item, activity),
                ability: (activity.type === "save") ? (abilities[0] ?? null) : null
            });
        }
    }
    // "Poison (Envenomed)" replaces "Poison" and takes its cost
    for (const option of options.filter(o => o.cost === null)) {
        const base = option.name.replace(/\s*\(.*\)\s*$/, "");
        const replaced = (base !== option.name) ? options.find(o => (o !== option) && (o.name === base)) : null;
        if (!replaced) continue;
        option.cost = replaced.cost;
        options = options.filter(o => o !== option);
        options.splice(options.indexOf(replaced), 1, option);
    }
    for (const option of options) option.cost ??= 1;
    if (!options.length) return null;

    const kit = _hasPoisonersKit(actor);
    for (const option of options) option.noKit = !kit && /^poison\b/i.test(option.name);

    const improved = feats.some(i => IMPROVED.has(identifierOf(i)) || IMPROVED_NAME.test((i.name ?? "").trim()));
    return { dice: Number(match[1]), faces: Number(match[2]), slots: improved ? 2 : 1, options };
}

/**
 * Label of an option in the dropdown.
 * @param {object} option
 * @param {number} faces
 * @returns {string}
 */
function _optionLabel(option, faces) {
    const parts = [`−${option.cost}d${faces}`];
    if (option.ability) {
        const abbr = CONFIG.DND5E.abilities[option.ability]?.abbreviation ?? option.ability;
        parts.push(game.i18n.format("ND5T.ConditionalDamage.CunningStrike.Save", { ability: game.i18n.localize(abbr).toUpperCase() }));
    }
    if (option.noKit) parts.push(game.i18n.localize("ND5T.ConditionalDamage.CunningStrike.NoKit"));
    return `${option.name} (${parts.join(", ")})`;
}

/**
 * The dropdown fields that follow the Sneak Attack toggle.
 * @param {object} bonus  The Sneak Attack bonus.
 * @returns {object[]}
 */
export function cunningStrikeFields(bonus) {
    const cunning = bonus?.cunningStrike;
    if (!cunning) return [];
    const choices = { "": game.i18n.localize("ND5T.ConditionalDamage.CunningStrike.None") };
    for (const option of cunning.options) choices[option.uuid] = _optionLabel(option, cunning.faces);
    return Array.from({ length: cunning.slots }, (_, index) => ({
        field: new foundry.data.fields.StringField({
            label: game.i18n.localize(index ? "ND5T.ConditionalDamage.CunningStrike.LabelSecond" : "ND5T.ConditionalDamage.CunningStrike.Label"),
            required: false,
            blank: true,
            choices
        }),
        name: `${CUNNING_FIELD}.${index}`,
        value: cunning.picks?.[index] ?? "",
        options: { classes: "nd5t-cunning-strike" }
    }));
}

/**
 * Read the picks from the form, drop those that are no longer allowed, and update the dropdowns' disabled options.
 * @param {HTMLFormElement} form
 * @param {object} bonus      The Sneak Attack bonus.
 * @param {boolean} active    Whether Sneak Attack is ticked.
 * @returns {object[]}        The picked options.
 */
export function readCunningStrikePicks(form, bonus, active) {
    const cunning = bonus?.cunningStrike;
    if (!cunning || !form) return [];
    const selects = Array.from({ length: cunning.slots }, (_, i) => form.elements?.[`${CUNNING_FIELD}.${i}`])
        .filter(el => el instanceof HTMLSelectElement);
    const byUuid = new Map(cunning.options.map(o => [o.uuid, o]));
    const picked = [];
    let spent = 0;
    for (const select of selects) {
        const option = byUuid.get(select.value);
        if (option && !picked.includes(option) && (spent + option.cost <= cunning.dice)) {
            picked.push(option);
            spent += option.cost;
        } else if (select.value) select.value = "";
    }
    // Disable what can't be picked next to the other dropdown's choice
    selects.forEach((select, index) => {
        select.disabled = !active;
        const other = picked.filter(o => o.uuid !== select.value);
        const left = cunning.dice - other.reduce((sum, o) => sum + o.cost, 0);
        for (const el of select.options) {
            const option = byUuid.get(el.value);
            el.disabled = Boolean(option) && ((option.cost > left) || other.includes(option));
        }
        select.closest(".form-group")?.classList.toggle("nd5t-inactive-roll", !active);
        select.dataset.nd5tIndex = String(index);
    });
    cunning.picks = selects.map(s => s.value);
    return active ? picked : [];
}

/**
 * Set the Sneak Attack roll's dice after the Cunning Strike picks.
 * @param {object} bonus      The Sneak Attack bonus.
 * @param {object} roll       Its roll configuration.
 * @param {object[]} picked   The picked options.
 */
export function applyCunningStrikeToRoll(bonus, roll, picked) {
    const cunning = bonus?.cunningStrike;
    if (!cunning || !roll) return;
    const spent = picked.reduce((sum, o) => sum + o.cost, 0);
    const dice = Math.max(0, cunning.dice - spent);
    const sneak = dice ? `${dice}d${cunning.faces}[Sneak Attack]` : "0[Sneak Attack]";
    roll.parts = [sneak + (cunning.extra ?? "")];
    roll.options ??= {};
    if (picked.length) roll.options.nd5tCunningStrike = picked.map(o => ({ uuid: o.uuid, name: o.name, cost: o.cost }));
    else delete roll.options.nd5tCunningStrike;
}

/**
 * dnd5e.rollDamage: use the picked options' activities, which post their cards.
 * @param {DamageRoll[]} rolls
 */
export async function onRollDamageCunningStrike(rolls) {
    const picks = (rolls ?? []).flatMap(r => r.options?.nd5tCunningStrike ?? []);
    for (const pick of picks) {
        try {
            const activity = fromUuidSync(pick.uuid, { strict: false });
            if (!activity?.item?.isOwner || (typeof activity.use !== "function")) continue;
            debug(`Conditional Damage | Cunning Strike: ${pick.name} (${pick.cost} dice)`);
            await activity.use({ consume: false }, { configure: false }, {});
        } catch (err) {
            console.error(`${MODULE_ID} | Conditional Damage: Cunning Strike ${pick.name} failed`, err);
        }
    }
}
