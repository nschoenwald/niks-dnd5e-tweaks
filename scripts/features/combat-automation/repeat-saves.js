/**
 * Feature: Repeat Saves at End of Turn
 * Description: At the end of a creature's turn, each effect it may shake off with a repeated saving throw (Hold
 *              Person, Slow, Confusion, Blindness/Deafness, monster abilities worded the same way…) gets a save prompt.
 *              A success ends the effect.
 *
 * @introduced v14.141.0
 * @updated v14.146.0 (saves only on damage: Dominate Person, Dominate Beast, Dominate Monster, Enslave…)
 * @updated v14.147.0 (Shared responsible-user rule)
 * @updated v14.155.1 (socket requests sent only to the user who handles them)
 * @updated v14.167.0 (a failed save that a reroll or Retroactive Advantage turns into a success ends the effect)
 * @updated v14.176.2 (and a success turned into a failure brings the effect back)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * Which effects (`_repeatSaveFor`): active effects on the creature whose source activity or item says the target
 * repeats the save at the end of each of its turns and a success ends it. Known spells by identifier (2014 and 2024),
 * otherwise English patterns in the activity's or item's description (the official content is English; other
 * languages simply don't match). Left out: effects that end on their own (`sourceStart` / `sourceEnd` / `targetStart`
 * / `targetEnd` expiry, e.g. Ray of Enfeeblement's Brief Enfeeblement), spells whose repeated save does something
 * else (Phantasmal Killer and Weird deal damage on a failure, Vision of Elapsing Eons adds Exhaustion; Contagion, Flesh to Stone and Prismatic Spray / Wall
 * count three saves), and effects with a midi-qol OverTime change (midi-qol rolls those itself).
 *
 * The save: ability and DC from the source save activity (the caster's current DC), else from the description's
 * `[[/save ability=… dc=…]]` enricher or "DC 15 Wisdom saving throw", with the caster's spell save DC for spells.
 *
 * When: `updateCombat` on the active GM, for the combatant whose turn just ended (`combat.previous`), when the
 * combat moves forward. Once per effect and turn. Dead creatures are skipped.
 *
 * How (setting `repeatSavesMode`, like Topple): a prompt card (dnd5e prompt message with a save button) whispered
 * to the creature's owners; with "promptDialog" the roll dialog also opens on the client of its first connected
 * player owner, else the active GM's; with "auto" the active GM rolls it without a dialog. The save started from the
 * card or the dialog is matched on the rolling client (`_pending`, set on the card's button click or when opening the
 * dialog) and tagged on its chat message. The result goes to the active GM (socket `repeatSaveResult`, sender must
 * own the creature), which ends the effect on a success (with the other effects of the same casting on the
 * creature) and stores the result on the card. A Legendary Resistance spent on the failed save (dnd5e sets
 * `system.resisted` on the save message) also ends it.
 *
 * Saves when the creature takes damage (Tasha's Hideous Laughter, 2014 and 2024, and text saying "each time it takes
 * damage" next to the repeated save): `dnd5e.damageActor` on the active GM (fires on every client for any loss of
 * Hit Points or temporary Hit Points) prompts the same way, with Advantage when the description says so ("Advantage
 * on the save if it's triggered by damage"; the Hideous Laughter spells always). Advantage is added in
 * preRollSavingThrow for the matched save, so it also applies to a save started from the card's button.
 *
 * Saves only on damage (Dominate Person, Dominate Beast, Dominate Monster, the Aboleth's Enslave, Dominate Mind, and
 * text saying "whenever the target takes damage, it repeats the save"): prompted after damage the same way, never at
 * the end of a turn. Saves that only count damage from some sources (Luring Song) are left out.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { deleteEffects } from "../../utils/effect-deletion.js";
import { addRollModes } from "../../utils/attack-context.js";
import { registerSocketHandlers, emitSocket, emitToActiveGM } from "../../utils/socket-router.js";
import { getResponsiblePlayer } from "../../utils/responsible-user.js";
import { registerRecognition } from "../../utils/automation-registry.js";

const CARD_FLAG = "repeatSave";
const SAVE_FLAG = "repeatSaveRoll";
const PSEUDO_EXPIRIES = new Set(["sourceStart", "sourceEnd", "targetStart", "targetEnd"]);
const ABILITIES = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };

/** Spells whose target repeats the save at the end of each of its turns, ending the spell on a success. */
const KNOWN = new Set([
    "hold-person", "hold-monster", "slow", "confusion", "blindness-deafness", "crown-of-madness", "wrathful-smite",
    "blinding-smite", "ray-of-enfeeblement", "power-word-stun", "tashas-hideous-laughter", "hideous-laughter",
    "sunburst", "eyebite"
]);

/** Spells whose repeated save does something else (damage on a failure, three successes or failures). */
const EXCLUDED = new Set([
    "phantasmal-killer", "weird", "contagion", "flesh-to-stone", "prismatic-spray", "prismatic-wall"
]);

/** Spells that also repeat the save each time the target takes damage, with Advantage. */
const DAMAGE_TRIGGER = new Set(["tashas-hideous-laughter", "hideous-laughter"]);

/** Spells and abilities whose target repeats the save only when it takes damage. */
const DAMAGE_ONLY = new Set(["dominate-person", "dominate-monster", "dominate-beast", "dominate-mind", "enslave"]);

/** Effects already prompted for, as "<combat>.<round>.<turn>.<effect uuid>" (active GM). */
const _prompted = new Set();
/** Active GM: changed saves are handled one after the other. */
let _changes = Promise.resolve();
/** The prompt whose save this client is rolling, until the save is rolled. */
let _pending = null;

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Plain text of a description.
 * @param {string} html
 * @returns {string}
 */
function _text(html) {
    return String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
}

/**
 * Whether a description says the target repeats the save at the end of each of its turns and a success ends it.
 * Only the sentence with the end-of-turn phrase and the one after it count, so the first save's own consequences
 * ("On a failed save, the target takes 4d6 damage") don't matter.
 * @param {string} text
 * @returns {boolean}
 */
function _textRepeats(text) {
    const plain = text
        .replace(/\[\[\/save[^\]]*\]\]/gi, "saving throw")
        .replace(/\[\[[^\]]*\]\]/g, "X")
        .replace(/&(?:amp;)?Reference\[[^\]]*\](?:\{([^}]*)\})?/g, (m, label) => label ?? "condition");
    const windows = plain.match(/[^.]*\bend of (?:each of )?(?:its|their|the target's|the creature's|that creature's) turns?\b[^.]*\.?(?:[^.]*\.)?/gi) ?? [];
    return windows.some(w => {
        if (!/(?:repeats?|another|makes? an?|can make an?)\b[^.]{0,60}\bsav(?:e|ing)|\brepeats? (?:it|the save)\b/i.test(w)) return false;
        if (/three (?:times|successes|failures)|on a failed save,? (?:it|the target|the creature) (?:takes|gains)|damage again/i.test(w)) return false;
        // 2024 Monster Manual: "Failure: … condition and repeats the save at the end of each of its turns" (a success
        // ends what the failure caused)
        if (/repeats the (?:saving throw|save) at the end of each of its turns/i.test(w)) return true;
        return /ending (?:the \w+ )?on (?:itself|a success)|on a success(?:ful save)?,? (?:the|this) \w+ ends|(?:the|this) \w+ ends (?:on|for) (?:it|the target|itself)|if it succeeds, (?:the|this) \w+ ends|escaping[^.]{0,40} on a success|on a successful save, (?:it|the target) is no longer/i.test(w);
    });
}

/**
 * Whether a description says the target repeats the save whenever it takes damage (and a success ends the effect).
 * @param {string} text
 * @returns {boolean}
 */
function _textRepeatsOnDamage(text) {
    if (/takes damage from a source other than/i.test(text)) return false;
    return /whenever (?:the )?(?:charmed )?(?:target|it|the creature) takes damage,? (?:the target |it )?(?:can )?repeats? the sav(?:e|ing throw)|repeats the (?:save|saving throw) whenever it takes damage/i.test(text);
}

/**
 * The activity and item an effect came from.
 * @param {ActiveEffect} effect
 * @returns {{activity: Activity|null, item: Item5e|null}}
 */
function _source(effect) {
    const o = effect.system?.origin ?? {};
    let activity = null;
    let item = null;
    for (const uuid of [o.activity, o.item, effect.origin]) {
        if (!uuid || (typeof uuid !== "string")) continue;
        const doc = fromUuidSync(uuid, { strict: false });
        if (!doc) continue;
        if (doc instanceof Item) item ??= doc;
        else if (doc.item instanceof Item) {
            activity ??= doc;
            item ??= doc.item;
        }
    }
    return { activity, item };
}

/**
 * The ability and DC of a repeated save, or null.
 * @param {Activity|null} activity
 * @param {Item5e} item
 * @param {string} text
 * @returns {{ability: string, dc: number}|null}
 */
function _saveOf(activity, item, text) {
    const saveActivity = (activity?.type === "save") ? activity
        : item.system.activities?.find(a => a.type === "save") ?? null;
    const abilities = saveActivity?.save?.ability;
    let ability = (typeof abilities === "string") ? abilities : (Array.from(abilities ?? [])[0] ?? null);
    let dc = Number(saveActivity?.save?.dc?.value) || null;

    const enricher = /\[\[\/save[^\]]*?ability=(\w+)[^\]]*?\]\]/i.exec(item.system.description?.value ?? "");
    const enricherDC = enricher ? /dc=(\d+)/i.exec(enricher[0]) : null;
    const written = /DC (\d+) (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(text);
    const named = /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(text);
    ability ??= enricher?.[1]?.toLowerCase().slice(0, 3) ?? ABILITIES[(written?.[2] ?? named?.[1] ?? "").toLowerCase()] ?? null;
    dc ??= Number(enricherDC?.[1]) || Number(written?.[1]) || null;
    if (!dc && (item.type === "spell")) dc = Number(item.actor?.system?.attributes?.spell?.dc) || null;
    if (!(ability in CONFIG.DND5E.abilities) || !dc) return null;
    return { ability, dc };
}

/**
 * The repeated save of an effect, or null when it has none.
 * @param {ActiveEffect} effect
 * @returns {{ability: string, dc: number, item: Item5e, endOfTurn: boolean, onDamage: boolean,
 *            damageAdvantage: boolean}|null}
 */
function _repeatSaveFor(effect) {
    if (!effect.active || effect.isSuppressed || effect.transfer) return null;
    if (PSEUDO_EXPIRIES.has(effect.duration?.expiry)) return null;
    const changes = effect.system?.changes ?? effect.changes ?? [];
    if (changes.some(c => String(c.key ?? "").startsWith("flags.midi-qol.OverTime"))) return null;
    const { activity, item } = _source(effect);
    if (!item || (item.parent === effect.parent)) return null;
    const identifier = item.system?.identifier ?? "";
    if (EXCLUDED.has(identifier)) return null;
    const text = `${_text(activity?.description?.chatFlavor)} ${_text(item.system.description?.value)}`;
    const endOfTurn = KNOWN.has(identifier) || _textRepeats(text);
    const damageOnly = !endOfTurn && (DAMAGE_ONLY.has(identifier) || _textRepeatsOnDamage(text));
    if (!endOfTurn && !damageOnly) return null;
    const save = _saveOf(activity, item, text);
    if (!save) return null;
    const onDamage = damageOnly || DAMAGE_TRIGGER.has(identifier)
        || /each time (?:it|the target|the creature) takes damage/i.test(text);
    const damageAdvantage = DAMAGE_TRIGGER.has(identifier)
        || /advantage on (?:the|this) sav(?:e|ing throw)[^.]{0,40}(?:triggered by|from) damage/i.test(text);
    return { ...save, item, endOfTurn, onDamage, damageAdvantage };
}

// ── Prompting ─────────────────────────────────────────────────────────

/**
 * Active GM: prompt the creature whose turn just ended for each effect it may shake off.
 * @param {Combat} combat
 * @param {object} changed
 */
async function _onUpdateCombat(combat, changed) {
    try {
        if (!game.user.isActiveGM || !getSetting("enableRepeatSaves")) return;
        if (!(("turn" in changed) || ("round" in changed))) return;
        const previous = combat.previous;
        if (!previous?.combatantId || !(previous.round < combat.round
            || ((previous.round === combat.round) && (previous.turn < combat.turn)))) return;
        const actor = combat.combatants.get(previous.combatantId)?.actor;
        if (!actor || actor.statuses?.has("dead")) return;

        const seen = new Set();
        for (const effect of actor.effects) {
            const save = _repeatSaveFor(effect);
            if (!save?.endOfTurn) continue;
            const key = `${combat.id}.${previous.round}.${previous.turn}.${effect.uuid}`;
            const group = effect.system?.origin?.message ?? effect.system?.origin?.activity ?? effect.origin ?? effect.id;
            if (_prompted.has(key) || seen.has(group)) continue;
            _prompted.add(key);
            seen.add(group);
            await _prompt(actor, effect, save);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Repeat Saves: could not prompt the save`, err);
    }
}

/**
 * Active GM: a creature that takes damage repeats the save against effects that allow it (Hideous Laughter).
 * @param {Actor5e} actor
 * @param {{hp: number, temp: number, total: number}} changes
 */
async function _onDamageActor(actor, changes) {
    try {
        if (!game.user.isActiveGM || !getSetting("enableRepeatSaves") || !(changes?.total < 0)) return;
        if (!actor?.effects?.size || actor.statuses?.has("dead")) return;
        const seen = new Set();
        for (const effect of actor.effects) {
            const save = _repeatSaveFor(effect);
            if (!save?.onDamage) continue;
            const group = effect.system?.origin?.message ?? effect.system?.origin?.activity ?? effect.origin ?? effect.id;
            if (seen.has(group)) continue;
            seen.add(group);
            await _prompt(actor, effect, save, { damage: true });
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Repeat Saves: could not prompt the save after damage`, err);
    }
}

/**
 * Create the prompt card for one effect and start the save as the mode setting says.
 * @param {Actor5e} actor
 * @param {ActiveEffect} effect
 * @param {{ability: string, dc: number, item: Item5e, damageAdvantage: boolean}} save
 * @param {{damage?: boolean}} [options]  Prompted because the creature took damage.
 */
async function _prompt(actor, effect, save, { damage = false } = {}) {
    const token = actor.token ?? actor.getActiveTokens?.(false, true)?.[0] ?? null;
    const abilityLabel = CONFIG.DND5E.abilities[save.ability]?.label ?? save.ability;
    const advantage = damage && save.damageAdvantage;
    const key = damage ? (advantage ? "PromptDamageAdvantage" : "PromptDamage") : "Prompt";
    const flavor = game.i18n.format(`ND5T.RepeatSaves.${key}`, {
        name: foundry.utils.escapeHTML(actor.name), spell: foundry.utils.escapeHTML(save.item.name), ability: abilityLabel
    });
    const message = await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor, token }),
        flavor,
        type: "prompt",
        system: { broadcast: false, buttons: [{ type: "save", ability: save.ability, dc: save.dc, format: "short" }] },
        whisper: game.users.filter(u => actor.testUserPermission(u, "OWNER")).map(u => u.id),
        flags: { [MODULE_ID]: { [CARD_FLAG]: {
            actorUuid: actor.uuid, effectUuid: effect.uuid, ability: save.ability, dc: save.dc, name: save.item.name,
            advantage, result: null
        } } }
    });
    debug(`Repeat Saves | ${actor.name}: ${save.ability.toUpperCase()} DC ${save.dc} against ${save.item.name}`);

    const mode = getSetting("repeatSavesMode");
    if (mode === "auto") await _rollSave(message.id, { configure: false });
    else if (mode !== "prompt") _requestDialog(message, actor);
}

/**
 * Open the roll dialog on the client responsible for the creature: its first connected player owner, else this
 * (active GM) client.
 * @param {ChatMessage} message
 * @param {Actor5e} actor
 */
function _requestDialog(message, actor) {
    const player = getResponsiblePlayer(actor);
    if (!player) {
        _rollSave(message.id);
        return;
    }
    emitSocket({ action: "repeatSaveDialog", userId: player.id, messageId: message.id }, { to: player });
}

/**
 * Roll the save of a prompt on this client (with the dialog unless `configure` is false).
 * @param {string} messageId
 * @param {object} [dialog]
 */
async function _rollSave(messageId, dialog = {}) {
    const state = game.messages.get(messageId)?.getFlag(MODULE_ID, CARD_FLAG);
    if (!state || state.result) return;
    const doc = fromUuidSync(state.actorUuid, { strict: false });
    const actor = doc?.actor ?? doc;
    if (!(actor instanceof Actor) || !actor.isOwner) return;
    const pending = { messageId, actorUuid: actor.uuid, ability: state.ability, dc: state.dc, advantage: state.advantage };
    _pending = pending;
    try {
        await actor.rollSavingThrow({ ability: state.ability, target: state.dc }, dialog);
    } catch (err) {
        console.error(`${MODULE_ID} | Repeat Saves: could not roll the save`, err);
    } finally {
        if (_pending === pending) _pending = null;
    }
}

// ── Card ──────────────────────────────────────────────────────────────

/**
 * dnd5e.renderChatMessage: remember the prompt whose button is clicked, and show the result.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    const state = message.getFlag?.(MODULE_ID, CARD_FLAG);
    const root = (html instanceof HTMLElement) ? html : html?.[0];
    if (!state || !(root instanceof HTMLElement)) return;
    if (state.result) {
        root.querySelectorAll('button[data-action="roll"]').forEach(b => { b.disabled = true; });
        const content = root.querySelector(".message-content") ?? root;
        if (content.querySelector(".nd5t-repeat-save-result")) return;
        const icon = { failed: "fa-lock", resisted: "fa-dragon" }[state.result] ?? "fa-lock-open";
        const key = { failed: "Failed", resisted: "Resisted" }[state.result] ?? "Saved";
        const div = document.createElement("div");
        div.className = "nd5t-repeat-save-result";
        div.innerHTML = `<i class="fa-solid ${icon}" inert></i> ${foundry.utils.escapeHTML(
            game.i18n.format(`ND5T.RepeatSaves.${key}`, { spell: state.name }))}`;
        content.append(div);
        return;
    }
    if (root.dataset.nd5tRepeatSave) return;
    root.dataset.nd5tRepeatSave = "true";
    // Capture phase: runs before dnd5e's own handler starts the roll
    root.addEventListener("click", event => {
        if (!event.target.closest?.('button[data-action="roll"]')) return;
        const current = message.getFlag(MODULE_ID, CARD_FLAG);
        if (current && !current.result) {
            _pending = {
                messageId: message.id, actorUuid: current.actorUuid, ability: current.ability, dc: current.dc,
                advantage: current.advantage
            };
        }
    }, { capture: true });
}

// ── Results ───────────────────────────────────────────────────────────

/**
 * dnd5e.preRollSavingThrow: tag the save of a prompt, so a Legendary Resistance spent on it can be traced back.
 * @param {object} config
 * @param {object} dialog
 * @param {object} message
 */
function _onPreRollSavingThrow(config, dialog, message) {
    const pending = _pending;
    if (!pending || (config?.ability !== pending.ability) || (config.subject?.uuid !== pending.actorUuid)) return;
    if (pending.advantage) addRollModes(config, { advantage: true });
    if (!message) return;
    foundry.utils.setProperty(message, `data.flags.${MODULE_ID}.${SAVE_FLAG}`, { promptId: pending.messageId });
}

/**
 * dnd5e.rollSavingThrow: send the result of a prompt's save to the active GM.
 * @param {D20Roll[]} rolls
 * @param {object} data
 */
function _onRollSavingThrow(rolls, { ability, subject } = {}) {
    const pending = _pending;
    if (!pending || (ability !== pending.ability) || (subject?.uuid !== pending.actorUuid)) return;
    _pending = null;
    const roll = rolls?.[0];
    if (!roll) return;
    const result = (roll.total >= pending.dc) ? "saved" : "failed";
    if (game.user.isActiveGM) {
        _resolve(pending.messageId, result, game.user)
            .catch(err => console.error(`${MODULE_ID} | Repeat Saves: could not resolve the save`, err));
        return;
    }
    emitToActiveGM({ action: "repeatSaveResult", userId: game.users.activeGM?.id, messageId: pending.messageId, result },
        { notify: "ND5T.NoGMConnected" });
}

/**
 * Active GM: store the result on the card and end the effect on a success.
 * @param {string} messageId
 * @param {"saved"|"failed"|"resisted"} result
 * @param {User} user  Who reported it.
 * @param {{changed?: boolean}} [options]  The save's roll was changed afterwards: its result replaces the earlier one.
 */
async function _resolve(messageId, result, user, { changed = false } = {}) {
    const message = game.messages.get(messageId);
    const state = message?.getFlag(MODULE_ID, CARD_FLAG);
    if (!state || (state.result === result)) return;
    // A Legendary Resistance is final
    if (state.result && (result !== "resisted") && (!changed || (state.result === "resisted"))) return;
    const doc = fromUuidSync(state.actorUuid, { strict: false });
    const actor = doc?.actor ?? doc;
    if (!(actor instanceof Actor) || !(user.isGM || actor.testUserPermission(user, "OWNER"))) return;
    if (changed && (result === "failed") && (state.result === "saved") && !await _restore(actor, state)) return;
    await message.setFlag(MODULE_ID, `${CARD_FLAG}.result`, result);
    if (result === "failed") return;

    const effect = fromUuidSync(state.effectUuid, { strict: false });
    if (!(effect instanceof ActiveEffect) || (effect.parent !== actor)) return;
    const group = effect.system?.origin?.message ?? effect.system?.origin?.activity ?? null;
    const ended = actor.effects.filter(e => (e === effect)
        || (group && ((e.system?.origin?.message ?? e.system?.origin?.activity) === group)));
    // Kept on the card in case the save is changed into a failure
    if (result === "saved") await message.setFlag(MODULE_ID, `${CARD_FLAG}.ended`, ended.map(e => e.toObject()));
    await deleteEffects(actor, ended.map(e => e.id));
    debug(`Repeat Saves | ${actor.name} shook off ${state.name} (${result})`);
}

/**
 * Active GM: bring back the effects a save ended, because its changed roll fails. They keep their id, start and
 * duration.
 * @param {Actor5e} actor
 * @param {object} state  The card's flag.
 * @returns {Promise<boolean>}  False when the spell itself is over (its caster no longer concentrates on it).
 */
async function _restore(actor, state) {
    const missing = (state.ended ?? []).filter(e => !actor.effects.has(e._id));
    const back = missing.filter(e => {
        const source = e.flags?.dnd5e?.dependentOn;
        return !source || Boolean(fromUuidSync(source, { relative: actor, strict: false }));
    });
    if (missing.length && !back.length) {
        debug(`Repeat Saves | ${state.name} is over, not restored on ${actor.name}`);
        return false;
    }
    if (back.length) await actor.createEmbeddedDocuments("ActiveEffect", back, { keepId: true });
    debug(`Repeat Saves | ${actor.name} fails the changed save, ${state.name} continues`);
    return true;
}

/**
 * Active GM: a Legendary Resistance spent on a prompt's failed save ends the effect too, and so does a changed roll
 * that now succeeds. One that now fails brings it back.
 * @param {ChatMessage} message
 * @param {object} changes
 */
function _onUpdateChatMessage(message, changes) {
    if (!game.user.isActiveGM) return;
    const resisted = foundry.utils.getProperty(changes, "system.resisted") === true;
    if (!resisted && !("rolls" in changes)) return;
    const promptId = message.getFlag(MODULE_ID, SAVE_FLAG)?.promptId;
    if (!promptId) return;
    const dc = game.messages.get(promptId)?.getFlag(MODULE_ID, CARD_FLAG)?.dc;
    const total = message.rolls[0]?.total;
    if (!resisted && !(Number.isFinite(total) && Number.isFinite(dc))) return;
    const result = resisted ? "resisted" : (total >= dc) ? "saved" : "failed";
    _changes = _changes.then(() => _resolve(promptId, result, game.user, { changed: !resisted }))
        .catch(err => console.error(`${MODULE_ID} | Repeat Saves: could not resolve the changed save`, err));
}

/**
 * Socket: open a prompt's roll dialog on this player client, or (active GM) take a reported result.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if (data?.userId !== game.user.id) return;
    const sender = game.users.get(senderId);
    if (!sender) return;
    if (data.action === "repeatSaveDialog") {
        if (sender.isGM) await _rollSave(data.messageId);
        return;
    }
    if ((data.action === "repeatSaveResult") && game.user.isActiveGM && ["saved", "failed"].includes(data.result)) {
        await _resolve(data.messageId, data.result, sender);
    }
}

/**
 * Forget the prompts of a deleted combat.
 * @param {Combat} combat
 */
function _onDeleteCombat(combat) {
    for (const key of _prompted) if (key.startsWith(`${combat.id}.`)) _prompted.delete(key);
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the hooks. Called in "setup".
 */
export function initRepeatSaves() {
    Hooks.on("updateCombat", _onUpdateCombat);
    Hooks.on("deleteCombat", _onDeleteCombat);
    Hooks.on("dnd5e.damageActor", _onDamageActor);
    Hooks.on("dnd5e.renderChatMessage", _onRenderChatMessage);
    Hooks.on("dnd5e.preRollSavingThrow", _onPreRollSavingThrow);
    Hooks.on("dnd5e.rollSavingThrow", _onRollSavingThrow);
    Hooks.on("updateChatMessage", _onUpdateChatMessage);
}

registerSocketHandlers("Repeat Saves", ["repeatSaveDialog", "repeatSaveResult"], _onSocketMessage);

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableRepeatSaves", item => {
    if (!(item instanceof Item) || !item.effects?.size) return null;
    const id = item.system?.identifier ?? "";
    if (EXCLUDED.has(id)) return null;
    if (KNOWN.has(id) || DAMAGE_ONLY.has(id)) return { by: "identifier", id };
    const description = _text(item.system?.description?.value);
    const texts = [description, ...Array.from(item.system?.activities ?? []).map(a => `${_text(a.description?.chatFlavor)} ${description}`)];
    return texts.some(text => (_textRepeats(text) || _textRepeatsOnDamage(text)) && _saveOf(null, item, text)) ? { by: "text" } : null;
});
