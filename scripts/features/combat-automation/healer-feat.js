/**
 * Feature: Healer Feat Automation
 * Description: Battle Medic of the 2024 Healer feat uses the target's Hit Point Die and spends it, together with a
 * use of the Healer's Kit, when the healing is applied. Healing Rerolls also reroll 1s on healing spells.
 *
 * @introduced v14.137.0
 * @updated v14.147.0 (Chat scan capped at the last 100 messages)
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
 * - Single entry: `Item5e#use` is wrapped. When all usable activities of the feat are Battle Medic activities, the
 *   activity choice dialog is skipped and the one matching the target's largest available Hit Point Die is used, so
 *   the card names the right die. Without a single target, the first one.
 * - Use (`dnd5e.preUseActivity`): a warning when the healer has no Healer's Kit with uses left. Nothing is blocked.
 * - Roll (`dnd5e.preRollDamageV2`): with exactly one target (the roll card's targets), the formula's die becomes the
 *   target's largest available Hit Point Die (rerolling 1s), and the roll message remembers target, die and healer
 *   (flag `battleMedic`). A target without Hit Point Dice left stops the roll; zero or several targets only warn and
 *   roll the activity's own die without spending anything.
 * - Apply (`dnd5e.applyDamage`, healing to the flagged target): the roll card is found from `options.origin` (dnd5e's
 *   damage tray: the roll message; context menu and midi-qol: the usage card, whose newest flagged healing roll counts).
 *   The active GM spends one Hit Point Die of that size (any size left as a fallback; NPCs: their single pool) and one
 *   use of the healer's Healer's Kit (destroyed when empty and set to be), once per roll card, and records it on the
 *   card. Non-GM appliers ask through the socket router; the sender must own the target.
 * - Healing Rerolls for spells (sub-setting): healing rolls of spells cast by a creature with the feat get `r1` on every
 *   die without a reroll modifier. Temporary Hit Points aren't restored Hit Points and are left alone.
 */
import { MODULE_ID, debug, getSetting, isFeatureActive } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { registerSocketHandlers } from "../../utils/socket-router.js";

const FLAG = "battleMedic";
const SOCKET_ACTION = "battleMedicSpend";

/** A die term with its modifiers, not part of a longer word (`@scale.x.d6`). */
const DIE_PATTERN = /(?<![\w@.])(\d*)d(\d+)((?:[a-z]+[<>=]*\d*)*)/gi;

/** Roll messages whose spending is in progress on this (GM) client. */
const _spending = new Set();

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
    return actor?.items?.find(i => ((i.system?.identifier === "healers-kit")
        || /^healer['’]?s kit$/i.test(i.name?.trim() ?? ""))
        && (Number(i.system?.uses?.max) > 0) && (Number(i.system.uses.value) > 0)) ?? null;
}

/**
 * The largest Hit Point Die size an actor has left.
 * @param {Actor5e|null} actor
 * @returns {number|null}
 */
function _largestHitDie(actor) {
    const hd = actor?.system?.attributes?.hd;
    if (!hd) return null;
    if (actor.system.isNPC) return (Number(hd.value) > 0) ? (Number(hd.denomination) || null) : null;
    const sizes = Object.entries(hd.bySize ?? {}).filter(([, count]) => count > 0)
        .map(([die]) => Number(die.slice(1)));
    return sizes.length ? Math.max(...sizes) : null;
}

/**
 * The actors targeted for a roll: the roll card's targets, else the user's targets.
 * @param {object} [message]  Roll message configuration.
 * @returns {Actor5e[]}
 */
function _targetActors(message) {
    const descriptors = message?.data?.system?.targets;
    if (Array.isArray(descriptors) && descriptors.length) {
        return descriptors.map(t => fromUuidSync(t.uuid, { strict: false })).filter(Boolean);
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
        if (!config?.chooseActivity && _isHealerFeat(this)
            && isFeatureActive("enableHealerFeat", "clientEnableHealerFeat")) {
            const activities = this.system.activities?.filter(a => a.canUse) ?? [];
            if ((activities.length > 1) && activities.every(_isBattleMedic)) {
                const targets = Array.from(game.user.targets ?? []).map(t => t.actor).filter(Boolean);
                const faces = (targets.length === 1) ? _largestHitDie(targets[0]) : null;
                const activity = activities.find(a => _activityDie(a) === faces) ?? activities[0];
                const { chooseActivity, ...usageConfig } = config ?? {};
                return activity.use(usageConfig, dialog, message);
            }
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
function _onPreUseActivity(activity) {
    if (!_isBattleMedic(activity) || !isFeatureActive("enableHealerFeat", "clientEnableHealerFeat")) return;
    if (_healersKit(activity.actor)) return;
    ui.notifications.warn(game.i18n.format("ND5T.HealerFeat.NoKit", { name: activity.actor?.name ?? "" }));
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
    const targets = _targetActors(message);
    if (targets.length !== 1) {
        ui.notifications.warn("ND5T.HealerFeat.OneTarget", { localize: true });
        return;
    }
    const target = targets[0];
    const faces = _largestHitDie(target);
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
    const messages = game.messages.contents;
    for (let i = messages.length - 1, checked = 0; (i >= 0) && (checked < MAX_SCAN); i--, checked++) {
        const m = messages[i];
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
    if (game.user.isGM) {
        _spend(card, game.user).catch(err => console.error(`${MODULE_ID} | Healer Feat: could not spend`, err));
        return;
    }
    const gm = game.users.activeGM;
    if (!gm) {
        ui.notifications.warn("ND5T.HealerFeat.NoGM", { localize: true });
        return;
    }
    game.socket.emit(`module.${MODULE_ID}`, { action: SOCKET_ACTION, userId: gm.id, messageId: card.id });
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
}

registerSocketHandlers("Healer Feat", [SOCKET_ACTION], _onSocketMessage);
