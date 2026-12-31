/**
 * Feature: Healer Feat Automation
 * Description: Battle Medic of the 2024 Healer feat uses the target's Hit Point Die and spends it, together with a
 * use of the Healer's Kit, when the healing is applied. Healing Rerolls also reroll 1s on healing spells.
 *
 * @introduced v14.137.0
 * @updated v14.147.0 (Chat scan capped at the last 100 messages)
 * @updated v14.151.0 (Newest messages read without copying the message collection; Battle Medic dialog: pick the
 *   creature and its Hit Point Die, then use, roll, apply and spend automatically; an explicitly chosen activity's die
 *   is respected; spending happens locally when the applier owns everything; roll card targets were not recognized)
 * @updated v14.155.1 (sends through the socket router's emitToActiveGM)
 * @updated v14.155.1 (Healer's Kit found through the shared item matcher)
 * @updated v14.164.4 (no healing when the use is refused; the dialog doesn't open when nobody has Hit Point Dice left)
 * @updated v14.179.0 (shown in the Automation section)
 *
 * Healer (PHB 2024), Battle Medic: "If you have a Healer's Kit, you can expend one use of it and tend to a creature
 * within 5 feet of yourself as a Utilize action. That creature can expend one of its Hit Point Dice, and you then roll
 * that die. The creature regains a number of Hit Points equal to the roll plus your Proficiency Bonus." Healing
 * Rerolls: dice rolled to restore Hit Points with a spell or Battle Medic reroll a 1 once.
 *
 * The PHB item (identifier `healer`, rules 2024) has four heal activities, "Heal d6" to "Heal d12" (`1dXr1 + @prof`),
 * and leaves the kit and the Hit Point Die to the players. Battle Medic activities are the heal activities of that
 * feat (2024 by `system.source.rules`, or by the world's rules when the feat has none) whose formula has a die.
 *
 * - Dialog: `Item5e#use` is wrapped. When all usable activities of the feat are Battle Medic activities, the
 *   activity choice is replaced by the Battle Medic dialog: player characters and player-owned NPCs (tokens on the
 *   viewed scene, sorted by distance, the healer included; without any, the world's player-owned actors), each with
 *   its Hit Points, distance and a choice of its Hit Point Die sizes left (largest first; creatures without any can't
 *   be picked). Reach (5 feet) and the Healer's Kit only warn. The current target is preselected.
 *   After "Heal": the activity of the chosen die size is used (no usage dialog), its healing rolled (no roll dialog)
 *   with the chosen die, and applied to the creature with the roll card as origin, which spends as below. A client
 *   that doesn't own the creature asks the active GM (socket `battleMedicApply`); the GM only applies a flagged roll
 *   card written by the sender, for a healer the sender owns, once.
 *   With midi-qol active, only tokens are offered: the creature is targeted and the activity used normally, so
 *   midi-qol's own roll and apply settings decide the rest; the chosen die is still rolled and spent on apply.
 * - Use (`dnd5e.preUseActivity`): a warning when the healer has no Healer's Kit with uses left (not after the dialog,
 *   which shows it). Nothing is blocked.
 * - Roll (`dnd5e.preRollDamageV2`): with exactly one target (the dialog's choice, else the roll card's targets), the
 *   formula's die becomes the chosen die, else the activity's die when the target has that size left, else the
 *   target's largest available Hit Point Die (rerolling 1s), and the roll message remembers target, die and healer
 *   (flag `battleMedic`). A target without Hit Point Dice left stops the roll; zero or several targets only warn and
 *   roll the activity's own die without spending anything.
 * - Apply (`dnd5e.applyDamage`, healing to the flagged target): the roll card is found from `options.origin` (dnd5e's
 *   damage tray: the roll message; context menu and midi-qol: the usage card, whose newest flagged healing roll counts).
 *   One Hit Point Die of that size is spent (any size left as a fallback; NPCs: their single pool) and one use of the
 *   healer's Healer's Kit (destroyed when empty and set to be), once per roll card, and recorded on the card. A GM, or
 *   an applier who owns the creature, the healer and the card, spends locally; others ask the active GM through the
 *   socket router (the sender must own the target). A spent card's apply tray renders collapsed.
 * - Healing Rerolls for spells (sub-setting): healing rolls of spells cast by a creature with the feat get `r1` on every
 *   die without a reroll modifier. Temporary Hit Points aren't restored Hit Points and are left alone.
 */
import { MODULE_ID, debug, getSetting, isFeatureActive } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { registerSocketHandlers, emitToActiveGM } from "../../utils/socket-router.js";
import { newestMessages } from "../../utils/recent-messages.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { DAMAGE_TRAY, collapseTrayOnce } from "../../utils/tray-state.js";
import { findItem } from "../../utils/item-match.js";
import { registerRecognition, recognizeItem } from "../../utils/automation-registry.js";

const FLAG = "battleMedic";
const SOCKET_ACTION = "battleMedicSpend";
const APPLY_ACTION = "battleMedicApply";

/** A die term with its modifiers, not part of a longer word (`@scale.x.d6`). */
const DIE_PATTERN = /(?<![\w@.])(\d*)d(\d+)((?:[a-z]+[<>=]*\d*)*)/gi;

/** Roll messages whose spending is in progress on this (GM) client. */
const _spending = new Set();

/** Roll messages whose healing is being applied on this client (dialog flow). */
const _applying = new Set();

/**
 * The dialog's choice for the next Battle Medic roll of an activity, by activity uuid: `{target, die, expires}`.
 * Read by the roll hook; midi-qol rolls later, so it is kept for a minute.
 * @type {Map<string, {target: string, die: number, expires: number}>}
 */
const _pending = new Map();

/** How many of the newest chat messages are searched for a Battle Medic roll card. */
const MAX_SCAN = 100;

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Whether the world uses the 2024 rules.
 * @returns {boolean}
 */
function _isModernRules() {
    try {
        return (dnd5e?.settings?.rulesVersion ?? game.settings.get("dnd5e", "rulesVersion")) === "modern";
    } catch {
        return false;
    }
}

/**
 * Whether an item is the 2024 Healer feat.
 * @param {Item5e|null} item
 * @returns {boolean}
 */
function _isHealerFeat(item) {
    if ((item?.type !== "feat")
        || ((item.system?.identifier !== "healer") && (item.name?.trim().toLowerCase() !== "healer"))) return false;
    const rules = item.system?.source?.rules;
    return rules ? (String(rules) === "2024") : _isModernRules();
}

/**
 * The actor's 2024 Healer feat, if any.
 * @param {Actor5e|null} actor
 * @returns {Item5e|null}
 */
function _healerFeat(actor) {
    return actor?.items?.find(_isHealerFeat) ?? null;
}

/**
 * Whether an activity is a Battle Medic heal of the Healer feat.
 * @param {Activity|null} activity
 * @returns {boolean}
 */
function _isBattleMedic(activity) {
    if ((activity?.type !== "heal") || !_isHealerFeat(activity.item)) return false;
    DIE_PATTERN.lastIndex = 0;
    return DIE_PATTERN.test(activity.healing?.formula ?? "");
}

/**
 * The die size of a Battle Medic activity's formula.
 * @param {Activity} activity
 * @returns {number|null}
 */
function _activityDie(activity) {
    DIE_PATTERN.lastIndex = 0;
    const match = DIE_PATTERN.exec(activity.healing?.formula ?? "");
    return match ? Number(match[2]) : null;
}

/**
 * A Healer's Kit of the actor with uses left, if any.
 * @param {Actor5e|null} actor
 * @returns {Item5e|null}
 */
function _healersKit(actor) {
    return findItem(actor, { identifiers: ["healers-kit"], names: /^healer'?s kit$/i },
        { filter: i => (Number(i.system?.uses?.max) > 0) && (Number(i.system.uses.value) > 0) });
}

/**
 * The Hit Point Die sizes an actor has left, largest first.
 * @param {Actor5e|null} actor
 * @returns {{faces: number, count: number}[]}
 */
function _hitDieSizes(actor) {
    const hd = actor?.system?.attributes?.hd;
    if (!hd) return [];
    if (actor.system.isNPC) {
        const faces = Number(hd.denomination) || null;
        return (faces && (Number(hd.value) > 0)) ? [{ faces, count: Number(hd.value) }] : [];
    }
    return Object.entries(hd.bySize ?? {}).filter(([, count]) => count > 0)
        .map(([die, count]) => ({ faces: Number(die.slice(1)), count }))
        .sort((a, b) => b.faces - a.faces);
}

/**
 * The actors targeted for a roll: the roll card's targets, else the user's targets.
 * @param {object} [message]  Roll message configuration.
 * @returns {Actor5e[]}
 */
function _targetActors(message) {
    const descriptors = message?.data?.system?.targets;
    if (Array.isArray(descriptors) && descriptors.length) {
        // dnd5e's descriptors hold `token` and `actor` uuids
        return descriptors.map(t => (t.token ? fromUuidSync(t.token, { strict: false })?.actor : null)
            ?? fromUuidSync(t.actor ?? t.uuid, { strict: false })).filter(Boolean);
    }
    return Array.from(game.user.targets ?? []).map(t => t.actor).filter(Boolean);
}

// ── Formula ───────────────────────────────────────────────────────────

/**
 * Add `r1` to a die term unless it already rerolls.
 * @param {string} modifiers
 * @returns {string}
 */
function _withReroll(modifiers) {
    return /r/i.test(modifiers) ? modifiers : `${modifiers}r1`;
}

/**
 * Make the first die of a formula a single die of the given size that rerolls 1s.
 * @param {string} formula
 * @param {number} faces
 * @returns {string}
 */
function _setDie(formula, faces) {
    let done = false;
    return formula.replace(DIE_PATTERN, (match, count, size, modifiers) => {
        if (done) return match;
        done = true;
        return `1d${faces}${_withReroll(modifiers)}`;
    });
}

/**
 * Make every die of a formula reroll 1s.
 * @param {string} formula
 * @returns {string}
 */
function _rerollOnes(formula) {
    return formula.replace(DIE_PATTERN, (match, count, size, modifiers) => `${count}d${size}${_withReroll(modifiers)}`);
}

// ── Use ───────────────────────────────────────────────────────────────

/**
 * Wrapper for Item5e#use: one Battle Medic entry instead of the choice between die sizes.
 * @param {Function} wrapped
 * @param {object} [config]
 * @param {object} [dialog]
 * @param {object} [message]
 * @returns {Promise<*>}
 */
function _wrapItemUse(wrapped, config = {}, dialog = {}, message = {}) {
    try {
        if (!config?.chooseActivity && _isHealerFeat(this) && this.actor
            && isFeatureActive("enableHealerFeat", "clientEnableHealerFeat")) {
            const activities = this.system.activities?.filter(a => a.canUse) ?? [];
            if (activities.length && activities.every(_isBattleMedic)) return _battleMedicDialog(this, activities);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Healer Feat: could not pick the Battle Medic activity`, err);
    }
    return wrapped(config, dialog, message);
}

/**
 * Warn when Battle Medic is used without a Healer's Kit.
 * @param {Activity} activity
 */
function _onPreUseActivity(activity, usageConfig) {
    if (usageConfig?.nd5tBattleMedic) return;
    if (!_isBattleMedic(activity) || !isFeatureActive("enableHealerFeat", "clientEnableHealerFeat")) return;
    if (_healersKit(activity.actor)) return;
    ui.notifications.warn(game.i18n.format("ND5T.HealerFeat.NoKit", { name: activity.actor?.name ?? "" }));
}

// ── Dialog ────────────────────────────────────────────────────────────

/**
 * Distance between two tokens on the viewed scene, edge to edge, the way creatures are measured (adjacent = one grid
 * unit, e.g. 5 feet).
 * @param {TokenDocument} a
 * @param {TokenDocument} b
 * @returns {number}  In the scene's grid units; 0 for the same token.
 */
function _tokenDistance(a, b) {
    if (a === b) return 0;
    const size = canvas.grid?.size || 100;
    const unit = canvas.scene?.grid?.distance || 5;
    const box = d => ({ x0: d.x, y0: d.y, x1: d.x + (d.width * size), y1: d.y + (d.height * size) });
    const p = box(a);
    const q = box(b);
    const dx = Math.max(0, q.x0 - p.x1, p.x0 - q.x1) / size;
    const dy = Math.max(0, q.y0 - p.y1, p.y0 - q.y1) / size;
    return (Math.ceil(Math.max(dx, dy) - 0.01) + 1) * unit;
}

/**
 * The creatures Battle Medic can tend to: player characters and player-owned NPCs.
 * @param {Actor5e} healer
 * @param {boolean} tokensOnly  Only tokens on the viewed scene (midi-qol needs a token to target).
 * @returns {{actor: Actor5e, token: TokenDocument|null, distance: number|null}[]}
 */
function _candidates(healer, tokensOnly) {
    const healerToken = healer.getActiveTokens(false, true)[0] ?? null;
    const owned = a => a?.hasPlayerOwner && ["character", "npc"].includes(a.type);
    const list = [];
    for (const token of canvas.scene?.tokens ?? []) {
        if (!owned(token.actor) || (token.hidden && !game.user.isGM)) continue;
        list.push({ actor: token.actor, token, distance: healerToken ? _tokenDistance(healerToken, token) : null });
    }
    if (!list.length && !tokensOnly) {
        for (const actor of game.actors) if (owned(actor)) list.push({ actor, token: null, distance: null });
    }
    return list.sort((a, b) => ((a.distance ?? Infinity) - (b.distance ?? Infinity)) || a.actor.name.localeCompare(b.actor.name));
}

/**
 * Battle Medic: pick the creature and its Hit Point Die, then heal.
 * @param {Item5e} feat
 * @param {Activity[]} activities  The feat's Battle Medic activities.
 * @returns {Promise<void>}
 */
async function _battleMedicDialog(feat, activities) {
    const healer = feat.actor;
    const midi = isMidiActive();
    const candidates = _candidates(healer, midi);
    if (!candidates.length) {
        ui.notifications.warn("ND5T.HealerFeat.Dialog.NoCreatures", { localize: true });
        return;
    }
    // Nobody to pick: the dialog would only offer disabled rows
    if (!candidates.some(c => _hitDieSizes(c.actor).length)) {
        ui.notifications.warn("ND5T.HealerFeat.Dialog.NoneWithHitDice", { localize: true });
        return;
    }
    const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
    const loc = (key, data) => esc(data ? game.i18n.format(key, data) : game.i18n.localize(key));
    const reach = canvas.scene?.grid?.distance || 5;
    const units = canvas.scene?.grid?.units ?? "";
    const targeted = new Set(Array.from(game.user.targets ?? []).map(t => t.document?.uuid ?? t.actor?.uuid));

    let checked = candidates.findIndex(c => _hitDieSizes(c.actor).length
        && targeted.has(c.token?.uuid ?? c.actor.uuid));
    if (checked < 0) checked = candidates.findIndex(c => _hitDieSizes(c.actor).length && (c.actor !== healer));
    if (checked < 0) checked = candidates.findIndex(c => _hitDieSizes(c.actor).length);

    const rows = candidates.map((c, i) => {
        const sizes = _hitDieSizes(c.actor);
        const hp = c.actor.system.attributes?.hp;
        const details = [];
        if (hp) details.push(loc("ND5T.HealerFeat.Dialog.HP", { value: hp.value, max: hp.effectiveMax ?? hp.max }));
        if (c.distance !== null) {
            const distance = `${c.distance} ${units}`.trim();
            details.push((c.distance > reach) ? loc("ND5T.HealerFeat.Dialog.OutOfReach", { distance }) : esc(distance));
        }
        const die = sizes.length
            ? `<select name="die-${i}">${sizes.map(s => `<option value="${s.faces}">${
                loc("ND5T.HealerFeat.Dialog.DieOption", { die: `d${s.faces}`, n: s.count })}</option>`).join("")}</select>`
            : `<span class="nd5t-battle-medic-none">${loc("ND5T.HealerFeat.Dialog.NoHitDice")}</span>`;
        const img = c.token?.texture?.src ?? c.actor.img;
        return `<label class="nd5t-battle-medic-row${sizes.length ? "" : " disabled"}">
            <input type="radio" name="target" value="${i}"${(i === checked) ? " checked" : ""}${sizes.length ? "" : " disabled"}>
            <img src="${esc(img)}" alt="">
            <span class="nd5t-battle-medic-name">${esc(c.token?.name ?? c.actor.name)}<small>${details.join(" · ")}</small></span>
            ${die}
        </label>`;
    }).join("");

    const kit = _healersKit(healer);
    const kitNote = kit
        ? `<p class="nd5t-battle-medic-kit">${loc("ND5T.HealerFeat.KitLeft", { uses: kit.system.uses.value })}</p>`
        : `<p class="nd5t-battle-medic-kit warning">${loc("ND5T.HealerFeat.NoKit", { name: healer.name })}</p>`;

    const choice = await foundry.applications.api.DialogV2.wait({
        window: { title: feat.name, icon: "fa-solid fa-kit-medical" },
        classes: ["nd5t-battle-medic-dialog"],
        position: { width: 440 },
        content: `${kitNote}<div class="nd5t-battle-medic-list">${rows}</div>`,
        buttons: [{
            action: "heal",
            label: "ND5T.HealerFeat.Dialog.Heal",
            icon: "fa-solid fa-kit-medical",
            default: true,
            callback: (event, button) => {
                const data = new foundry.applications.ux.FormDataExtended(button.form).object;
                const index = Number(data.target);
                if (!Number.isInteger(index) || !candidates[index]) return null;
                return { ...candidates[index], die: Number(data[`die-${index}`]) };
            }
        }, { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }],
        // Picking a die selects its creature
        render: (event, dialog) => {
            dialog.element.querySelectorAll(".nd5t-battle-medic-row select").forEach(select => {
                select.addEventListener("change", () => {
                    const radio = select.closest(".nd5t-battle-medic-row")?.querySelector('input[type="radio"]');
                    if (radio && !radio.disabled) radio.checked = true;
                });
            });
        },
        rejectClose: false
    });
    if (!choice?.actor || !choice.die) return;
    if ((choice.distance !== null) && (choice.distance > reach)) {
        ui.notifications.warn(game.i18n.format("ND5T.HealerFeat.Dialog.OutOfReachWarning", { name: choice.actor.name }));
    }
    await _healWithChoice(activities, choice);
}

/**
 * Use, roll and apply Battle Medic for the dialog's choice.
 * @param {Activity[]} activities
 * @param {{actor: Actor5e, token: TokenDocument|null, die: number}} choice
 */
async function _healWithChoice(activities, choice) {
    const activity = activities.find(a => _activityDie(a) === choice.die) ?? activities[0];
    _pending.set(activity.uuid, { target: choice.actor.uuid, die: choice.die, expires: Date.now() + 60000 });
    const targets = choice.token
        ? dnd5e.dataModels.chatMessage.fields.TargetsField.getDescriptors([choice.token])
        : [{ name: choice.actor.name, img: choice.actor.img, actor: choice.actor.uuid, ac: null }];

    // midi-qol runs its own workflow: target the creature and let its settings roll and apply
    if (isMidiActive()) {
        if (choice.token?.object) choice.token.object.setTarget(true, { releaseOthers: true });
        await activity.use({ nd5tBattleMedic: true }, { configure: false }, {});
        return;
    }

    // No subsequent actions: dnd5e's heal activity would roll the healing itself, with the roll dialog
    const results = await activity.use({ nd5tBattleMedic: true, subsequentActions: false }, { configure: false },
        { data: { system: { targets } } });
    // Refused (consumption failed, or another module stopped the use): nothing is rolled or spent
    if (!results) {
        _pending.delete(activity.uuid);
        return;
    }
    const usage = results.message;
    const rolls = await activity.rollDamage({}, { configure: false },
        { data: { system: { targets, ...(usage ? { origin: usage.id } : {}) } } });
    _pending.delete(activity.uuid);
    if (!rolls?.length) return;
    const card = Array.from(newestMessages(20)).find(m => m.isAuthor
        && (m.getFlag(MODULE_ID, FLAG)?.target === choice.actor.uuid) && !m.getFlag(MODULE_ID, FLAG)?.spent);
    if (!card) return;
    if (choice.actor.isOwner) {
        await _applyHealing(card);
        return;
    }
    emitToActiveGM({ action: APPLY_ACTION, userId: game.users.activeGM?.id, messageId: card.id },
        { notify: "ND5T.HealerFeat.NoGM" });
}

/**
 * Apply a Battle Medic roll card's healing to its creature, like dnd5e's damage tray does. The roll card is the origin,
 * so the application spends the Hit Point Die and the kit use (`dnd5e.applyDamage`).
 * @param {ChatMessage} card
 */
async function _applyHealing(card) {
    const state = card.getFlag(MODULE_ID, FLAG);
    const target = state ? fromUuidSync(state.target, { strict: false }) : null;
    if (!target || state.spent || _applying.has(card.id)) return;
    _applying.add(card.id);
    try {
        const rolls = card.rolls.filter(r => r instanceof CONFIG.Dice.DamageRoll);
        const damages = dnd5e.dice.aggregateDamageRolls(rolls, { respectProperties: true }).map(roll => ({
            properties: new Set(roll.options.properties ?? []),
            type: roll.options.type,
            value: Math.max(0, roll.total)
        }));
        if (damages.length) await target.applyDamage(damages, { isDelta: true, origin: card });
    } finally {
        _applying.delete(card.id);
    }
}

/**
 * Socket handler: the active GM applies a dialog Battle Medic roll for a player who doesn't own the creature.
 * @param {object} data
 * @param {string} senderId
 */
async function _onApplySocket(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM || !getSetting("enableHealerFeat")) return;
    const user = game.users.get(senderId);
    const card = game.messages.get(data.messageId);
    const state = card?.getFlag(MODULE_ID, FLAG);
    const healer = state?.healer ? fromUuidSync(state.healer, { strict: false }) : null;
    if (!user || !state || (card.author?.id !== senderId) || !healer?.testUserPermission(user, "OWNER")) return;
    await _applyHealing(card);
}

// ── Roll ──────────────────────────────────────────────────────────────

/**
 * Adjust Battle Medic and healing spell rolls.
 * @param {object} config   Roll process configuration (`subject` is the activity).
 * @param {object} dialog
 * @param {object} message  Roll message configuration.
 * @returns {boolean|void}  False stops the roll.
 */
function _onPreRollDamage(config, dialog, message) {
    const activity = config?.subject;
    if (!activity?.item || !isFeatureActive("enableHealerFeat", "clientEnableHealerFeat")) return;
    try {
        if (_isBattleMedic(activity)) return _prepareBattleMedic(activity, config, message);
        if ((activity.item.type === "spell") && getSetting("healerFeatHealingRerolls") && _healerFeat(activity.actor)) {
            _prepareHealingRerolls(activity, config);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Healer Feat: could not prepare the healing roll`, err);
    }
}

/**
 * Battle Medic: roll the target's Hit Point Die and remember what to spend.
 * @param {Activity} activity
 * @param {object} config
 * @param {object} message
 * @returns {boolean|void}
 */
function _prepareBattleMedic(activity, config, message) {
    const pending = _pending.get(activity.uuid);
    _pending.delete(activity.uuid);
    const chosen = (pending && (pending.expires > Date.now())) ? fromUuidSync(pending.target, { strict: false }) : null;
    const targets = chosen ? [chosen] : _targetActors(message);
    if (targets.length !== 1) {
        ui.notifications.warn("ND5T.HealerFeat.OneTarget", { localize: true });
        return;
    }
    const target = targets[0];
    // The dialog's die, else the activity's own die when the target has that size, else the largest
    const sizes = _hitDieSizes(target).map(s => s.faces);
    const faces = [chosen ? pending.die : null, _activityDie(activity)].find(f => f && sizes.includes(f)) ?? sizes[0];
    if (!faces) {
        ui.notifications.warn(game.i18n.format("ND5T.HealerFeat.NoHitDice", { name: target.name }));
        return false;
    }
    const roll = config.rolls?.[0];
    if (!roll?.parts?.length) return;
    roll.parts = roll.parts.map((part, i) => (i === 0) ? _setDie(String(part), faces) : part);

    message.data ??= {};
    foundry.utils.setProperty(message.data, `flags.${MODULE_ID}.${FLAG}`, {
        target: target.uuid,
        die: `d${faces}`,
        healer: activity.actor?.uuid ?? null,
        usage: message.data.system?.origin ?? null,
        spent: null
    });
    debug(`Healer Feat | Battle Medic on ${target.name} rolls a d${faces}`);
}

/**
 * Healing Rerolls: reroll 1s on the healing dice of a spell.
 * @param {Activity} activity
 * @param {object} config
 */
function _prepareHealingRerolls(activity, config) {
    for (const roll of config.rolls ?? []) {
        const types = roll.options?.types ?? [roll.options?.type];
        const isHealing = (roll.options?.type === "healing")
            || ((activity.type === "heal") && types.includes("healing") && (roll.options?.type !== "temphp"));
        if (!isHealing || !roll.parts?.length) continue;
        roll.parts = roll.parts.map(part => (typeof part === "string") ? _rerollOnes(part) : part);
    }
}

// ── Apply ─────────────────────────────────────────────────────────────

/**
 * The Battle Medic roll card behind a damage application.
 * @param {ChatMessage|null} origin  The roll card (dnd5e's damage tray) or the usage card (context menu, midi-qol).
 * @param {Actor5e} actor            The actor healed.
 * @returns {ChatMessage|null}
 */
function _rollCardFor(origin, actor) {
    if (!(origin instanceof ChatMessage)) return null;
    const matches = m => (m?.getFlag(MODULE_ID, FLAG)?.target === actor.uuid);
    if (matches(origin)) return origin;
    const rolls = origin.getAssociatedRolls?.("healing") ?? [];
    for (let i = rolls.length - 1; i >= 0; i--) if (matches(rolls[i])) return rolls[i];
    // The roll card follows its usage card closely: look through the newest messages only
    for (const m of newestMessages(MAX_SCAN)) {
        if ((m.getFlag(MODULE_ID, FLAG)?.usage === origin.id) && matches(m)) return m;
    }
    return null;
}

/**
 * Healing was applied: spend the Hit Point Die and the kit use of its Battle Medic roll.
 * @param {Actor5e} actor
 * @param {number} amount  Negative for healing.
 * @param {object} options
 */
function _onApplyDamage(actor, amount, options) {
    if (!(amount < 0) || !getSetting("enableHealerFeat")) return;
    const card = _rollCardFor(options?.origin ?? options?.originatingMessage, actor);
    const state = card?.getFlag(MODULE_ID, FLAG);
    if (!state || state.spent) return;
    const healer = state.healer ? fromUuidSync(state.healer, { strict: false }) : null;
    if (game.user.isGM || (actor.isOwner && card.isOwner && (!healer || healer.isOwner))) {
        _spend(card, game.user).catch(err => console.error(`${MODULE_ID} | Healer Feat: could not spend`, err));
        return;
    }
    emitToActiveGM({ action: SOCKET_ACTION, userId: game.users.activeGM?.id, messageId: card.id },
        { notify: "ND5T.HealerFeat.NoGM" });
}

/**
 * Spend one Hit Point Die of the target, preferring the rolled size.
 * @param {Actor5e} target
 * @param {string} die  E.g. "d10".
 * @returns {Promise<string|null>}  The die spent, or null when none was left.
 */
async function _spendHitDie(target, die) {
    const hd = target.system?.attributes?.hd;
    if (!hd) return null;
    if (target.system.isNPC) {
        if (!(Number(hd.value) > 0)) return null;
        await target.update({ "system.attributes.hd.spent": (Number(hd.spent) || 0) + 1 });
        return `d${hd.denomination}`;
    }
    const classes = Array.from(hd.classes ?? []).filter(c => c.system?.hd?.value > 0);
    const cls = classes.find(c => c.system.hd.denomination === die)
        ?? classes.sort((a, b) => Number(b.system.hd.denomination.slice(1)) - Number(a.system.hd.denomination.slice(1)))[0];
    if (!cls) return null;
    await cls.update({ "system.hd.spent": cls.system.hd.spent + 1 });
    return cls.system.hd.denomination;
}

/**
 * Spend one use of a Healer's Kit, destroying it when empty if it is set to.
 * @param {Item5e} kit
 * @returns {Promise<number>}  Uses left.
 */
async function _spendKitUse(kit) {
    const uses = kit.system.uses;
    const spent = (Number(uses.spent) || 0) + 1;
    const max = Number(uses.max) || 0;
    if ((spent >= max) && uses.autoDestroy) {
        const quantity = Number(kit.system.quantity) || 1;
        if (quantity > 1) await kit.update({ "system.quantity": quantity - 1, "system.uses.spent": 0 });
        else await kit.delete();
        return (quantity > 1) ? max : 0;
    }
    await kit.update({ "system.uses.spent": spent });
    return Math.max(0, max - spent);
}

/**
 * Spend the Hit Point Die and the kit use of a Battle Medic roll, once. Runs on a GM client.
 * @param {ChatMessage} card
 * @param {User} user  The user who applied the healing.
 * @returns {Promise<void>}
 */
async function _spend(card, user) {
    const state = card.getFlag(MODULE_ID, FLAG);
    if (!state || state.spent || _spending.has(card.id)) return;
    const target = fromUuidSync(state.target, { strict: false });
    if (!target || !(user.isGM || target.testUserPermission(user, "OWNER"))) return;
    _spending.add(card.id);
    try {
        const die = await _spendHitDie(target, state.die);
        const healer = state.healer ? fromUuidSync(state.healer, { strict: false }) : null;
        const kit = _healersKit(healer);
        const kitUses = kit ? await _spendKitUse(kit) : null;
        await card.setFlag(MODULE_ID, FLAG, { ...state, spent: { die, kitUses, kit: Boolean(kit) } });
        debug(`Healer Feat | Battle Medic spent ${die ?? "no"} Hit Point Die of ${target.name}, kit uses left: ${kitUses}`);
    } finally {
        _spending.delete(card.id);
    }
}

/**
 * Socket handler: the active GM spends for a player who applied the healing.
 * @param {object} data
 * @param {string} senderId
 */
async function _onSocketMessage(data, senderId) {
    if ((data?.userId !== game.user.id) || !game.user.isActiveGM || !getSetting("enableHealerFeat")) return;
    const user = game.users.get(senderId);
    const card = game.messages.get(data.messageId);
    if (user && card) await _spend(card, user);
}

// ── Card ──────────────────────────────────────────────────────────────

/**
 * Show on a Battle Medic roll card what applying it spends, or what it spent.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    const state = message.getFlag(MODULE_ID, FLAG);
    if (!state || !(html instanceof HTMLElement)) return;
    html.querySelector(".nd5t-battle-medic")?.remove();
    const target = fromUuidSync(state.target, { strict: false });
    const name = target?.name ?? "?";
    let text;
    if (!state.spent) text = game.i18n.format("ND5T.HealerFeat.WillSpend", { name, die: state.die });
    else {
        const parts = [state.spent.die
            ? game.i18n.format("ND5T.HealerFeat.SpentDie", { name, die: state.spent.die })
            : game.i18n.format("ND5T.HealerFeat.NoDieLeft", { name })];
        parts.push(state.spent.kit
            ? game.i18n.format("ND5T.HealerFeat.KitLeft", { uses: state.spent.kitUses })
            : game.i18n.localize("ND5T.HealerFeat.NoKitSpent"));
        text = parts.join(" ");
    }
    const note = document.createElement("div");
    note.className = "nd5t-battle-medic";
    note.innerHTML = `<i class="fa-solid fa-kit-medical" inert></i> ${foundry.utils.escapeHTML(text)}`;
    (html.querySelector(".message-content") ?? html).append(note);
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Register the wrapper and hooks. Called in "setup".
 */
export function initHealerFeat() {
    patchMethod("CONFIG.Item.documentClass.prototype.use", _wrapItemUse, "MIXED");
    Hooks.on("dnd5e.preUseActivity", _onPreUseActivity);
    Hooks.on("dnd5e.preRollDamageV2", _onPreRollDamage);
    Hooks.on("dnd5e.applyDamage", _onApplyDamage);
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
    // Fires after ChatMessage5e#_collapseTrays. The spent flag's write re-renders the card with its tray recorded as
    // open, so the recorded state isn't respected here.
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        if (message.getFlag(MODULE_ID, FLAG)?.spent) collapseTrayOnce(message, html, DAMAGE_TRAY, { respectRecorded: false });
    });
}

registerSocketHandlers("Healer Feat", [SOCKET_ACTION], _onSocketMessage);
registerSocketHandlers("Healer Feat Apply", [APPLY_ACTION], _onApplySocket);

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableHealerFeat", item => (((item instanceof Item) && _isHealerFeat(item))
    ? recognizeItem(item, { identifiers: ["healer"], names: /^healer$/i }) : null));
