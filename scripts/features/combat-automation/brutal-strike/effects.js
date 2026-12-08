/**
 * Brutal Strike: Creating, tracking and using up the Brutal Strike effects.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { getMidiWorkflow } from "../../../utils/module-compat.js";
import { deleteEffect, deleteEffects } from "../../../utils/effect-deletion.js";
import { addRollModes, singleAttackTarget } from "../../../utils/attack-context.js";
import { emitToActiveGM } from "../../../utils/socket-router.js";
import { ACTIVITY_NAMES, DEFAULT_ICON, EFFECT_NAMES, FLAG, KIND_KEY, OWN_CHANGES, PHB_IDS, _applied, staggerUsed, usedTurn } from "./rules.js";
import { combatOf } from "./turns.js";
import { kindLabel } from "./picker.js";

/**
 * The activity of an effect kind on the Brutal Strike item.
 * @param {Item5e} item
 * @param {string} kind
 * @returns {Activity|null}
 */
export function _activity(item, kind) {
    const activities = item?.system?.activities;
    if (!activities) return null;
    return activities.get?.(PHB_IDS[kind].activity)
        ?? activities.find?.(a => a.name === ACTIVITY_NAMES[kind])
        ?? null;
}

/**
 * The item's effect for a kind, looked up once per cached feature.
 * @param {{item: Item5e, sources: object}} feature
 * @param {string} kind
 * @returns {ActiveEffect|null}
 */
function _sourceEffect(feature, kind) {
    if (kind in feature.sources) return feature.sources[kind];
    const item = feature.item;
    const fromActivity = (_activity(item, kind)?.effects ?? []).map(e => item.effects.get(e._id)).find(Boolean);
    const effect = fromActivity
        ?? PHB_IDS[kind].effects.map(id => item.effects.get(id)).find(Boolean)
        ?? item.effects.find(e => e.name === EFFECT_NAMES[kind])
        ?? null;
    feature.sources[kind] = effect;
    return effect;
}

/**
 * Data of one Brutal Strike effect: the item's own, or ours when the item has none.
 * @param {string} kind
 * @param {Actor5e} attacker
 * @param {{item: Item5e, sources: object}} feature
 * @returns {object}
 */
export function _effectData(kind, attacker, feature) {
    const source = _sourceEffect(feature, kind);
    const key = KIND_KEY[kind];
    let data;
    if (source) {
        data = source.toObject();
        delete data._id;
        delete data.start;
        delete data.folder;
        data.duration = { ...(data.duration ?? {}), expiry: "sourceStart", expired: false };
    } else {
        data = {
            name: game.i18n.localize(`ND5T.BrutalStrike.${key}.Effect`),
            img: DEFAULT_ICON,
            description: `<p>${game.i18n.localize(`ND5T.BrutalStrike.${key}.Description`)}</p>`,
            duration: { expiry: "sourceStart" },
            system: { changes: foundry.utils.deepClone(OWN_CHANGES[kind]) }
        };
    }
    data.transfer = false;
    data.disabled = false;
    data.origin = feature.item.uuid;
    data.showIcon = CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS;
    data.system ??= {};
    data.system.origin = { ...(data.system.origin ?? {}), actor: attacker.uuid, item: feature.item.uuid };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.${FLAG}`, {
        kind,
        source: attacker.uuid,
        combatId: combatOf(attacker)?.id ?? null
    });
    return data;
}

/**
 * Post the choice and apply the effects to the target(s).
 * @param {Actor5e} attacker
 * @param {{item: Item5e, tier: number, sources: object}} feature
 * @param {string[]} kinds
 * @param {TokenDocument[]} targets
 */
export async function applyChoice(attacker, feature, kinds, targets) {
    const escape = foundry.utils.escapeHTML;
    const effects = kinds.map(k => kindLabel(feature, k)).join(game.i18n.localize("ND5T.BrutalStrike.And"));
    const targetNames = targets.map(t => t.name).join(", ");
    const name = attacker.name;
    let content = `<p>${escape(targetNames
        ? game.i18n.format("ND5T.BrutalStrike.Chat", { name, effects, targets: targetNames })
        : game.i18n.format("ND5T.BrutalStrike.ChatNoTarget", { name, effects }))}</p>`;
    if (kinds.includes("forceful")) {
        content += `<p>${escape(game.i18n.format("ND5T.BrutalStrike.Forceful.Reminder", { name, target: targetNames || "-" }))}</p>`;
    }
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: attacker }),
        flavor: feature.item.name,
        content: `<div class="nd5t-brutal-strike-card">${content}</div>`
    });

    const applied = kinds.filter(k => k !== "forceful");
    if (!applied.length) return;
    const effectData = applied.map(k => _effectData(k, attacker, feature));
    for (const token of targets) {
        const actor = token.actor;
        if (!actor) continue;
        if (actor.isOwner) await applyOnActor(actor, effectData);
        else emitToActiveGM({ action: "brutalStrikeApply", actorUuid: actor.uuid, attackerUuid: attacker.uuid, kinds: applied }, { notify: "ND5T.NoGMConnected" });
    }
}

/**
 * Create Brutal Strike effects on an actor (owner or GM), replacing a Hamstring Blow and the attacker's earlier
 * effects of the same kinds.
 * @param {Actor5e} actor
 * @param {object[]} effectData
 */
export async function applyOnActor(actor, effectData) {
    const replace = new Set();
    for (const data of effectData) {
        const { kind, source } = data.flags?.[MODULE_ID]?.[FLAG] ?? {};
        for (const effect of actor.effects) {
            const flag = effect.flags?.[MODULE_ID]?.[FLAG];
            if (!flag || (flag.kind !== kind)) continue;
            // Only the most recent Hamstring Blow counts, whoever made it
            if ((kind === "hamstring") || (flag.source === source) || effect.duration?.expired) replace.add(effect.id);
        }
    }
    if (replace.size) await deleteEffects(actor, [...replace]);
    await actor.createEmbeddedDocuments("ActiveEffect", effectData);
    debug(`Brutal Strike | ${effectData.map(e => e.name).join(", ")} on ${actor.name}`);
}

/**
 * Mark a Staggered effect's Disadvantage as used (owner, or the active GM through the socket). The effect stays:
 * it still bars Opportunity Attacks until the start of the attacker's next turn.
 * @param {string} uuid
 */
export async function markStaggerUsed(uuid) {
    staggerUsed.add(uuid);
    const effect = fromUuidSync(uuid, { strict: false });
    if (!effect || !(effect.parent instanceof Actor)) return;
    if (effect.isOwner) {
        try {
            await effect.setFlag(MODULE_ID, `${FLAG}.saveUsed`, true);
        } catch (err) {
            // The effect may have expired meanwhile
            if (effect.parent?.effects.has(effect.id)) throw err;
        }
    } else emitToActiveGM({ action: "brutalStrikeStaggerUsed", uuid });
}

/**
 * Remove one of our effects (owner, or the active GM through the socket).
 * @param {string} uuid
 */
export async function removeEffectByUuid(uuid) {
    const effect = fromUuidSync(uuid, { strict: false });
    if (!effect || !(effect.parent instanceof Actor)) return;
    if (effect.isOwner) await deleteEffect(effect);
    else {
        emitToActiveGM({ action: "brutalStrikeRemove", uuid }, { notify: "ND5T.NoGMConnected" });
    }
}

// ── Effect registry ───────────────────────────────────────────────────

/**
 * Add or remove one of our effects in the registry.
 * @param {ActiveEffect} effect
 * @param {boolean} present
 */
export function track(effect, present) {
    const kind = effect?.flags?.[MODULE_ID]?.[FLAG]?.kind;
    const actor = effect?.parent;
    if (!kind || !(actor instanceof Actor)) return;
    const key = actor.uuid;
    let ids = _applied.get(key);
    if (present) {
        if (!ids) _applied.set(key, ids = new Map());
        ids.set(effect.id, kind);
    } else {
        staggerUsed.delete(effect.uuid);
        if (!ids) return;
        ids.delete(effect.id);
        if (!ids.size) _applied.delete(key);
    }
}

/** ready: register our effects already in the world (world actors, and unlinked tokens that carry effects). */
export function scanApplied() {
    const scan = actor => {
        for (const effect of actor?.effects ?? []) track(effect, true);
    };
    for (const actor of game.actors) scan(actor);
    for (const scene of game.scenes) {
        for (const token of scene.tokens) {
            if (token.actorLink || !token.delta?.effects?.some(e => e.flags?.[MODULE_ID]?.[FLAG])) continue;
            scan(token.actor);
        }
    }
}

/**
 * One of our active effects of a kind on the actor.
 * @param {Actor5e} actor
 * @param {string} kind
 * @param {function(ActiveEffect): boolean} [filter]
 * @returns {ActiveEffect|null}
 */
function _activeEffect(actor, kind, filter) {
    const ids = actor ? _applied.get(actor.uuid) : null;
    if (!ids) return null;
    for (const [id, k] of ids) {
        if (k !== kind) continue;
        const effect = actor.effects.get(id);
        if (effect?.active && !effect.duration?.expired && (!filter || filter(effect))) return effect;
    }
    return null;
}

/**
 * Sundering Blow: +5 on the next attack against the creature by anyone but the Barbarian who sundered it.
 * @param {object} config
 * @param {Actor5e} attacker
 */
export function addSunderingBonus(config, attacker) {
    const target = singleAttackTarget(getMidiWorkflow(config));
    const effect = _activeEffect(target?.actor, "sundering",
        e => e.flags[MODULE_ID][FLAG].source !== attacker.uuid);
    const roll = config.rolls?.[0];
    if (!effect || !roll) return;
    roll.parts = [...(roll.parts ?? []), "5"];
    roll.options ??= {};
    roll.options.nd5tSundered = effect.uuid;
    debug(`Brutal Strike | ${target.name} is Sundered: +5 for ${attacker.name}`);
}

/**
 * dnd5e.preRollSavingThrow: Staggering Blow's Disadvantage on the next save.
 * @param {object} config
 */
export function onPreRollSavingThrow(config) {
    try {
        if (!_applied.size) return;
        const effect = _activeEffect(config.subject, "staggering",
            e => !e.flags[MODULE_ID][FLAG].saveUsed && !staggerUsed.has(e.uuid));
        if (!effect) return;
        addRollModes(config, { disadvantage: true, source: effect.name });
        for (const roll of config.rolls ?? []) {
            roll.options ??= {};
            roll.options.nd5tStaggered = effect.uuid;
        }
        config.nd5tStaggered = effect.uuid;
        debug(`Brutal Strike | ${config.subject.name} is Staggered: Disadvantage on this save`);
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: preRollSavingThrow failed`, err);
    }
}

/**
 * dnd5e.rollSavingThrow: Staggered's Disadvantage is used up by that save (the effect stays until its expiry).
 * @param {D20Roll[]} rolls
 */
export function onRollSavingThrow(rolls) {
    const uuid = rolls?.find(r => r.options?.nd5tStaggered)?.options.nd5tStaggered;
    if (uuid) markStaggerUsed(uuid).catch(err => console.error(`${MODULE_ID} | Brutal Strike: marking Staggered failed`, err));
}

/**
 * deleteCombat: forget turn usage, and (active GM) remove effects left over from that combat.
 * @param {Combat} combat
 */
export async function onDeleteCombat(combat) {
    try {
        for (const [key, turn] of usedTurn) if (turn.startsWith(`${combat.id}:`)) usedTurn.delete(key);
        if (!game.users.activeGM?.isSelf) return;
        // dnd5e's combat exit deletes the "start of next turn" effects of every combatant itself (unless Disable
        // Active Effect Expiry is on); deleting them here too made one of the two deletions fail
        const combatants = getSetting("disableActiveEffectExpiry")
            ? new Set()
            : new Set((combat.combatants ?? []).map(c => c.actor?.uuid).filter(Boolean));
        for (const [actorUuid, ids] of [..._applied]) {
            if (combatants.has(actorUuid)) continue;
            const actor = fromUuidSync(actorUuid, { strict: false });
            if (!actor) continue;
            const stale = [...ids.keys()].filter(id => actor.effects.get(id)?.flags?.[MODULE_ID]?.[FLAG]?.combatId === combat.id);
            if (stale.length) await deleteEffects(actor, stale);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Brutal Strike: cleanup after combat failed`, err);
    }
}

// ── Socket ────────────────────────────────────────────────────────────
