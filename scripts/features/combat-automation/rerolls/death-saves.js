/**
 * Dice Rerolls: Death saving throws. Unlike other rolls they change the creature as soon as they are rolled, so a
 * reroll takes the first result back and applies the new one, as dnd5e does when a Legendary Resistance is spent.
 * Part of the feature in `./index.js` (history and overview there). Also used by Retroactive Advantage.
 */
import { keepStableSuccesses } from "../secret-death-saves.js";

const DEATH = "system.attributes.death";
const HP = "system.attributes.hp.value";

/**
 * The creature's death saves before a card's result, or null when the result can't be taken back: dnd5e hasn't
 * applied it (yet), or the creature changed since, e.g. was healed.
 * @param {ChatMessage} message
 * @param {Actor5e|null} actor
 * @returns {{success: number, failure: number}|null}
 */
export function undoDeathSave(message, actor) {
    const death = actor?.system.attributes?.death;
    const deltas = message.system?.deltas?.actor ?? [];
    if (!death || !deltas.length || message.system.resisted) return null;
    const before = path => foundry.utils.getProperty(actor, path) - (deltas.find(d => d.keyPath === path)?.delta ?? 0);
    const success = before(`${DEATH}.success`);
    const failure = before(`${DEATH}.failure`);
    const inRange = [success, failure].every(n => (n >= 0) && (n < 3));
    return (inRange && (before(HP) === 0)) ? { success, failure } : null;
}

/** Remove Dead and the defeated mark; Unconscious comes back as dnd5e's own setting says. */
async function _undoDeath(actor) {
    if (actor.statuses.has("dead")) await actor.toggleStatusEffect("dead", { active: false });
    const combatants = game.combats.contents.flatMap(c => c.combatants.filter(x => x.defeated && (x.actor === actor)));
    for (const combatant of combatants) await combatant.update({ defeated: false });
    await actor.updateDowned({});
}

/**
 * Replace the applied result of a death saving throw with that of its new roll.
 * @param {ChatMessage} message
 * @param {Actor5e} actor
 * @param {D20Roll} roll
 * @returns {Promise<object>}  Changes for the card, which shows the outcome.
 */
export async function replaceDeathSave(message, actor, roll) {
    const before = undoDeathSave(message, actor);
    if (!before) return {};
    const { AttributesFields } = dnd5e.dataModels.actor;
    const { outcome, updates } = AttributesFields.applyDeathSaveResult(before, {
        isSuccess: roll.total >= (roll.options.target ?? 10),
        isCritical: roll.isCritical,
        isFumble: roll.isFumble
    });
    keepStableSuccesses(actor, outcome, updates);
    const after = { [`${DEATH}.success`]: before.success, [`${DEATH}.failure`]: before.failure, [HP]: 0, ...updates };
    const start = { [`${DEATH}.success`]: before.success, [`${DEATH}.failure`]: before.failure, [HP]: 0 };
    const deltas = Object.entries(after)
        .map(([keyPath, value]) => ({ keyPath, delta: value - start[keyPath] }))
        .filter(d => d.delta);
    await actor.update(after);
    // The third failure is taken back: so is the death it caused. With more than 0 HP that happens by itself
    if ((message.system.outcome === "death") && !["death", "revive"].includes(outcome)) await _undoDeath(actor);
    return { "system.deltas.actor": deltas, "system.outcome": outcome };
}
