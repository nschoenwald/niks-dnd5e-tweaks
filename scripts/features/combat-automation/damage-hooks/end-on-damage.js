/**
 * Damage Hooks: Effects That End on Damage.
 *
 * `dnd5e.damageActor` (every client, for any loss of Hit Points or Temporary Hit Points, whatever applied it) on the
 * active GM. Each effect on the creature whose source item says so ends:
 *  - "end": the whole effect (Sleep, Hypnotic Pattern, Catnap, Sleep Breath, Friends…);
 *  - "wake": only the Unconscious condition (Drow Poison, Oil of Taggit, the Pseudodragon's Sting, Symbol's Sleep
 *    glyph, Eyebite's Asleep…). An effect that has nothing else is removed, otherwise Unconscious is taken off it.
 *
 * Effects the creature gives itself, effects DAE ends on damage itself (special duration `isDamaged`) and items
 * automated by midi-qol / CAT are left alone. Saves on damage (Tasha's Hideous Laughter, Dominate Person…) are
 * Repeat Saves' part.
 */
import { MODULE_ID, debug } from "../../../context.js";
import { deleteEffects } from "../../../utils/effect-deletion.js";
import { effectSource, endOnDamageRule, isLeftToMidi, whisperTargets } from "./source.js";

/**
 * End the effects a creature loses by taking damage.
 * @param {Actor5e} actor
 */
export async function endEffectsOnDamage(actor) {
    const ends = [];
    const wakes = [];
    for (const effect of actor.effects ?? []) {
        if (effect.disabled || effect.transfer) continue;
        const special = effect.flags?.dae?.specialDuration;
        if (Array.isArray(special) && special.includes("isDamaged")) continue;
        const { activity, item } = effectSource(effect);
        if (!item || (item.actor === actor) || isLeftToMidi(item)) continue;
        const rule = endOnDamageRule(effect, item, activity);
        if (rule === "end") ends.push(effect);
        else if ((rule === "wake") && effect.statuses?.has("unconscious")) wakes.push(effect);
    }
    if (!ends.length && !wakes.length) return;

    const remove = [...ends, ...wakes.filter(e => e.statuses.size <= 1)];
    const strip = wakes.filter(e => e.statuses.size > 1);
    if (remove.length) await deleteEffects(actor, remove.map(e => e.id));
    if (strip.length) {
        await actor.updateEmbeddedDocuments("ActiveEffect", strip.map(e => ({
            _id: e.id, statuses: Array.from(e.statuses).filter(s => s !== "unconscious")
        })));
    }

    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const lines = [];
    if (ends.length) {
        lines.push(game.i18n.format("ND5T.DamageHooks.Ended", {
            name: esc(actor.name), effects: esc([...new Set(ends.map(e => e.name))].join(", "))
        }));
    }
    if (wakes.length) lines.push(game.i18n.format("ND5T.DamageHooks.Woke", { name: esc(actor.name) }));
    debug(`Damage Hooks | ${actor.name} took damage: ${[...ends, ...wakes].map(e => e.name).join(", ")}`);
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor }),
        whisper: whisperTargets(actor),
        content: `<div class="nd5t-damage-hooks-card">${lines.map(l => `<p>${l}</p>`).join("")}</div>`,
        flags: { [MODULE_ID]: { damageHooksCard: true } }
    });
}
