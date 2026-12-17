/**
 * Feature: Auto-Collapse Damage Trays (GM & Players)
 * Description: Automatically collapses damage and healing application trays on chat cards when they are not actionable:
 * - For GMs: Collapses when a hostile NPC's roll, or any healing / temporary HP roll, targets only player characters
 *   whose players are connected (delegating application to the players). A usage card's effect tray collapses when every target belongs to a
 *   connected player and dnd5e's "Allow Players to Apply Effects" is on.
 * - For Players: Collapses when no targeted tokens are owned by the current player (such as damage rolls targeting NPCs).
 * - For Healing / Temp HP: Never collapsed for players when aimed at enemy NPCs (assumed combat mistargets); the tray
 *   switches to selected tokens instead.
 *
 * @introduced v14.31.0
 * @updated v14.46.4
 * @updated v14.147.0 (Dropped pre-6.0 message flag reads)
 * @updated v14.151.0 (GM: only when every target's player is connected; healing mistargets no longer reopen old
 *                     trays; one wrapper instead of three render paths; no cached decisions; shared tray helper;
 *                     GM effect trays collapse when the players apply the effects themselves)
 * @updated v14.154.0 (effect trays of Self Effect Application's self cards are left to that feature)
 * @updated v14.173.1 (GM: healing / temporary HP on connected players' characters collapses too, whoever rolled it)
 */
import { getSetting, debug } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { getConnectedPlayerOwners } from "../../utils/responsible-user.js";
import { DAMAGE_TRAY, EFFECT_TRAY, collapseTrayOnce, resetTrayCollapse, rootElement } from "../../utils/tray-state.js";
import { isSelfEffectCard } from "../combat-automation/self-effect-application.js";

/**
 * Auto-Collapse Damage Trays (GM & Players)
 *
 * In DnD5e v6, damage and healing chat cards feature a `<damage-application>` tray allowing users to apply damage,
 * healing, or temporary HP directly to targeted tokens. When DnD5e's setting "Allow Players to Apply Damage"
 * (`dnd5e.allowPlayerDamageTray`) is enabled, players apply damage and healing to their own tokens themselves.
 *
 * - GM: a hostile monster's damage tray is clutter when every creature it hit belongs to a connected player who
 *   applies it. With an ally NPC among the targets, or a player offline, the GM still needs the tray. The same goes
 *   for healing and temporary HP, whoever rolled it (a cleric's Mass Cure Wounds on the party).
 * - GM, effect trays: with dnd5e's "Allow Players to Apply Effects" on, each player sees a usage card's effect tray
 *   when they own one of its targets and applies its effects to their own tokens (dnd5e skips unowned targets). When
 *   every target belongs to a connected player, whoever cast it, the players apply them and the GM's tray collapses.
 *   Players need no rule: dnd5e doesn't render the effects for a player who owns none of the targets
 *   (`UsageMessageData`, `allowPlayerApplication`).
 * - Players: a tray whose targets they don't own does nothing for them (dnd5e only applies to owned tokens).
 * - Healing / Temp HP from a player aimed only at enemies (the target left over from an attack): the tray is left as
 *   dnd5e opened it, and its target list starts on "Selected" tokens.
 *
 * The decision runs in a wrapper around `ChatMessage5e#_collapseTrays`, which every render of a card calls (chat log,
 * popout, notification) right after dnd5e set the trays' open state. A tray is collapsed once per client
 * (utils/tray-state.js); after that dnd5e's tray state tracking keeps what the user chooses.
 */

/**
 * Check whether a message represents a damage, healing, or temporary HP roll with a `<damage-application>` tray.
 *
 * @param {ChatMessage5e} message
 * @param {HTMLElement} [el]
 * @returns {boolean}
 */
function hasDamageApplicationTray(message, el) {
    if (!message) return false;
    if (message.type === "damage" || message.type === "healing") return true;
    if (message.system?.canApplyDamage === true || message.system?.isHealing === true) return true;
    const DamageRoll = CONFIG.Dice?.DamageRoll;
    if (DamageRoll && message.rolls?.some(r => r instanceof DamageRoll)) return true;
    return Boolean(el?.querySelector?.("damage-application") || el?.matches?.("damage-application"));
}

/**
 * Check whether a message represents a healing or temporary HP roll.
 *
 * @param {ChatMessage5e} message
 * @returns {boolean}
 */
function isHealingOrTempHpRoll(message) {
    if (!message) return false;
    if (message.type === "healing" || message.system?.isHealing === true) return true;
    if (message.getAssociatedActivity?.()?.type === "heal") return true;

    const healingTypes = new Set(["healing", "temphp", "temp", "maximum", ...Object.keys(CONFIG.DND5E?.healingTypes ?? {})]);
    return (message.rolls ?? []).some(r => {
        const t = r.options?.type;
        if (t && healingTypes.has(t)) return true;
        return Array.isArray(r.options?.types) && r.options.types.some(type => healingTypes.has(type));
    });
}

/**
 * Determine whether an actor is an NPC or hostile/enemy target.
 * Owned tokens (even if NPC-type summons or pets) are never considered enemy mistargets.
 *
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function isNpcOrEnemy(actor) {
    if (!actor) return false;
    if (actor.isOwner) return false;
    if (actor.type === "character" || actor.hasPlayerOwner) return false;
    return true;
}

/**
 * The actor a message was rolled by.
 * @param {ChatMessage5e} message
 * @returns {Actor5e|null}
 */
function _sourceActor(message) {
    try {
        return message.getAssociatedActor?.() ?? (message.speaker?.actor ? game.actors.get(message.speaker.actor) : null);
    } catch {
        return message.speaker?.actor ? game.actors.get(message.speaker.actor) : null;
    }
}

/**
 * Whether a player's healing / temporary HP roll is aimed only at NPCs or enemies (a target left over from combat).
 *
 * @param {ChatMessage5e} message
 * @param {Actor5e[]} targets
 * @returns {boolean}
 */
function isPlayerHealingAimedAtNpc(message, targets) {
    if (!targets.length || !isHealingOrTempHpRoll(message)) return false;
    const source = _sourceActor(message);
    const isPlayerCaster = Boolean(source?.type === "character" || source?.hasPlayerOwner || source?.isOwner
        || (message.author && !message.author.isGM));
    if (!isPlayerCaster) return false;
    return targets.every(actor => isNpcOrEnemy(actor));
}

/**
 * Whether the GM's tray should collapse: a hostile NPC's roll, or a healing / temporary HP roll from anyone, whose
 * targets all belong to connected players.
 * @param {ChatMessage5e} message
 * @param {Actor5e[]} targets
 * @returns {boolean}
 */
function _gmShouldCollapse(message, targets) {
    if (!getSetting("enableAutoCollapseHostileDamageTrays") || !targets.length) return false;
    // The players heal their own characters, whoever cast it
    if (isHealingOrTempHpRoll(message)) return _allPlayersConnected(targets);
    const source = _sourceActor(message);
    if (!source || source.hasPlayerOwner) return false;
    let token = null;
    try {
        token = message.getAssociatedToken?.() ?? null;
    } catch {
        token = null;
    }
    const disposition = token?.document?.disposition ?? token?.disposition ?? source.prototypeToken?.disposition;
    if (disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY) return false;
    return _allPlayersConnected(targets);
}

/**
 * Whether every target belongs to a player who is connected.
 * @param {Actor5e[]} targets
 * @returns {boolean}
 */
function _allPlayersConnected(targets) {
    return (targets.length > 0) && targets.every(actor => getConnectedPlayerOwners(actor).length > 0);
}

/**
 * Whether the GM's effect tray should collapse: the players may apply effects, and every target is theirs.
 * @param {HTMLElement} el
 * @param {Actor5e[]} targets
 * @returns {boolean}
 */
function _gmShouldCollapseEffects(el, targets) {
    if (!getSetting("enableAutoCollapseHostileDamageTrays") || !getSetting("allowPlayerEffectsTray", "dnd5e")) return false;
    return Boolean(el.querySelector(EFFECT_TRAY)) && _allPlayersConnected(targets);
}

/**
 * Collapse or adjust the damage tray of a rendered message for this client.
 * @param {ChatMessage5e} message
 * @param {HTMLElement} el
 */
function _applyTrayRules(message, el) {
    // Self Effect Application decides about the effect trays of its self cards
    if (game.user?.isGM && el.querySelector(EFFECT_TRAY) && !isSelfEffectCard(message)) {
        const targets = _resolveDamageTargets(message, el);
        if (_gmShouldCollapseEffects(el, targets)) collapseTrayOnce(message, el, EFFECT_TRAY);
    }
    if (!getSetting("allowPlayerDamageTray", "dnd5e")) return;
    if (!hasDamageApplicationTray(message, el)) return;
    const targets = _resolveDamageTargets(message, el);

    if (game.user?.isGM) {
        if (_gmShouldCollapse(message, targets)) collapseTrayOnce(message, el, DAMAGE_TRAY);
        return;
    }
    if (!getSetting("enableAutoCollapsePlayerDamageTrays")) return;
    if (isPlayerHealingAimedAtNpc(message, targets)) {
        // Start the target list on selected tokens, once: later renders keep the mode the user picks. The tray's
        // <recorded-targets> reads it when it connects. The marker also tells Template Targeting, whose
        // dnd5e.renderChatMessage handler runs after this wrapper, not to switch the card to "targeted".
        if (!message._nd5tPreferSelected) {
            message._nd5tPreferSelected = true;
            message._targetState ??= { checked: new Map(), mode: "" };
            message._targetState.mode = "selected";
        }
        return;
    }
    if (targets.length && !targets.some(actor => actor?.isOwner)) collapseTrayOnce(message, el, DAMAGE_TRAY);
}

/**
 * Resolve target actors associated with a damage message or its rendered markup.
 *
 * @param {ChatMessage5e} message
 * @param {HTMLElement} [el]
 * @returns {Actor5e[]}
 */
function _resolveDamageTargets(message, el) {
    const fromDescriptors = list => (Array.isArray(list) ? list : []).map(_resolveTargetDescriptor).filter(Boolean);

    // 1. Direct message targets in system.targets
    let actors = fromDescriptors(message.system?.targets);

    // 2. Associated attack roll targets
    if (!actors.length) {
        try {
            actors = fromDescriptors(message.getAssociatedRolls?.("attack")?.pop?.()?.system?.targets);
        } catch {
            // Defensive: ignore failures in associated rolls
        }
    }

    // 3. Targets from originating message (e.g. usage card that triggered the damage/heal roll)
    if (!actors.length) {
        try {
            const origin = message.getOriginatingMessage?.();
            if (origin && (origin !== message)) actors = fromDescriptors(origin.system?.targets);
        } catch {
            // Defensive: ignore failures in originating message lookup
        }
    }

    // 4. Targets recorded in the DOM (<recorded-targets> pills/options)
    if (!actors.length && el) {
        const items = el.querySelectorAll("recorded-targets option, recorded-targets target-pill, damage-application [data-uuid]");
        for (const item of items) {
            const raw = item.value ?? item.dataset?.uuid ?? item.getAttribute("value");
            for (const val of (Array.isArray(raw) ? raw : [raw])) {
                if (typeof val !== "string" || !val) continue;
                const actor = _resolveTargetDescriptor(val);
                if (actor) actors.push(actor);
            }
        }
    }

    return [...new Set(actors)];
}

/**
 * Resolve an actor from a target descriptor (`{actor, token}` uuids, as dnd5e's TargetsField stores them) or a uuid.
 *
 * @param {object|string} descriptor
 * @returns {Actor5e|null}
 */
function _resolveTargetDescriptor(descriptor) {
    if (!descriptor) return null;
    const fromUuid = uuid => {
        if (typeof uuid !== "string") return null;
        try {
            const doc = fromUuidSync(uuid, { strict: false });
            return (doc instanceof Actor) ? doc : (doc?.actor ?? null);
        } catch {
            return null;
        }
    };
    if (typeof descriptor === "string") return fromUuid(descriptor);
    if (descriptor instanceof Actor) return descriptor;
    return fromUuid(descriptor.token) ?? fromUuid(descriptor.actor);
}

/**
 * Forget the collapses on every message and re-render the chat log, so a changed setting applies to existing cards.
 */
export function resetDamageTrayCollapse() {
    game.messages?.forEach(m => {
        resetTrayCollapse(m, DAMAGE_TRAY);
        resetTrayCollapse(m, EFFECT_TRAY);
        delete m._nd5tPreferSelected;
    });
    ui.chat?.render(true);
    if (ui.chat?.popout?.rendered) ui.chat.popout.render(true);
}

/**
 * Initialize the Auto-Collapse Damage Trays feature.
 */
export function initAutoCollapseDamageTrays() {
    patchMethod(
        "CONFIG.ChatMessage.documentClass.prototype._collapseTrays",
        function(wrapped, html) {
            const result = wrapped(html);
            const el = rootElement(html);
            if (el) {
                try {
                    _applyTrayRules(this, el);
                } catch (err) {
                    console.error("Nik's DnD5e Tweaks | Auto-Collapse Damage Trays:", err);
                }
            }
            return result;
        },
        "WRAPPER"
    );

    // dnd5e's "Allow Players to Apply Damage / Effects" decide whether this feature acts at all
    Hooks.on("updateSetting", setting => {
        if (["dnd5e.allowPlayerDamageTray", "dnd5e.allowPlayerEffectsTray"].includes(setting.key)) resetDamageTrayCollapse();
    });

    debug("Auto-Collapse Damage Trays | Initialized");
}
