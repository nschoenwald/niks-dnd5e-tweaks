/**
 * Feature: Damage at 0 Hit Points
 * Description: Damage taken at 0 Hit Points counts as a failed death save, two from a critical hit. Damage that equals
 *              or exceeds the Hit Point maximum kills outright, at 0 Hit Points and as the damage left over when a
 *              creature drops to 0 (Massive Damage).
 *
 * @introduced v14.178.0
 *
 * How it works
 *  - Who: characters, and NPCs that make death saves (important NPCs, see Auto-Apply Status at 0 HP).
 *  - `dnd5e.preApplyDamage` (applying client, last of the module's handlers, so Arcane Ward, Death Ward and Undead
 *    Fortitude have changed the update already): the failures go into the same actor update as the damage. dnd5e only
 *    resets them when Hit Points rise above 0. At three failures dnd5e or Auto-Apply Status at 0 HP sets Dead.
 *  - Only damage that gets through counts: temporary Hit Points and the Arcane Ward are taken off first.
 *  - `dnd5e.applyDamage`: a chat note, once the damage is really applied. With Secret Death Saves it goes to those who
 *    may see the creature's death saves.
 *  - midi-qol calls the same hook. Its own rule (setting "enforceDeathSaves", characters at 0 HP) has written the
 *    failures into the update by then, and is left alone. Its actor flag against failures from damage counts too.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { isCriticalDamage } from "../../utils/attack-lookup.js";
import { wardAbsorbed } from "./arcane-ward.js";
import { isImportantNPC } from "./auto-status-zero-hp.js";
import { deathSaveMode } from "./secret-death-saves.js";

const HP_KEY = "system.attributes.hp.value";
const TEMP_KEY = "system.attributes.hp.temp";
const FAILURE_KEY = "system.attributes.death.failure";

/** What to tell in chat once the damage is applied, by actor uuid. */
const _notes = new Map();

/**
 * Read an update written as a flat or a nested key.
 * @param {object} updates
 * @param {string} key
 * @returns {*}
 */
function _read(updates, key) {
    return (key in updates) ? updates[key] : foundry.utils.getProperty(updates, key);
}

/**
 * What damage does to the death saves of a creature.
 * @param {object} state
 * @param {number} state.hp          Hit Points before the damage.
 * @param {number} state.newHP       Hit Points after it.
 * @param {number} state.max         Hit Point maximum.
 * @param {number} state.damage      Damage that got past temporary Hit Points and wards.
 * @param {number} state.failures    Failed death saves before the damage.
 * @param {boolean} state.critical
 * @param {boolean} state.massive    Whether the Massive Damage rule is on.
 * @returns {{failures: number, reason: "damage"|"critical"|"massive"}|null}
 */
export function deathSaveFailures({ hp, newHP, max, damage, failures, critical, massive }) {
    if (!(damage > 0) || (newHP > 0) || !(max > 0) || (failures >= 3)) return null;
    // At 0 Hit Points all of the damage counts, otherwise what is left after dropping to 0
    const remaining = damage - Math.max(0, hp);
    if (massive && (remaining >= max)) return { failures: 3, reason: "massive" };
    if (hp > 0) return null;
    return { failures: Math.min(3, failures + (critical ? 2 : 1)), reason: critical ? "critical" : "damage" };
}

/**
 * dnd5e.preApplyDamage: add the failures to the update.
 * @param {Actor5e} actor
 * @param {number} amount   Damage after resistances (negative for healing).
 * @param {object} updates  Actor updates, changed in place.
 * @param {object} options  Damage application options.
 */
function _onPreApplyDamage(actor, amount, updates, options) {
    _notes.delete(actor?.uuid);
    try {
        if (!getSetting("enableDamageAtZeroHP") || !(amount > 0) || !actor?.isOwner) return;
        const { hp, death } = actor.system?.attributes ?? {};
        if (!hp || !death || ((actor.type !== "character") && !isImportantNPC(actor))) return;
        if (actor.statuses?.has("dead") || (_read(updates, FAILURE_KEY) !== undefined)) return;
        if (actor.flags?.["midi-qol"]?.noDeathSaveFailureFromDamage) return;

        const temp = Number(hp.temp) || 0;
        const tempLost = Math.max(0, temp - (Number(_read(updates, TEMP_KEY) ?? temp) || 0));
        const result = deathSaveFailures({
            hp: hp.value,
            newHP: _read(updates, HP_KEY) ?? hp.value,
            max: hp.effectiveMax ?? hp.max,
            damage: amount - wardAbsorbed(updates) - tempLost,
            failures: death.failure ?? 0,
            critical: isCriticalDamage(options, actor),
            massive: getSetting("damageAtZeroHPMassive")
        });
        if (!result) return;
        updates[FAILURE_KEY] = result.failures;
        _notes.set(actor.uuid, result);
        debug(`Damage at 0 HP | ${actor.name}: ${result.reason}, ${result.failures} failed death save(s)`);
    } catch (err) {
        console.error(`${MODULE_ID} | Damage at 0 Hit Points failed`, err);
    }
}

/**
 * dnd5e.applyDamage: tell in chat what happened.
 * @param {Actor5e} actor
 */
function _onApplyDamage(actor) {
    const note = _notes.get(actor?.uuid);
    if (!note) return;
    _notes.delete(actor.uuid);
    const key = { damage: "Failure", critical: "Critical", massive: "Massive" }[note.reason];
    const lines = [game.i18n.format(`ND5T.DamageAtZeroHP.${key}`, { name: actor.name, failures: note.failures })];
    if ((note.reason !== "massive") && (note.failures >= 3)) {
        lines.push(game.i18n.format("ND5T.DamageAtZeroHP.Dies", { name: actor.name }));
    }
    const data = {
        content: `<p>${foundry.utils.escapeHTML(lines.join(" "))}</p>`,
        speaker: ChatMessage.getSpeaker({ actor })
    };
    const whisper = _recipients(actor);
    if (whisper) data.whisper = whisper;
    ChatMessage.create(data).catch(err => console.error(`${MODULE_ID} | Damage at 0 Hit Points: note failed`, err));
}

/**
 * Who sees the note: everyone for characters, the GMs for NPCs and Blind death saves, also the owners for Private ones.
 * @param {Actor5e} actor
 * @returns {string[]|null}  User ids, or null for everyone.
 */
function _recipients(actor) {
    const mode = deathSaveMode(actor);
    if (!mode && (actor.type === "character")) return null;
    return game.users.filter(u => u.isGM || ((mode !== "blind") && actor.testUserPermission(u, "OWNER"))).map(u => u.id);
}

/** Initialize Damage at 0 Hit Points (setup hook, after every feature that changes the applied damage). */
export function initDamageAtZeroHP() {
    Hooks.on("dnd5e.preApplyDamage", _onPreApplyDamage);
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
}
