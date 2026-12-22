/**
 * Feature: Player Damage Prompt
 * Description: Whispers an interactive chat card with a damage breakdown table (resistances, immunities) and an Apply Damage button when attack or save damage is rolled.
 *
 * @introduced v14.10.0
 * @updated v14.56.4 (Attack damage prompt no longer skipped when the damage roll isn't linked to the usage message)
 * @updated v14.57.0 (Canvas target fallback only uses the GM's targets for the GM's own rolls)
 * @updated v14.59.0 (Applies and previews the damage card's "ignore resistance" options from D&D 5e 6.1; preview uses dnd5e's own calculation)
 * @updated v14.108.0 (Evasion: offers Half / None for creatures with the feature)
 * @updated v14.71.1 (Visibility wrapper always chains, fixing the libWrapper conflict warning with Nik's Foundry Tweaks)
 * @updated v14.118.1 (socket requests are checked against the sender)
 * @updated v14.120.0 (socket messages registered with the socket router)
 * @updated v14.120.2 (attack lookup through the shared attack-lookup helper; no guessing an attack for unlinked damage)
 * @updated v14.121.1 (Apply and Undo work only once per click; half damage rounded like dnd5e; flag sync reads V14 deletions; notices localized)
 * @updated v14.147.0 (No longer writes or reads dnd5e message flags; dropped 6.0 fallbacks)
 * @updated v14.155.1 (socket requests sent only to the active GM; a notice when no GM is connected)
 * @updated v14.157.0 (Projectile Targeting: a ray's or dart's damage card uses its own target and the attack it belongs to)
 * @updated v14.167.0 (open prompts follow a changed damage roll, such as a reroll)
 * @updated v14.169.0 (shows a critical hit changed with Retroactive Critical Hit)
 * @updated v14.176.2 (open prompts follow a changed attack roll: a note when it now misses; Graze prompts come and go)
 */
import { MODULE_ID, getSetting, debug } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { midiAutoAppliesDamage, isMidiMessage, isWm5eActive } from "../../utils/module-compat.js";
import { evasionAppliesToActivity } from "./evasion.js";
import { registerSocketHandlers, emitSocket, emitToActiveGM } from "../../utils/socket-router.js";
import { getAttackForMessage, getUsageCard } from "../../utils/attack-lookup.js";
import { projectileFlag } from "./projectile-targeting/index.js";

/**
 * Player Damage Prompt
 *
 * When the GM rolls damage from an attack activity that hit a player-owned
 * token, whispers a chat message to the owning player showing a damage
 * breakdown (with resistance/vulnerability/immunity adjustments) and a
 * one-click "Apply Damage" button.
 *
 * The feature uses two `createChatMessage` hooks:
 * 1. Damage roll handler — detects damage rolls from attack activities,
 *    traces back to the originating usage message for target data, and
 *    finds the matching attack roll to determine hit/crit status.
 * 2. Attack roll handler — detects attack rolls that missed their target
 *    and checks for Graze weapon mastery.  This is necessary because on
 *    a miss the player won't roll damage, so the damage handler never
 *    fires.
 */

// ── Initialisation ───────────────────────────────────────────────────

/**
 * Register hooks for the Player Damage Prompt feature.
 * Called once during the "setup" phase from main.js.
 */
export function initPlayerDamagePrompt() {
    _patchChatMessageVisibility();

    Hooks.on("createChatMessage", _onCreateChatMessage);
    Hooks.on("createChatMessage", _onCreateChatMessage_Attack);

    Hooks.on("renderChatMessageHTML", (message, html) => {
        _bindApplyDamageButton(message, html);
    });

    // Keep the rendered buttons in step when damageApplied is set or removed (e.g. by the GM after a player
    // clicks Apply), until Foundry's queued re-render of the message replaces them.
    Hooks.on("updateChatMessage", _onUpdateDamageApplied);
    Hooks.on("updateChatMessage", _onUpdateDamageRolls);
    Hooks.on("updateChatMessage", _onUpdateAttackRolls);

    debug("Player Damage Prompt | Initialized hooks");
}

/**
 * Patch ChatMessage.prototype.visible so that:
 * 1. Damage prompts strictly respect their whisper list (preventing the Primary GM author
 *    from receiving whispers when damagePromptVisibility is set to "playerOnly").
 * 2. Players who have enabled `suppressDamagePrompt` don't see damage prompts at all.
 */
function _patchChatMessageVisibility() {
    patchMethod(
        "CONFIG.ChatMessage.documentClass.prototype.visible#get",
        function(wrapped) {
            // Always chain first: Nik's Foundry Tweaks wraps the same getter (Hide Private GM Rolls), and
            // returning without calling `wrapped` made libWrapper report a conflict between the two modules.
            // This wrapper only ever hides messages, so the result is the same.
            const visible = wrapped();
            if (!visible || !this.flags?.[MODULE_ID]?.damagePrompt) return visible;

            // If a non-GM player has suppressed damage prompts, hide completely
            if (!game.user?.isGM && Boolean(getSetting("suppressDamagePrompt"))) {
                return false;
            }

            // If whisper recipients are defined, enforce that the user must be in the whisper list.
            // This prevents the author GM from seeing "Player Only" prompts via Foundry's `this.isAuthor` fallback.
            const whisperRecipients = Array.isArray(this.whisper) ? this.whisper : (this.whisper ? Array.from(this.whisper) : []);
            if (whisperRecipients.length > 0 && !whisperRecipients.includes(game.user?.id)) {
                return false;
            }

            return visible;
        },
        "WRAPPER"
    );
}

// ── Dice So Nice integration ─────────────────────────────────────────

/**
 * If the "Wait for Dice So Nice" setting is enabled and the Dice So Nice
 * module is active, return a Promise that resolves when the dice
 * animation for the given message has finished.  Otherwise resolves
 * immediately.
 *
 * Uses the `diceSoNiceRollComplete` hook fired by DSN after each roll
 * animation completes.  Includes a safety timeout to avoid hanging
 * indefinitely if the hook never fires (e.g. DSN disabled for a
 * particular roll, or the message has no 3D dice).
 *
 * @param {string} messageId  The chat message ID to wait for.
 * @returns {Promise<void>}
 */
function _waitForDiceSoNice(messageId) {
    // Check if the setting is enabled
    if (!getSetting("waitForDiceSoNice")) return Promise.resolve();

    // Check if Dice So Nice is active
    if (!game.modules.get("dice-so-nice")?.active) return Promise.resolve();

    // Check if the message is actually animating 3D dice
    const msg = game.messages.get(messageId);
    if (!msg?._dice3danimating) {
        debug("Player Damage Prompt | DSN: message", messageId, "is not animating, skipping wait");
        return Promise.resolve();
    }

    debug("Player Damage Prompt | DSN: waiting for dice animation to complete for message", messageId);

    return new Promise(resolve => {
        const TIMEOUT_MS = 15000; // Safety timeout: 15 seconds max
        let resolved = false;

        const hookId = Hooks.on("diceSoNiceRollComplete", (completedId) => {
            if (completedId !== messageId) return;
            if (resolved) return;
            resolved = true;
            Hooks.off("diceSoNiceRollComplete", hookId);
            clearTimeout(timer);
            debug("Player Damage Prompt | DSN: dice animation completed for message", messageId);
            resolve();
        });

        const timer = setTimeout(() => {
            if (resolved) return;
            resolved = true;
            Hooks.off("diceSoNiceRollComplete", hookId);
            debug("Player Damage Prompt | DSN: timeout waiting for dice animation on message", messageId, "- proceeding anyway");
            resolve();
        }, TIMEOUT_MS);
    });
}

// ── Core handler ─────────────────────────────────────────────────────

/**
 * The attack behind a damage card.
 * @param {ChatMessage} message   The damage roll message.
 * @param {string} [activityType]
 * @returns {{projectile: object|null, attackMessage: ChatMessage|null, attackRoll: Roll|null}}
 */
function _findAttack(message, activityType) {
    // Projectile Targeting: each ray's damage belongs to the attack named in its flag, darts to no attack
    const projectile = projectileFlag(message) ?? null;
    let attackMessage = null;
    if (projectile) attackMessage = projectile.attack ? (game.messages.get(projectile.attack) ?? null) : null;
    else if ((activityType === "attack") || !activityType) attackMessage = getAttackForMessage(message);
    const attackRoll = attackMessage ? _getAttackD20Roll(attackMessage) : null;
    if (attackMessage) {
        debug("Player Damage Prompt | Found attack roll message:", attackMessage.id,
            "| Rolls count:", attackMessage.rolls?.length);
    }
    return { projectile, attackMessage, attackRoll };
}

/**
 * A damage card's rolls changed (a reroll): rebuild its open prompts. Prompts whose damage was applied stay as they
 * are until that is undone.
 * @param {ChatMessage} message  The damage roll message.
 * @param {object} changed
 */
async function _onUpdateDamageRolls(message, changed) {
    if (!("rolls" in changed) || !["damage", "healing"].includes(message.type)) return;
    if (!game.users.activeGM?.isSelf) return;
    await _rebuildPrompts(message, game.messages.filter(m => {
        const flags = m.flags?.[MODULE_ID];
        return flags?.damagePrompt && (flags.damageMessageId === message.id) && !flags.damageApplied;
    }));
}

/**
 * An attack card's rolls changed (a reroll, Retroactive Advantage): rebuild the open prompts of its damage, which say
 * when it now misses. On a hit, an open Graze prompt goes; on a miss, Graze is offered.
 * @param {ChatMessage} message  The attack roll message.
 * @param {object} changed
 */
async function _onUpdateAttackRolls(message, changed) {
    if (!("rolls" in changed) || (message.type !== "attack")) return;
    if (!game.users.activeGM?.isSelf) return;
    try {
        const open = game.messages.filter(m => {
            const flags = m.flags?.[MODULE_ID];
            return flags?.damagePrompt && !flags.damageApplied;
        });
        const byDamage = Map.groupBy(open.filter(m => m.flags[MODULE_ID].damageMessageId), m => m.flags[MODULE_ID].damageMessageId);
        for (const [id, prompts] of byDamage) {
            const damage = game.messages.get(id);
            if (!damage) continue;
            const activityType = damage.system?.activity?.type ?? damage.getAssociatedActivity?.()?.type;
            if (_findAttack(damage, activityType).attackMessage === message) await _rebuildPrompts(damage, prompts);
        }

        const roll = _getAttackD20Roll(message);
        const hits = open.filter(m => {
            const { grazeAttackId, target } = m.flags[MODULE_ID];
            return (grazeAttackId === message.id) && !_isMiss(roll, target);
        });
        if (hits.length) await ChatMessage.implementation.deleteDocuments(hits.map(m => m.id));
        await _onCreateChatMessage_Attack(message);
    } catch (err) {
        console.error(`${MODULE_ID} | Player Damage Prompt: could not update the prompts of a changed attack roll`, err);
    }
}

/**
 * Whether an attack roll misses a target, as recorded with the roll. Without a recorded AC it never counts as a miss.
 * @param {Roll|null} roll
 * @param {{ac: number|null}} target
 * @returns {boolean}
 */
function _isMiss(roll, target) {
    if (!roll || roll.isCritical || !Number.isFinite(target?.ac)) return false;
    return Boolean(roll.isFumble) || (roll.total < target.ac);
}

/**
 * Rebuild prompts from the damage card's current rolls: their Apply buttons contain the damage.
 * @param {ChatMessage|null} message  The damage roll message.
 * @param {ChatMessage[]} prompts
 */
async function _rebuildPrompts(message, prompts) {
    prompts = prompts.filter(p => p.flags?.[MODULE_ID]?.target);
    if (!message || !prompts.length) return;
    try {
        const activityType = message.system?.activity?.type ?? message.getAssociatedActivity?.()?.type;
        const { attackMessage, attackRoll } = _findAttack(message, activityType);
        const originatingMessage = getUsageCard(message) ?? message;
        const damageByType = _aggregateDamage(message.rolls);
        const rawDamages = _buildDamageDescriptions(message.rolls);
        const isPlayerAttack = Boolean(message.author && !message.author.isGM);
        for (const prompt of prompts) {
            debug("Player Damage Prompt | Damage roll changed, rebuilding prompt", prompt.id);
            await _processTarget(prompt.flags[MODULE_ID].target, attackRoll, attackMessage, message, originatingMessage,
                damageByType, rawDamages, isPlayerAttack, true, true, activityType || "attack", prompt);
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Player Damage Prompt: could not update the prompts of a changed damage roll`, err);
    }
}

/**
 * Handle a newly created chat message to see if it is a damage roll from
 * an attack activity that hit a targeted token.
 * @param {ChatMessage} message  The message that was just created.
 */
async function _onCreateChatMessage(message) {
    try {
        const activeGM = game.users.activeGM;
        if (activeGM) {
            if (!activeGM.isSelf) return;
        } else {
            const authorId = message.author?.id ?? message.user?.id;
            if (game.user.id !== authorId) return;
        }

        // Check if at least one damage prompt mode is enabled
        const playerPromptEnabled = getSetting("enablePlayerDamagePrompt");
        const gmPromptEnabled = playerPromptEnabled && getSetting("enableGmDamagePrompt");
        if (!playerPromptEnabled && !gmPromptEnabled) return;

        // Skip if midi-qol auto-applies damage, or the roll belongs to a midi-qol workflow
        // (midi's own damage card handles application for those).
        if (midiAutoAppliesDamage() || isMidiMessage(message)) {
            debug("Player Damage Prompt | midi-qol handles damage application for this roll — feature bypassed.");
            return;
        }

        // Only process damage rolls from attack activities by default,
        // unless non-attack damage prompts are enabled.
        const rollType = message.type;
        const activity = message.getAssociatedActivity?.() ?? null;
        const activityType = message.system?.activity?.type ?? activity?.type;
        if (rollType !== "damage" && rollType !== "healing") return;

        const nonAttackPromptEnabled = getSetting("enableNonAttackDamagePrompt");
        if (activityType && activityType !== "attack" && !nonAttackPromptEnabled) return;

        // Only trigger on public rolls — skip private (GM), blind, and self rolls
        const isPublic = (!message.whisper?.length) && !message.blind;
        if (!isPublic) {
            debug("Player Damage Prompt | Non-public roll detected (whisper/blind), skipping");
            return;
        }

        // Determine if this damage was rolled by a player (non-GM author)
        const messageAuthor = message.author ?? message.user;
        const isPlayerAttack = messageAuthor && !messageAuthor.isGM;

        debug("Player Damage Prompt | Attack damage roll detected",
            "| Message ID:", message.id,
            "| Author:", messageAuthor?.name, `(${isPlayerAttack ? "player" : "GM"})`,
            "| Roll type:", rollType,
            "| Activity type:", activityType,
            "| Activity ID:", message.system?.activity?.id,
            "| Settings: playerPrompt=", playerPromptEnabled, "gmPrompt=", gmPromptEnabled);

        // The usage card the damage was rolled from (like dnd5e's getOriginatingMessage: the message itself if none)
        const originatingMessage = getUsageCard(message) ?? message;
        debug("Player Damage Prompt | Originating message:",
            (originatingMessage !== message) ? `ID ${originatingMessage.id}` : "(none)");

        const { projectile, attackMessage } = _findAttack(message, activityType);
        let attackRoll;

        // Prefer targets from originating message, attack message, or damage message
        const originTargets = originatingMessage?.system?.targets;
        const attackTargets = attackMessage?.system?.targets;
        const damageTargets = message.system?.targets;
        // A projectile's damage card names its one target; the usage card lists none or all of them
        let targets = (projectile && damageTargets?.length) ? damageTargets
            : ((originTargets?.length ? originTargets : null)
            || (attackTargets?.length ? attackTargets : null)
            || (damageTargets?.length ? damageTargets : null)
            || []);

        // Fallback to canvas targets if message has no targets. This runs on the active GM's client,
        // so its targets only belong to the roll when the GM rolled it.
        if (!targets.length && messageAuthor?.isSelf && game.user.targets?.size > 0) {
            targets = Array.from(game.user.targets).map(t => ({
                token: t.document?.uuid,
                actor: t.actor?.uuid,
                uuid: t.document?.uuid,
                name: t.name,
                ac: t.actor?.system?.attributes?.ac?.value
            }));
            debug("Player Damage Prompt | Fallback to canvas targets:", targets.length);
        }

        debug("Player Damage Prompt | Targets from originating message:", originTargets?.length ?? 0,
            "| Targets from attack message:", attackTargets?.length ?? 0,
            "| Targets from damage message:", damageTargets?.length ?? 0,
            "| Using:", targets.length, "targets",
            targets.length ? targets.map(t => `${t.name || t.token || t.actor || t.uuid} (AC ${t.ac})`) : []);

        if (!targets.length) {
            debug("Player Damage Prompt | No targets found, skipping");
            return;
        }

        // Wait for Dice So Nice animation to finish (if enabled), before the damage is read: it may be rerolled meanwhile
        await _waitForDiceSoNice(message.id);
        ({ attackRoll } = _findAttack(message, activityType));

        // Aggregate damage by type from the damage rolls
        const damageByType = _aggregateDamage(message.rolls);
        if (Object.keys(damageByType).length === 0) {
            debug("Player Damage Prompt | No damage entries found in", message.rolls.length, "rolls, skipping");
            return;
        }
        debug("Player Damage Prompt | Aggregated damage by type:",
            Object.entries(damageByType).map(([t, v]) => `${v} ${t}`).join(", "),
            "| Raw rolls:", message.rolls.length);

        // Build a per-roll DamageDescription array (preserving properties for applyDamage)
        const rawDamages = _buildDamageDescriptions(message.rolls);
        debug("Player Damage Prompt | Built", rawDamages.length, "DamageDescriptions:",
            rawDamages.map(d => `${d.value} ${d.type} [${d.properties.join(",") || "no props"}]`));

        // Process each target
        debug("Player Damage Prompt | Processing", targets.length, "target(s)...");
        for (const target of targets) {
            await _processTarget(target, attackRoll, attackMessage, message, originatingMessage, damageByType, rawDamages, isPlayerAttack, playerPromptEnabled, gmPromptEnabled, activityType || "attack");
        }
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Error in _onCreateChatMessage for Player Damage Prompt:`, err);
    }
}

/**
 * Handle a newly created chat message to see if it is an attack roll
 * that missed its target.  On a miss, checks for Graze weapon mastery
 * and sends a graze damage prompt if applicable.
 *
 * This is separated from the damage roll handler because on a miss the
 * player won't roll damage — so the damage handler never fires.
 * @param {ChatMessage} message  The message that was just created.
 */
async function _onCreateChatMessage_Attack(message) {
    try {
        const activeGM = game.users.activeGM;
        if (activeGM) {
            if (!activeGM.isSelf) return;
        } else {
            const authorId = message.author?.id ?? message.user?.id;
            if (game.user.id !== authorId) return;
        }

        // Check if at least one damage prompt mode is enabled
        const playerPromptEnabled = getSetting("enablePlayerDamagePrompt");
        const gmPromptEnabled = playerPromptEnabled && getSetting("enableGmDamagePrompt");
        const grazePromptEnabled = getSetting("enableGrazeDamagePrompt");
        if (!playerPromptEnabled && !gmPromptEnabled && !grazePromptEnabled) return;

        // Only process attack rolls from attack activities
        const rollType = message.type;
        const activity = message.getAssociatedActivity?.() ?? null;
        const activityType = message.system?.activity?.type ?? activity?.type;
        if (rollType !== "attack") return;
        if (activityType !== "attack") return;

        // Only trigger on public rolls — skip private (GM), blind, and self rolls
        const isPublic = (!message.whisper?.length) && !message.blind;
        if (!isPublic) {
            debug("Player Damage Prompt | Graze: Non-public attack roll detected (whisper/blind), skipping");
            return;
        }

        // The DnD5e system stores the chosen mastery in system.mastery.
        // Only proceed if this attack used the Graze mastery.
        const rollMastery = message.system?.mastery;
        if (rollMastery !== "graze") return;

        // Automated Masteries 5e rolls Graze damage itself; that roll gets the regular damage prompt.
        if (isWm5eActive()) {
            debug("Player Damage Prompt | Graze: Automated Masteries 5e handles Graze — skipping graze prompt");
            return;
        }

        debug("Player Damage Prompt | Graze: Attack roll with Graze mastery detected",
            "| Message ID:", message.id,
            "| Roll type:", rollType,
            "| Activity type:", activityType,
            "| Mastery:", rollMastery);

        // Find the originating (usage) message to get original targets
        const originatingMessage = getUsageCard(message) ?? message;

        // Prefer targets from the originating (usage) message, fall back to the attack message
        const originTargets = originatingMessage?.system?.targets;
        const attackTargets = message.system?.targets;
        let targets = (projectileFlag(message) && attackTargets?.length) ? attackTargets
            : ((originTargets?.length ? originTargets : null)
            || (attackTargets?.length ? attackTargets : null)
            || []);

        // Canvas targets fallback: this runs on the active GM's client, so only the GM's own rolls may use its targets
        if (!targets.length && message.author?.isSelf && game.user.targets?.size > 0) {
            targets = Array.from(game.user.targets).map(t => ({
                token: t.document?.uuid,
                actor: t.actor?.uuid,
                uuid: t.document?.uuid,
                name: t.name,
                ac: t.actor?.system?.attributes?.ac?.value
            }));
        }

        debug("Player Damage Prompt | Graze: Targets:", targets.length,
            targets.length ? targets.map(t => `${t.name || t.token || t.actor || t.uuid} (AC ${t.ac})`) : []);

        if (!targets.length) {
            debug("Player Damage Prompt | Graze: No targets found, skipping");
            return;
        }

        // Wait for Dice So Nice animation to finish (if enabled), before the roll is read: it may be changed meanwhile
        await _waitForDiceSoNice(message.id);

        // Extract the D20Roll from the attack message
        const attackRoll = _getAttackD20Roll(message);
        if (!attackRoll) {
            debug("Player Damage Prompt | Graze: No valid D20 attack roll found in message", message.id);
            return;
        }

        const d0 = attackRoll.dice?.[0];
        const isCritical = Boolean(attackRoll.isCritical || attackRoll.options?.isCritical || (d0?.faces === 20 && d0?.total === 20));
        const attackTotal = attackRoll.total ?? 0;

        // Process each target — only handle misses (graze candidates)
        for (const target of targets) {
            const targetAC = target.ac ?? 10;

            // Skip hits and crits — those are handled by the damage handler
            if (isCritical || attackTotal >= targetAC) {
                debug(`Player Damage Prompt | Graze: Attack hit ${target.name || target.token || target.actor || target.uuid} (${attackTotal} >= AC ${targetAC}), skipping (handled by damage handler)`);
                continue;
            }

            debug(`Player Damage Prompt | Graze: Attack missed ${target.name || target.token || target.actor || target.uuid} (${attackTotal} < AC ${targetAC}), checking for Graze mastery...`);

            // Resolve the target token/actor
            const { tokenDoc, actor } = _resolveTarget(target);
            if (!actor) {
                debug(`Player Damage Prompt | Graze: Could not resolve target:`, target);
                continue;
            }
            if (!actor.system?.attributes?.hp) {
                debug(`Player Damage Prompt | Graze: Actor has no HP attribute: ${actor.name}`);
                continue;
            }

            // Determine target ownership and which prompt mode applies
            const playerOwned = _isPlayerOwned(actor, tokenDoc);
            let whisperTargets;

            if (playerOwned && (playerPromptEnabled || grazePromptEnabled)) {
                // Player-owned target → whisper to the owning player(s)
                // (+ maybe GM per visibility setting).
                whisperTargets = _getWhisperTargets(actor, tokenDoc);
            } else if (!playerOwned && (gmPromptEnabled || grazePromptEnabled)) {
                // NPC target → whisper to GM only.
                whisperTargets = game.users.filter(u => u.isGM).map(u => u.id);
            } else {
                debug(`Player Damage Prompt | Graze: No matching prompt mode for ${actor.name}, skipping`);
                continue;
            }

            // Guard: skip if no recipients (avoids unintentional public messages).
            if (!whisperTargets.length) {
                debug(`Player Damage Prompt | Graze: No whisper recipients available — skipping prompt for ${actor.name}`);
                continue;
            }

            // The attack roll was changed, but missed before too
            const isPrompted = game.messages.some(m => {
                const flags = m.flags?.[MODULE_ID];
                return (flags?.grazeAttackId === message.id) && (_resolveTarget(flags.target).actor === actor);
            });
            if (isPrompted) continue;

            const tokenName = _getTokenName(tokenDoc, target, actor);
            await _handleGrazeMastery(actor, tokenDoc, tokenName, attackRoll, message, originatingMessage, whisperTargets, target);
        }
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Error in _onCreateChatMessage_Attack for Player Damage Prompt:`, err);
    }
}

// ── Message helpers ──────────────────────────────────────────────────

/**
 * Extract the D20Roll from an attack roll message.  The system stores
 * basic Roll objects in the message; we convert the first d20-based roll
 * to a D20Roll so that we can access `isCritical` / `total`.
 * @param {ChatMessage} attackMessage
 * @returns {D20Roll|Roll|null}
 */
function _getAttackD20Roll(attackMessage) {
    if (!attackMessage?.rolls?.length) return null;
    for (const roll of attackMessage.rolls) {
        const d0 = roll.dice?.[0];
        if (d0?.faces === 20) {
            try {
                return dnd5e.dice.D20Roll.fromRoll(roll);
            } catch {
                return roll; // fall back to the raw roll
            }
        }
    }
    return attackMessage.rolls[0] || null;
}

// ── Damage helpers ───────────────────────────────────────────────────

/**
 * Read the primary damage type from a DamageRoll.
 * Prefers the resolved singular `type` (what the system uses for
 * aggregation and damage application) over the `types` Set (which
 * may contain multiple selectable types from the DamageData schema
 * in an undefined iteration order).
 * @param {Roll} roll
 * @returns {string}
 */
function _getDamageType(roll) {
    // Prefer the resolved singular type (set by the system when rolling)
    if (roll.options?.type) return roll.options.type;
    // Fall back to the types Set (from the DamageData schema)
    const types = roll.options?.types;
    if (types) {
        if (types instanceof Set) return [...types][0] ?? "untyped";
        if (Array.isArray(types)) return types[0] ?? "untyped";
    }
    return "untyped";
}

/**
 * Read the damage properties from a DamageRoll (e.g. "magical").
 * @param {Roll} roll
 * @returns {string[]}
 */
function _getDamageProperties(roll) {
    const props = roll.options?.properties;
    if (!props) return [];
    if (props instanceof Set) return [...props];
    if (Array.isArray(props)) return props;
    return [];
}

/**
 * Split a single damage roll into per-type value chunks by inspecting
 * term-level flavor annotations (e.g. "1d8[slashing] + 2d6[fire]").
 * Falls back to the roll's overall type when terms have no flavor.
 *
 * This mirrors the DnD5e system's internal `chunkTerms` logic used by
 * `aggregateDamageRolls`, ensuring split damage types are handled
 * correctly for resistance/immunity/vulnerability calculations.
 *
 * @param {Roll} roll
 * @returns {Array<{value: number, type: string, properties: string[]}>}
 */
function _splitRollByType(roll) {
    const defaultType = _getDamageType(roll);
    const properties = _getDamageProperties(roll);
    const OperatorTerm = foundry.dice.terms.OperatorTerm;
    const isValidType = (t) => !!(CONFIG.DND5E?.damageTypes?.[t] || CONFIG.DND5E?.healingTypes?.[t]);

    // If the roll has no terms, fall back to the simple path
    if (!roll.terms?.length) {
        return [{ value: roll.total, type: defaultType, properties }];
    }

    // Quick check: are there any flavor-annotated terms with a type
    // different from the default?  If not, skip the expensive chunking.
    let hasMultipleTypes = false;
    for (const term of roll.terms) {
        if (term instanceof OperatorTerm) continue;
        const flavor = term.flavor?.toLowerCase().trim();
        if (flavor && isValidType(flavor) && flavor !== defaultType) {
            hasMultipleTypes = true;
            break;
        }
    }

    if (!hasMultipleTypes) {
        return [{ value: roll.total, type: defaultType, properties }];
    }

    // ── Term-level chunking ──────────────────────────────────────
    // Split on + / − operators; keep × / ÷ within chunks.
    // For each chunk, detect the damage type from term flavors.
    debug("Player Damage Prompt | Splitting multi-type roll:",
        roll.formula, "| Default type:", defaultType);

    const chunks = [];
    let currentTerms = [];
    let currentType = null;
    let negative = false;

    const pushChunk = () => {
        if (currentTerms.length === 0) return;
        const type = currentType ?? defaultType;

        // Compute the chunk total from its already-evaluated term totals.
        // Terms within a chunk are connected by * / operators, so we
        // reconstruct the expression string and safeEval it.
        const expression = currentTerms.map(t => t.total).join(" ");
        let value;
        try {
            value = Roll.safeEval(expression);
        } catch {
            // Fallback: sum non-operator term totals
            value = currentTerms.reduce((sum, t) =>
                (t instanceof OperatorTerm) ? sum : sum + (t.total ?? 0), 0);
        }
        if (negative) value = -value;

        chunks.push({ value, type, properties: [...properties] });
        currentTerms = [];
        currentType = null;
        negative = false;
    };

    for (const term of roll.terms) {
        if ((term instanceof OperatorTerm) && ["+", "-"].includes(term.operator)) {
            pushChunk();
            if (term.operator === "-") negative = !negative;
            continue;
        }

        currentTerms.push(term);
        const flavor = term.flavor?.toLowerCase().trim();
        if (flavor && isValidType(flavor)) {
            currentType = currentType ?? flavor;
        }
    }
    pushChunk();

    debug("Player Damage Prompt | Split result:",
        chunks.map(c => `${c.value} ${c.type}`).join(", "),
        "| Original total:", roll.total);

    return chunks;
}

/**
 * Aggregate damage across all rolls, grouping by damage type.
 * Handles rolls with split damage types (multiple types within a
 * single roll via term-level flavor annotations).
 * @param {Roll[]} rolls
 * @returns {Record<string, number>}  Map of type → total damage.
 */
function _aggregateDamage(rolls) {
    const byType = {};
    for (const roll of rolls) {
        for (const chunk of _splitRollByType(roll)) {
            byType[chunk.type] = (byType[chunk.type] || 0) + chunk.value;
        }
    }
    return byType;
}

/**
 * Build an array of DamageDescription objects from the raw rolls,
 * preserving per-chunk type and properties so that `applyDamage` can
 * correctly evaluate bypasses, etc.
 * Handles rolls with split damage types by creating one
 * DamageDescription per type chunk rather than per roll.
 * @param {Roll[]} rolls
 * @returns {Array<{value: number, type: string, properties: string[]}>}
 */
function _buildDamageDescriptions(rolls) {
    const descriptions = [];
    for (const roll of rolls) {
        for (const chunk of _splitRollByType(roll)) {
            descriptions.push(chunk);
        }
    }
    return descriptions;
}

// ── Target resolution ────────────────────────────────────────────────

/**
 * Resolve a target UUID to a TokenDocument and Actor.  The DnD5e system
 * stores target UUIDs that point to synthetic actors on unlinked tokens
 * (e.g. `Scene.x.Token.y.Actor.z`).  `fromUuidSync` on such a UUID
 * returns the Actor — not the TokenDocument — so the token's custom
 * name (e.g. "Goblin B") is lost.  This helper extracts the Token UUID
 * prefix and resolves both documents.
 * @param {string} uuid  The target UUID from DnD5e flags.
 * @returns {{tokenDoc: TokenDocument|null, actor: Actor|null}}
 */
function _resolveTarget(uuidOrTarget) {
    if (!uuidOrTarget) return { tokenDoc: null, actor: null };

    // Support direct TokenDocument or Actor document
    if (uuidOrTarget.documentName === "Token") {
        return { tokenDoc: uuidOrTarget, actor: uuidOrTarget.actor ?? null };
    }
    if (uuidOrTarget.documentName === "Actor") {
        const fallbackTokenDoc = (typeof uuidOrTarget.getActiveTokens === "function")
            ? (uuidOrTarget.getActiveTokens(true, true)?.[0]?.document ?? null)
            : null;
        return { tokenDoc: fallbackTokenDoc, actor: uuidOrTarget };
    }

    // Support canvas Token placeable directly (e.g. from game.user.targets or canvas.tokens)
    if (uuidOrTarget.document?.documentName === "Token") {
        const tokenDoc = uuidOrTarget.document;
        return { tokenDoc, actor: uuidOrTarget.actor ?? tokenDoc.actor ?? null };
    }

    // Support TargetDescriptor object from DnD5e's TargetsField or compound objects
    if (typeof uuidOrTarget === "object") {
        let tokenDoc = null;
        let actor = null;
        const tokenRef = uuidOrTarget.tokenDoc || uuidOrTarget.token || uuidOrTarget.tokenUuid || uuidOrTarget.document?.uuid;
        const actorRef = uuidOrTarget.actor || uuidOrTarget.actorUuid;

        if (tokenRef) {
            if (tokenRef.documentName === "Token") {
                tokenDoc = tokenRef;
                actor = tokenDoc.actor ?? null;
            } else if (tokenRef.document?.documentName === "Token") {
                tokenDoc = tokenRef.document;
                actor = tokenRef.actor ?? tokenDoc.actor ?? null;
            } else if (typeof tokenRef === "string") {
                try {
                    const doc = fromUuidSync(tokenRef);
                    tokenDoc = doc?.documentName === "Token" ? doc : (doc?.document ?? null);
                    actor = tokenDoc?.actor ?? null;
                } catch { /* continue */ }
            }
        }
        if (!actor && actorRef) {
            if (actorRef.documentName === "Actor" || actorRef instanceof Actor) {
                actor = actorRef;
            } else if (actorRef.actor?.documentName === "Actor") {
                actor = actorRef.actor;
            } else if (typeof actorRef === "string") {
                try {
                    const doc = fromUuidSync(actorRef);
                    actor = doc?.documentName === "Actor" ? doc : (doc?.actor ?? doc);
                } catch { /* continue */ }
            }
        }
        if (actor) {
            if (!tokenDoc && typeof actor.getActiveTokens === "function") {
                const activeTokens = actor.getActiveTokens(true, true);
                tokenDoc = activeTokens?.[0]?.document ?? null;
            }
            return { tokenDoc, actor };
        }
    }

    const uuid = typeof uuidOrTarget === "string"
        ? uuidOrTarget
        : (typeof uuidOrTarget.uuid === "string" ? uuidOrTarget.uuid
            : (typeof uuidOrTarget.tokenUuid === "string" ? uuidOrTarget.tokenUuid
            : (typeof uuidOrTarget.actorUuid === "string" ? uuidOrTarget.actorUuid
            : (typeof uuidOrTarget.token === "string" ? uuidOrTarget.token
            : (typeof uuidOrTarget.actor === "string" ? uuidOrTarget.actor : null)))));
    if (!uuid) return { tokenDoc: null, actor: null };

    let resolved = null;
    try {
        resolved = fromUuidSync(uuid);
    } catch {
        resolved = null;
    }
    if (!resolved) return { tokenDoc: null, actor: null };

    // If fromUuidSync already returned a TokenDocument, we're done
    if (resolved.documentName === "Token") {
        return { tokenDoc: resolved, actor: resolved.actor ?? resolved };
    }

    // The UUID points to a synthetic Actor — extract the Token UUID
    // from the prefix (Scene.x.Token.y) and resolve the TokenDocument
    const tokenUuidMatch = uuid.match(/^(Scene\.[^.]+\.Token\.[^.]+)/);
    if (tokenUuidMatch) {
        try {
            const tokenDoc = fromUuidSync(tokenUuidMatch[1]);
            if (tokenDoc?.documentName === "Token") {
                return { tokenDoc, actor: tokenDoc.actor ?? resolved };
            }
        } catch { /* continue */ }
    }

    // Fallback: resolved is the Actor itself (linked token or direct Actor UUID)
    const fallbackTokenDoc = (typeof resolved.getActiveTokens === "function")
        ? (resolved.getActiveTokens(true, true)?.[0]?.document ?? null)
        : null;
    return { tokenDoc: fallbackTokenDoc, actor: resolved };
}

/**
 * Extract the true/unhidden display name of a token or actor.
 * Modules like `hide-npc-names` override `TokenDocument.prototype.name` with a
 * getter that returns a hidden name (e.g. "Unidentified Creature") for non-GMs.
 * To ensure chat cards created on player clients retain the original name (so that
 * GMs see the real name while `hide-npc-names` dynamically hides it for players),
 * we bypass the getter by reading `tokenDoc.__name` or `tokenDoc._source.name`.
 * @param {TokenDocument|null} tokenDoc
 * @param {object|null} target
 * @param {Actor|null} actor
 * @returns {string} The unhidden display name.
 */
function _getTokenName(tokenDoc, target, actor) {
    return tokenDoc?.__name || tokenDoc?._source?.name || actor?._source?.name || actor?.name || tokenDoc?.name || target?.name || "";
}

// ── Per-target processing ────────────────────────────────────────────

/**
 * Test whether a given User is an owner of the target actor/token.
 * Robustly checks:
 * 1. Actor document ownership (`testUserPermission(user, "OWNER")`)
 * 2. Assigned character (`user.character`) matching actor or baseActor
 * 3. Base actor ownership on unlinked / synthetic token actors
 * 4. TokenDocument ownership (`tokenDoc.testUserPermission(user, "OWNER")`)
 * @param {Actor|null} actor
 * @param {TokenDocument|null} [tokenDoc=null]
 * @param {User} user
 * @returns {boolean}
 */
function _isUserOwner(actor, tokenDoc, user) {
    if (!user || user.isGM) return false;

    const effectiveActor = actor ?? tokenDoc?.actor ?? null;

    // Check direct actor permissions & assigned character
    if (effectiveActor) {
        if (effectiveActor.testUserPermission?.(user, "OWNER")) return true;
        if (user.character && (user.character.id === effectiveActor.id || user.character.uuid === effectiveActor.uuid)) return true;

        // Base actor check (synthetic actor on unlinked token)
        const baseActor = effectiveActor.token?.baseActor
            ?? (effectiveActor.isToken && effectiveActor.token?.actorId ? game.actors?.get(effectiveActor.token.actorId) : null)
            ?? (effectiveActor.parent?.baseActor);
        if (baseActor) {
            if (baseActor.testUserPermission?.(user, "OWNER")) return true;
            if (user.character && (user.character.id === baseActor.id || user.character.uuid === baseActor.uuid)) return true;
        }
    }

    // Check token document permissions & assigned character on token's actor
    if (tokenDoc) {
        if (tokenDoc.testUserPermission?.(user, "OWNER")) return true;
        const tokenBaseActor = tokenDoc.baseActor ?? (tokenDoc.actorId ? game.actors?.get(tokenDoc.actorId) : null);
        if (tokenBaseActor) {
            if (tokenBaseActor.testUserPermission?.(user, "OWNER")) return true;
            if (user.character && (user.character.id === tokenBaseActor.id || user.character.uuid === tokenBaseActor.uuid)) return true;
        }
    }

    return false;
}

/**
 * Determine whether an actor or token is player-owned.
 * Checks both explicit OWNER permission and assigned player character (user.character),
 * with support for unlinked/synthetic token actors.
 * @param {Actor|null} actor
 * @param {TokenDocument|null} [tokenDoc=null]
 * @returns {boolean}
 */
function _isPlayerOwned(actor, tokenDoc = null) {
    if (!actor && !tokenDoc) return false;
    return game.users.some(u => _isUserOwner(actor, tokenDoc, u));
}

/**
 * Collect the user IDs that should receive the whisper. Respects the
 * `damagePromptVisibility` setting to include or exclude GMs.
 * Checks both explicit OWNER permission and assigned player character (user.character),
 * with support for unlinked/synthetic token actors.
 * @param {Actor|null} actor
 * @param {TokenDocument|null} [tokenDoc=null]
 * @returns {string[]}
 */
function _getWhisperTargets(actor, tokenDoc = null) {
    if (!actor && !tokenDoc) return [];
    const owners = game.users.filter(u => _isUserOwner(actor, tokenDoc, u)).map(u => u.id);

    const includeGM = getSetting("damagePromptVisibility") === "gmAndPlayer";
    if (includeGM) {
        const gms = game.users.filter(u => u.isGM).map(u => u.id);
        owners.push(...gms);
    }

    return [...new Set(owners)];
}

/**
 * Process a single target: resolve the token/actor, check hit, calculate
 * effective damage, and send the whisper prompt.  On a miss, checks for
 * Graze weapon mastery and sends a graze damage prompt if applicable.
 * @param {object}  target              Target descriptor from message flags.
 * @param {Roll}    attackRoll           The D20Roll for the attack.
 * @param {ChatMessage} attackMessage    The attack roll chat message.
 * @param {ChatMessage} damageMessage    The damage roll chat message.
 * @param {ChatMessage|null} originatingMessage  The originating usage message.
 * @param {Record<string, number>} damageByType  Aggregated damage map.
 * @param {Array}   rawDamages           Per-roll DamageDescriptions for applyDamage.
 * @param {boolean} isPlayerAttack       Whether the attacker is a player (non-GM).
 * @param {boolean} gmPromptEnabled      Whether the GM damage prompt setting is on.
 * @param {string}  activityType         The activity type (e.g. "attack", "save").
 * @param {ChatMessage|null} [prompt=null]  The open prompt to update instead of sending a new one.
 */
async function _processTarget(target, attackRoll, attackMessage, damageMessage, originatingMessage, damageByType, rawDamages, isPlayerAttack, playerPromptEnabled, gmPromptEnabled, activityType, prompt = null) {
    const targetLabel = target.name || target.token || target.actor || target.uuid;
    debug(`Player Damage Prompt | ── Processing target: ${targetLabel} (AC ${target.ac})`);

    const { tokenDoc, actor } = _resolveTarget(target);
    if (!actor) {
        debug(`Player Damage Prompt |    ✗ Could not resolve target: ${targetLabel}`);
        return;
    }
    if (!actor.system?.attributes?.hp) {
        debug(`Player Damage Prompt |    ✗ Actor has no HP attribute (possibly a group actor): ${actor.name}`);
        return;
    }

    debug(`Player Damage Prompt |    Resolved actor: ${actor.name} (${actor.uuid})`,
        "| Token doc:", tokenDoc ? `${tokenDoc.name} (${tokenDoc.uuid})` : "(none)",
        "| HP:", `${actor.system.attributes.hp.value}/${actor.system.attributes.hp.max}`,
        "| Temp HP:", actor.system.attributes.hp.temp || 0);

    // Determine target ownership and which prompt mode applies
    const playerOwned = _isPlayerOwned(actor, tokenDoc);
    let whisperTargets;

    if (playerOwned && playerPromptEnabled) {
        // Player-owned target → whisper to the owning player(s)
        // (+ maybe GM per visibility setting).  Covers both GM-hits-player
        // and player-hits-player-owned-token (PvP / familiars).
        whisperTargets = _getWhisperTargets(actor, tokenDoc);
        debug(`Player Damage Prompt |    Player-owned target, using player prompt mode`);
    } else if (!playerOwned && gmPromptEnabled) {
        // NPC target hit → whisper to GM only
        whisperTargets = game.users.filter(u => u.isGM).map(u => u.id);
        debug(`Player Damage Prompt |    NPC target hit, using GM prompt mode`);
    } else {
        debug(`Player Damage Prompt |    ✗ ${actor.name}: no matching prompt mode`,
            `| playerOwned=${playerOwned}`,
            `| isPlayerAttack=${isPlayerAttack}`,
            `| playerPrompt=${playerPromptEnabled}`,
            `| gmPrompt=${gmPromptEnabled}`);
        return;
    }

    // Guard: if whisperTargets is empty (e.g. no GMs are online when only GM
    // recipients were expected), skip creating the message rather than
    // broadcasting an unintended public message (whisper: [] = public in Foundry).
    if (!whisperTargets.length) {
        debug(`Player Damage Prompt |    ✗ No whisper recipients available — skipping prompt for ${actor.name}`);
        return;
    }

    // Determine hit / crit
    let isCritical = false;
    let attackTotal = 0;
    
    if (activityType === "attack" && attackRoll) {
        const d0 = attackRoll.dice?.[0];
        isCritical = Boolean(attackRoll.isCritical || attackRoll.options?.isCritical || (d0?.faces === 20 && d0?.total === 20));
        // Changed afterwards with Retroactive Critical Hit: the damage card decides
        const switched = damageMessage?.flags?.[MODULE_ID]?.retroCritical;
        if (switched) isCritical = Boolean(switched.isCritical);
        attackTotal = attackRoll.total ?? 0;
        debug(`Player Damage Prompt |    Attack roll: ${attackTotal} | Critical: ${isCritical}`);
    } else {
        // Non-attack activity or direct damage roll. Assume it affects the target.
        debug(`Player Damage Prompt |    Direct or non-attack activity (${activityType || "unspecified"}) — assuming target is affected`);
    }

    // Damage is only rolled for a hit, so a miss is worth a note only when the attack was changed afterwards
    const wasChanged = Boolean(attackRoll?.options?.nd5tOriginalResults || attackRoll?.options?.nd5tRerolls);
    const nowMisses = (activityType === "attack") && wasChanged && _isMiss(attackRoll, target);

    // Log actor traits for damage calculation
    const dr = actor.system.traits?.dr?.value ?? new Set();
    const di = actor.system.traits?.di?.value ?? new Set();
    const dv = actor.system.traits?.dv?.value ?? new Set();
    const dm = actor.system.traits?.dm?.amount ?? {};
    const dmEntries = Object.entries(dm).filter(([, v]) => v !== 0);
    debug(`Player Damage Prompt |    Actor traits:`,
        `Resistances: [${[...dr].join(", ") || "none"}]`,
        `| Immunities: [${[...di].join(", ") || "none"}]`,
        `| Vulnerabilities: [${[...dv].join(", ") || "none"}]`,
        `| Damage Mods: [${dmEntries.length ? dmEntries.map(([t, v]) => `${t}: ${v}`).join(", ") : "none"}]`);

    // Calculate effective damage and trait summary
    const applicationOptions = _getDamageApplicationOptions(damageMessage);
    const { effectiveDamage, traitText, details } = _calculateEffectiveDamage(
        actor, damageByType, rawDamages, applicationOptions
    );
    const totalRaw = Object.values(damageByType).reduce((sum, v) => sum + v, 0);
    debug(`Player Damage Prompt |    Effective damage: ${effectiveDamage} (raw: ${totalRaw})`,
        traitText ? `| Trait text: ${traitText.replace(/<[^>]+>/g, "")}` : "| No trait modifiers");

    // Send the whisper
    debug(`Player Damage Prompt |    Sending whisper to ${whisperTargets.length} user(s):`,
        whisperTargets.map(id => game.users.get(id)?.name || id));

    const tokenName = _getTokenName(tokenDoc, target, actor);
    const sourceItem = damageMessage.getAssociatedItem?.()
        ?? (damageMessage.system?.item?.uuid ? fromUuidSync(damageMessage.system.item.uuid) : null);
    
    let hasHalfDamage = false;
    let evasion = false;
    if (activityType === "save") {
        let activity = damageMessage.getAssociatedActivity?.() ?? null;
        activity ??= (() => {
            const activityId = damageMessage.system?.activity?.id;
            return activityId && sourceItem?.system?.activities
                ? (sourceItem.system.activities.get?.(activityId) ?? sourceItem.system.activities[activityId])
                : null;
        })();
        if (activity?.damage?.onSave === "half") {
            hasHalfDamage = true;
            evasion = evasionAppliesToActivity(actor, activity);
        }
    }
    
    await _sendDamagePrompt(actor, tokenDoc, tokenName, attackTotal, isCritical, damageByType, effectiveDamage, traitText, rawDamages, whisperTargets, false, activityType, sourceItem, hasHalfDamage, details, originatingMessage ?? damageMessage, damageMessage, evasion, { target, prompt, nowMisses });
    debug(`Player Damage Prompt |    ✓ Whisper sent for ${actor.name}`);
}

// ── Damage calculation ───────────────────────────────────────────────

/**
 * The damage application options a damage card carries. D&D 5e stores options from effect rules on the
 * damage message (ignore resistance / immunity / vulnerability, downgrade immunity), and its own damage tray
 * applies them.
 * @param {ChatMessage|null} damageMessage  The damage roll message.
 * @returns {object}  Options to merge into `calculateDamage` / `applyDamage`.
 */
function _getDamageApplicationOptions(damageMessage) {
    try {
        const { multiplier, ...options } = damageMessage?.system?.getDamageApplicationOptions?.({}) ?? {};
        return options;
    } catch (err) {
        debug("Player Damage Prompt | Could not read damage application options:", err);
        return {};
    }
}

/**
 * Run dnd5e's own damage calculation for the preview and group the outcome by damage type.
 * It covers everything `applyDamage` will do: bypasses (e.g. magical weapons), "All" traits, the card's
 * application options and, in D&D 5e 6.1, special resistance types such as falling.
 * @param {Actor} actor
 * @param {Array<{value: number, type: string, properties: string[]}>|null} rawDamages
 * @param {object} applicationOptions
 * @returns {Map<string, {effective: number, immune: boolean, resistant: boolean, vulnerable: boolean,
 *   modified: boolean}>|null}  Null when the calculation isn't available or was cancelled.
 */
function _calculateSystemDamage(actor, rawDamages, applicationOptions = {}) {
    if (!rawDamages?.length || (typeof actor?.calculateDamage !== "function")) return null;
    try {
        const damages = rawDamages.map(d => ({ ...d, properties: new Set(d.properties ?? []) }));
        const result = actor.calculateDamage(damages, { ...applicationOptions, invertHealing: false });
        if (!result) return null;
        const has = (active, change) => Boolean(active?.type?.[change] || active?.all?.[change]
            || Object.values(active?.special ?? {}).some(s => s?.[change]));
        const byType = new Map();
        for (const d of result) {
            const entry = byType.get(d.type) ?? {
                effective: 0, immune: false, resistant: false, vulnerable: false, modified: false
            };
            entry.effective += d.value;
            entry.immune ||= has(d.active, "immunity");
            entry.resistant ||= has(d.active, "resistance");
            entry.vulnerable ||= has(d.active, "vulnerability");
            entry.modified ||= has(d.active, "modification");
            byType.set(d.type, entry);
        }
        return byType;
    } catch (err) {
        debug("Player Damage Prompt | System damage calculation failed, using own preview:", err);
        return null;
    }
}

/**
 * Resolve all dm.amount formula strings to numeric values.
 * The DnD5e system stores damage modifications as formula strings
 * (e.g. "-3", "@prof", "1d4") — not numbers.  This mirrors the
 * system's own resolution via `simplifyBonus` in `calculateDamage`.
 * @param {Record<string, string>} dmAmount  Raw dm.amount from actor data.
 * @param {Actor} actor                       The actor (for roll data).
 * @returns {Record<string, number>}          Map of type → numeric modifier.
 */
function _resolveModifications(dmAmount, actor) {
    const rollData = actor.getRollData({ deterministic: true });
    const resolved = {};
    for (const [type, formula] of Object.entries(dmAmount)) {
        if (!formula) continue;
        // Use the system's simplifyBonus if available, otherwise parse manually
        if (typeof dnd5e?.utils?.simplifyBonus === "function") {
            resolved[type] = dnd5e.utils.simplifyBonus(formula, rollData);
        } else {
            // Fallback: try evaluating as a deterministic roll
            if (Number.isNumeric(formula)) {
                resolved[type] = Number(formula);
            } else {
                try {
                    const roll = new Roll(formula, rollData);
                    resolved[type] = roll.isDeterministic ? roll.evaluateSync().total : 0;
                } catch {
                    resolved[type] = 0;
                }
            }
        }
    }
    return resolved;
}

/**
 * Preview effective damage accounting for resistances, immunities,
 * vulnerabilities, and flat damage modifications (e.g. Heavy Armor Master).
 * The actual `applyDamage` call uses the full system calculation.
 *
 * Mirrors the system's `calculateDamage` logic for modifications:
 * - dm.amount values are formula strings that must be resolved to numbers
 * - Modifications apply to healing types too (e.g. dm.amount.healing)
 * - An "ALL" modification applies to all non-healing damage types
 * - Modifications cannot flip the sign of a damage value (clamped to 0)
 * When dnd5e's own calculation is available (`_calculateSystemDamage`), its per-type result and traits are used;
 * the formulas here only label flat modifications and serve as a fallback.
 * @param {Actor} actor
 * @param {Record<string, number>} damageByType
 * @param {Array|null} [rawDamages]          Per-roll DamageDescriptions (properties as arrays).
 * @param {object} [applicationOptions={}]   Damage application options of the damage card.
 * @returns {{effectiveDamage: number, traitText: string}}
 */
function _calculateEffectiveDamage(actor, damageByType, rawDamages = null, applicationOptions = {}) {
    const dr = actor.system.traits?.dr?.value ?? new Set();
    const di = actor.system.traits?.di?.value ?? new Set();
    const dv = actor.system.traits?.dv?.value ?? new Set();

    // Resolve damage modification formulas to numbers
    const dmRaw = actor.system.traits?.dm?.amount ?? {};
    const modifications = _resolveModifications(dmRaw, actor);

    let effectiveDamage = 0;
    let totalRaw = 0;
    const resistant = [];
    const immune = [];
    const vulnerable = [];
    const modified = []; // types with flat damage modifications (positive or negative)
    const details = [];  // per-type breakdown for structured layout
    const system = _calculateSystemDamage(actor, rawDamages, applicationOptions);

    for (const [type, amount] of Object.entries(damageByType)) {
        totalRaw += amount;

        const isHealingType = !!CONFIG.DND5E?.healingTypes?.[type];
        const sys = system?.get(type);
        const isImmune = sys ? sys.immune : (!isHealingType && di.has(type));
        const isResistant = sys ? sys.resistant : (!isHealingType && dr.has(type));
        const isVulnerable = sys ? sys.vulnerable : (!isHealingType && dv.has(type));

        if (isImmune) {
            immune.push(type);
            details.push({ type, raw: amount, effective: 0, modifier: "immune" });
            effectiveDamage += 0;
            continue;
        }

        let effective = amount;
        let modifier = ""; // annotation for the structured table

        // 2024 Rules order: (1) Adjustments, (2) Resistance, (3) Vulnerability

        // 1. Flat adjustments (bonuses/penalties like Heavy Armor Master)
        //    Apply per-type modification, then "ALL" for non-healing types.
        //    Mirrors the system's applyModification which prevents sign flips.
        const typeMod = modifications[type] ?? 0;
        const allMod = (!isHealingType && modifications["ALL"]) ? modifications["ALL"] : 0;
        const totalMod = (!sys || sys.modified) ? typeMod + allMod : 0;

        if (totalMod !== 0) {
            // Prevent sign flip: if adding the modification would change
            // the sign of the value, clamp to 0 instead.
            if (Math.sign(effective) !== Math.sign(effective + totalMod)) {
                effective = 0;
            } else {
                effective += totalMod;
            }
            modified.push({ type, mod: totalMod });
            const sign = totalMod > 0 ? "+" : "";
            modifier = `${sign}${totalMod}`;
        }

        // 2. Resistance (halve, rounded down)
        if (isResistant && !isVulnerable) {
            resistant.push(type);
            effective = Math.floor(effective / 2);
            modifier = modifier ? `${modifier}, resist` : "resist";
        }

        // 3. Vulnerability (double)
        if (isVulnerable && !isResistant) {
            vulnerable.push(type);
            effective = effective * 2;
            modifier = modifier ? `${modifier}, vuln` : "vuln";
        }

        // If both resistant and vulnerable, they cancel out — no modification
        // (flat adjustment still applies)

        // dnd5e's own result is exact (rounding, bypasses, damage threshold)
        if (sys) effective = sys.effective;

        details.push({ type, raw: amount, effective, modifier });
        effectiveDamage += effective;
    }

    // Build human-readable trait summary (localized)
    const parts = [];
    if (resistant.length) {
        parts.push(game.i18n.format("ND5T.DamagePrompt.TraitResistant", { types: _formatTypeList(resistant) }));
    }
    if (immune.length) {
        parts.push(game.i18n.format("ND5T.DamagePrompt.TraitImmune", { types: _formatTypeList(immune) }));
    }
    if (vulnerable.length) {
        parts.push(game.i18n.format("ND5T.DamagePrompt.TraitVulnerable", { types: _formatTypeList(vulnerable) }));
    }
    if (modified.length) {
        const descriptions = modified.map(({ type, mod }) => {
            const sign = mod > 0 ? "+" : "";
            const icon = _getDamageTypeIconHtml(type);
            const label = _localizeType(type);
            return `${icon}&nbsp;${label} (${sign}${mod})`;
        });
        parts.push(game.i18n.format("ND5T.DamagePrompt.TraitReducing", { descriptions: descriptions.join(", ") }));
    }

    let traitText = "";
    if (parts.length && effectiveDamage !== totalRaw) {
        traitText = game.i18n.format("ND5T.DamagePrompt.TraitSummary", {
            traits: parts.join(` ${game.i18n.localize("ND5T.DamagePrompt.And")} `),
            effective: String(effectiveDamage)
        });
    }

    return { effectiveDamage, traitText, details };
}

// ── Damage type icon mapping ─────────────────────────────────────────

/**
 * Map of D&D 5e damage and healing types to FontAwesome 6 icon class names.
 */
const DAMAGE_TYPE_ICONS = {
    acid: "fa-flask-round-poison",
    bludgeoning: "fa-mace",
    cold: "fa-snowflake",
    fire: "fa-fire-flame-curved",
    force: "fa-sparkles",
    lightning: "fa-bolt-lightning",
    necrotic: "fa-skull",
    piercing: "fa-location-crosshairs",
    poison: "fa-skull-crossbones",
    psychic: "fa-brain",
    radiant: "fa-sun",
    slashing: "fa-sword",
    thunder: "fa-volume-high",
    healing: "fa-heart",
    temphp: "fa-shield-halved"
};

/**
 * Return an HTML icon element string for a given damage or healing type.
 * @param {string} type  Damage or healing type key.
 * @returns {string} HTML <i> element string.
 */
function _getDamageTypeIconHtml(type) {
    const iconClass = DAMAGE_TYPE_ICONS[type] || "fa-burst";
    return `<i class="fas ${iconClass} nd5t-dmg-icon nd5t-dmg-${type}" aria-hidden="true"></i>`;
}

// ── Formatting helpers ───────────────────────────────────────────────

/**
 * Look up the localised label for a damage type.
 * @param {string} type  Internal type key (e.g. "fire").
 * @returns {string}     Localised label (e.g. "Fire").
 */
function _localizeType(type) {
    const cfg = CONFIG.DND5E?.damageTypes?.[type] || CONFIG.DND5E?.healingTypes?.[type];
    if (cfg?.label) return game.i18n.localize(cfg.label);
    return type.charAt(0).toUpperCase() + type.slice(1);
}

/**
 * Join a list of damage type keys into a human-readable string
 * ("Fire", "Fire and Poison", "Fire, Poison and Force").
 * @param {string[]} types
 * @returns {string}
 */
function _formatTypeList(types) {
    const labels = types.map(t => `${_getDamageTypeIconHtml(t)}&nbsp;${_localizeType(t)}`);
    if (labels.length <= 1) return labels[0] || "";
    return labels.slice(0, -1).join(", ") + " and " + labels[labels.length - 1];
}

/**
 * Build the "10 Bludgeoning damage, 5 Fire damage and 3 Poison damage"
 * portion of the prompt.
 * @param {Record<string, number>} damageByType
 * @returns {string}  HTML string.
 */
function _formatDamageBreakdown(damageByType) {
    const parts = Object.entries(damageByType).map(([type, amount]) => {
        const icon = _getDamageTypeIconHtml(type);
        const label = _localizeType(type);
        if (CONFIG.DND5E?.healingTypes?.[type]) {
            return `${amount} ${icon}&nbsp;${label}`;
        }
        return `${amount} ${icon}&nbsp;${label} damage`;
    });
    if (parts.length <= 1) return parts[0] || "";
    return parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
}

// ── Graze weapon mastery ─────────────────────────────────────────────

/**
 * Resolve the weapon Item from one or more chat messages.
 * D&D 5e provides getAssociatedItem() and stores item info in `system.item.uuid` / `system.origin`.
 * Both the attack roll and damage roll messages carry this information.
 * @param {...ChatMessage|null} messages  Messages to search (nulls are skipped).
 * @returns {Item|null}
 */
function _resolveWeaponItem(...messages) {
    for (const msg of messages) {
        if (!msg) continue;

        if (typeof msg.getAssociatedItem === "function") {
            const item = msg.getAssociatedItem();
            if (item) return item;
        }

        const itemUuid = msg.system?.item?.uuid ?? msg.system?.origin;
        if (itemUuid) {
            try {
                const item = fromUuidSync(itemUuid);
                if (item) return item;
            } catch { /* continue to next message */ }
        }
    }
    return null;
}


/**
 * Compute the Graze damage: the ability modifier used for the attack,
 * using the weapon's primary damage type.
 * @param {Roll}        attackRoll     The D20Roll for the attack.
 * @param {ChatMessage} attackMessage  The attack roll chat message.
 * @param {Item}        item           The weapon Item.
 * @returns {{ value: number, type: string, properties: string[] }|null}
 *          Null if the modifier is ≤ 0 (no damage to deal).
 */
function _getGrazeDamage(attackRoll, attackMessage, item) {
    // Determine which ability was used for the attack
    const ability = attackRoll.options?.ability || attackRoll.data?.mod?.ability || "str";

    // Resolve the attacker actor from the attack message speaker
    const attackerActor = ChatMessage.getSpeakerActor(attackMessage.speaker);
    if (!attackerActor) {
        debug(`Player Damage Prompt |    ✗ Could not resolve attacker actor from speaker`);
        return null;
    }

    const mod = attackerActor.system?.abilities?.[ability]?.mod;
    if (mod == null || mod <= 0) {
        debug(`Player Damage Prompt |    Graze: ability modifier for ${ability} is ${mod}, skipping`);
        return null;
    }

    // Determine the damage type from the weapon
    // Try the activity's damage parts first, then the item's base damage
    let damageType = "bludgeoning"; // fallback
    let activity = attackMessage.getAssociatedActivity?.() ?? null;
    activity ??= (() => {
        const activityId = attackMessage.system?.activity?.id;
        return activityId && item.system?.activities
            ? (item.system.activities.get?.(activityId) ?? item.system.activities[activityId])
            : null;
    })();
    if (activity) {
        const firstPart = activity?.damage?.parts?.[0];
        if (firstPart) {
            // The types field is a Set
            damageType = firstPart.types?.first() ?? damageType;
        }
    }
    // Fallback: check item-level damage
    if (damageType === "bludgeoning" && item.system?.damage?.base) {
        const baseTypes = item.system.damage.base.types;
        damageType = baseTypes?.first() ?? damageType;
    }

    // Get damage properties from the item (e.g. "magical")
    const properties = [];
    const itemProps = item.system?.properties;
    if (itemProps instanceof Set) {
        if (itemProps.has("mgc")) properties.push("mgc");
    }

    debug(`Player Damage Prompt |    Graze damage: ${mod} ${damageType}`,
        `| ability=${ability} mod=${mod}`,
        `| damageType=${damageType}`,
        `| properties=[${properties.join(", ")}]`);

    return { value: mod, type: damageType, properties };
}

/**
 * Handle the Graze weapon mastery when an attack misses.  Resolves the
 * weapon, checks mastery, computes graze damage, and sends the prompt.
 * @param {Actor}           targetActor         The target actor.
 * @param {TokenDocument}   tokenDoc            The target token document.
 * @param {Roll}            attackRoll          The D20Roll for the attack.
 * @param {ChatMessage}     attackMessage       The attack roll message.
 * @param {ChatMessage|null} originatingMessage The originating usage message.
 * @param {string[]}        whisperTargets      User IDs to whisper to.
 * @param {object}          target              Target descriptor.
 */
async function _handleGrazeMastery(targetActor, tokenDoc, targetName, attackRoll, attackMessage, originatingMessage, whisperTargets, target) {
    // Resolve the weapon item from message flags (needed for damage type)
    const weaponItem = _resolveWeaponItem(attackMessage, originatingMessage);
    if (!weaponItem) {
        debug(`Player Damage Prompt |    ✗ Graze: could not resolve weapon item from message flags`);
        return;
    }
    debug(`Player Damage Prompt |    Resolved weapon: ${weaponItem.name} (mastery: ${weaponItem.system?.mastery || "none"})`);

    // Note: mastery eligibility was already verified via system.mastery
    // in _onCreateChatMessage_Attack — the DnD5e system only sets this flag when
    // the actor has actually mastered the weapon.

    // Compute graze damage (ability modifier only)
    const grazeDamage = _getGrazeDamage(attackRoll, attackMessage, weaponItem);
    if (!grazeDamage) {
        debug(`Player Damage Prompt |    ✗ Graze: no positive damage to deal, skipping`);
        return;
    }

    // Build graze damage structures for the prompt
    const grazeDamageByType = { [grazeDamage.type]: grazeDamage.value };
    const grazeRawDamages = [grazeDamage];

    // Calculate effective graze damage accounting for target traits
    const { effectiveDamage, traitText, details } = _calculateEffectiveDamage(
        targetActor, grazeDamageByType, grazeRawDamages
    );

    debug(`Player Damage Prompt |    Graze: effective damage ${effectiveDamage}`,
        traitText ? `| ${traitText.replace(/<[^>]+>/g, "")}` : "| No trait modifiers");

    // Send the graze damage prompt
    await _sendDamagePrompt(targetActor, tokenDoc, targetName, attackRoll.total, false, grazeDamageByType, effectiveDamage, traitText, grazeRawDamages, whisperTargets, true, "attack", weaponItem, false, details, originatingMessage ?? attackMessage, null, false, { target, grazeAttackId: attackMessage.id });
    debug(`Player Damage Prompt |    ✓ Graze whisper sent for ${targetActor.name}`);
}

// ── Whisper creation ─────────────────────────────────────────────────

/**
 * Create and send the whispered damage prompt.
 * @param {Actor}    actor            The target actor.
 * @param {string}   tokenName        The display name of the target token.
 * @param {number}   attackTotal      The attack roll total.
 * @param {boolean}  isCritical       Whether the attack was a critical hit.
 * @param {Record<string, number>} damageByType  Aggregated damage map.
 * @param {number}   effectiveDamage  Net damage after traits.
 * @param {string}   traitText        Human-readable trait summary HTML.
 * @param {Array}    rawDamages       Per-roll DamageDescriptions for applyDamage.
 * @param {string[]} whisperUsers     User IDs to whisper to.
 * @param {boolean}  [grazeMode=false]  If true, format as a Graze damage prompt.
 * @param {string}   [activityType="attack"]  The type of activity.
 * @param {Item|null} [sourceItem=null]       The source item of the damage.
 * @param {boolean}  [hasHalfDamage=false]    Whether the activity does half damage on save.
 * @param {Array}    [details=[]]             Per-type breakdown for the structured layout.
 * @param {ChatMessage|null} [originatingMessage=null]  The usage message the prompt belongs to.
 * @param {ChatMessage|null} [damageMessage=null]       The damage roll message, for its application options.
 * @param {boolean}  [evasion=false]
 * @param {object}   [options]
 * @param {object}   [options.target]  The target's descriptor, kept to rebuild the prompt when the damage changes.
 * @param {ChatMessage} [options.prompt]  An open prompt to update instead of sending a new one.
 * @param {boolean} [options.nowMisses]   The attack roll was changed since and misses this target.
 * @param {string} [options.grazeAttackId]  The missed attack of a Graze prompt.
 */
async function _sendDamagePrompt(actor, tokenDoc, tokenName, attackTotal, isCritical, damageByType, effectiveDamage, traitText, rawDamages, whisperUsers, grazeMode = false, activityType = "attack", sourceItem = null, hasHalfDamage = false, details = [], originatingMessage = null, damageMessage = null, evasion = false, { target = null, prompt = null, nowMisses = false, grazeAttackId = null } = {}) {
    // Guard against empty whisper recipients (prevents accidental public broadcast)
    if (!whisperUsers?.length) {
        debug(`Player Damage Prompt | ✗ Aborting _sendDamagePrompt: no whisper recipients for ${actor?.name}`);
        return;
    }

    const isToken = tokenDoc?.documentName === "Token";
    const speakerToken = isToken ? tokenDoc : null;

    const allHealing = Object.keys(damageByType).length > 0 && Object.keys(damageByType).every(t => CONFIG.DND5E?.healingTypes?.[t]);
    const allTempHP = Object.keys(damageByType).length > 0 && Object.keys(damageByType).every(t => t === "temphp");
    const isPureHealing = allHealing && !allTempHP;

    // Determine action word and icons based on damage/healing type
    const { actionWord, actionKey, iconFull, iconHalf } = _getActionInfo(damageByType, allHealing, allTempHP);

    // Serialise damage descriptions for the button (properties as arrays)
    const damagesJson = JSON.stringify(rawDamages).replace(/'/g, "&#39;");

    // Build buttons HTML (shared between both layouts)
    const buttonsHtml = _buildButtonsHtml(actor, damagesJson, effectiveDamage, actionWord, actionKey, iconFull, iconHalf, activityType, hasHalfDamage, grazeMode, evasion);

    // Choose layout based on setting
    const layout = getSetting("damagePromptLayout");
    let bodyHtml;
    if (layout === "structured") {
        bodyHtml = _buildStructuredLayout(isCritical, grazeMode, activityType, sourceItem, details, effectiveDamage);
    } else {
        bodyHtml = _buildClassicLayout(tokenName, attackTotal, isCritical, grazeMode, activityType, sourceItem, isPureHealing, damageByType, traitText);
    }

    const missHtml = nowMisses ? `<p class="nd5t-attack-misses">${game.i18n.localize("ND5T.DamagePrompt.NowMisses")}</p>` : "";
    const content = `
        <div class="dnd5e chat-card nd5t-damage-prompt">
            <div class="card-content nd5t-prompt-content">
                ${missHtml}
                ${bodyHtml}
            </div>
            <div class="card-buttons nd5t-prompt-buttons">
                ${buttonsHtml}
            </div>
        </div>
    `;

    if (prompt) {
        // Applied or deleted in the meantime: leave it
        if (game.messages.has(prompt.id) && !prompt.getFlag(MODULE_ID, "damageApplied")) await prompt.update({ content });
        return;
    }

    const flags = {
        [MODULE_ID]: {
            damagePrompt: true
        }
    };
    if (target) {
        const { token = null, actor: actorUuid = null, uuid = null, name = null, ac = null } = target;
        flags[MODULE_ID].target = { token, actor: actorUuid, uuid, name, ac };
    }
    const messageData = {
        content,
        whisper: whisperUsers,
        speaker: Object.assign(ChatMessage.getSpeaker({ actor, token: speakerToken }), { alias: tokenName }),
        flags
    };
    if (damageMessage?.id) flags[MODULE_ID].damageMessageId = damageMessage.id;
    if (grazeAttackId) flags[MODULE_ID].grazeAttackId = grazeAttackId;
    if (originatingMessage?.id) flags[MODULE_ID].originatingMessageId = originatingMessage.id;

    await ChatMessage.create(messageData);
}

/**
 * Determine the action word, i18n key, and icons based on damage/healing type.
 * @returns {{actionWord: string, actionKey: string, iconFull: string, iconHalf: string}}
 */
function _getActionInfo(damageByType, allHealing, allTempHP) {
    let actionKey = "ND5T.DamagePrompt.ApplyDamage";
    let iconFull = "fa-heart-crack";
    let iconHalf = "fa-heart-broken";
    if (allTempHP) {
        actionKey = "ND5T.DamagePrompt.ApplyTempHP";
        iconFull = "fa-shield-halved";
        iconHalf = "fa-shield-halved";
    } else if (allHealing) {
        actionKey = "ND5T.DamagePrompt.ApplyHealing";
        iconFull = "fa-heart";
        iconHalf = "fa-heart";
    } else if (Object.keys(damageByType).some(t => CONFIG.DND5E?.healingTypes?.[t])) {
        actionKey = "ND5T.DamagePrompt.ApplyPoints";
    }
    // Resolve the action word from the key (used for suffix-based labels)
    const actionWord = game.i18n.format(actionKey, { amount: "" }).replace(/^Apply\s*/, "").trim();
    return { actionWord, actionKey, iconFull, iconHalf };
}

/**
 * Build the buttons HTML shared between both layouts.
 * @returns {string} HTML string for the buttons.
 */
function _buildButtonsHtml(actor, damagesJson, effectiveDamage, actionWord, actionKey, iconFull, iconHalf, activityType, hasHalfDamage, grazeMode, evasion = false) {
    let buttonsHtml = '';
    if (evasion) {
        // Evasion: half on a failed save, nothing on a successful one
        const failedLabel = game.i18n.format(actionKey, { amount: Math.floor(effectiveDamage / 2) });
        const savedLabel = game.i18n.format(actionKey, { amount: 0 });
        return `
            <button data-action="nd5t-apply-damage"
                    data-actor-uuid="${actor.uuid}"
                    data-damages='${damagesJson}'
                    data-multiplier="0.5">
                <i class="fas ${iconFull}"></i>
                ${failedLabel}${game.i18n.localize("ND5T.Evasion.PromptFailed")}
            </button>
            <button data-action="nd5t-apply-damage"
                    data-actor-uuid="${actor.uuid}"
                    data-damages='${damagesJson}'
                    data-multiplier="0">
                <i class="fas ${iconHalf}"></i>
                ${savedLabel}${game.i18n.localize("ND5T.Evasion.PromptSaved")}
            </button>
        `;
    }
    if (activityType === "save") {
        const fullLabel = game.i18n.format(actionKey, { amount: effectiveDamage });
        const fullSuffix = hasHalfDamage ? game.i18n.localize("ND5T.DamagePrompt.ApplyFullSuffix") : "";
        buttonsHtml = `
            <button data-action="nd5t-apply-damage"
                    data-actor-uuid="${actor.uuid}"
                    data-damages='${damagesJson}'
                    data-multiplier="1">
                <i class="fas ${iconFull}"></i>
                ${fullLabel}${fullSuffix}
            </button>
        `;

        if (hasHalfDamage) {
            const halfEffective = Math.floor(effectiveDamage / 2);
            const halfLabel = game.i18n.format(actionKey, { amount: halfEffective });
            const halfSuffix = game.i18n.localize("ND5T.DamagePrompt.ApplyHalfSuffix");
            buttonsHtml += `
            <button data-action="nd5t-apply-damage"
                    data-actor-uuid="${actor.uuid}"
                    data-damages='${damagesJson}'
                    data-multiplier="0.5">
                <i class="fas ${iconHalf}"></i>
                ${halfLabel}${halfSuffix}
            </button>
            `;
        }
    } else {
        const baseLabel = game.i18n.format(actionKey, { amount: effectiveDamage });
        const grazeSuffix = grazeMode ? game.i18n.localize("ND5T.DamagePrompt.ApplyGrazeSuffix") : "";
        buttonsHtml = `
            <button data-action="nd5t-apply-damage"
                    data-actor-uuid="${actor.uuid}"
                    data-damages='${damagesJson}'
                    data-multiplier="1">
                <i class="fas ${iconFull}"></i>
                ${baseLabel}${grazeSuffix}
            </button>
        `;
    }
    return buttonsHtml;
}

/**
 * Build the classic (text-based) layout body HTML.
 * This preserves the original damage prompt format.
 * @returns {string} HTML string for the card content body.
 */
function _buildClassicLayout(tokenName, attackTotal, isCritical, grazeMode, activityType, sourceItem, isPureHealing, damageByType, traitText) {
    let damageText = _formatDamageBreakdown(damageByType);
    if (isPureHealing) {
        damageText = damageText.replace(/Healing/gi, "Hit Points");
    }

    // Bold the damage breakdown only when no trait modifiers change the value;
    // when traits apply, the effective damage is already bolded in traitText.
    const damageDisplay = traitText ? damageText : `<strong>${damageText}</strong>`;

    // Hit description
    let descriptionHtml = "";
    if (grazeMode) {
        descriptionHtml = game.i18n.format("ND5T.DamagePrompt.Grazed", {
            damage: damageDisplay,
            grazeBadge: game.i18n.localize("ND5T.DamagePrompt.GrazeBadge")
        });
    } else if (activityType === "attack") {
        if (isCritical) {
            descriptionHtml = game.i18n.format("ND5T.DamagePrompt.CriticalHit", {
                attackTotal, damage: damageDisplay,
                critBadge: game.i18n.localize("ND5T.DamagePrompt.CritBadge")
            });
        } else {
            descriptionHtml = game.i18n.format("ND5T.DamagePrompt.HitBy", {
                attackTotal, damage: damageDisplay
            });
        }
    } else if (activityType === "save") {
        descriptionHtml = game.i18n.format("ND5T.DamagePrompt.SavingThrow", {
            damage: damageDisplay
        });
    } else {
        descriptionHtml = _buildGenericDescription(damageDisplay, sourceItem, isPureHealing);
    }

    let html = descriptionHtml;
    if (traitText) {
        html += `<div class="nd5t-trait-info">${traitText}</div>`;
    }
    return html;
}

/**
 * Build the structured (table-based) layout body HTML.
 * Shows a per-type damage breakdown table with raw, modifier, and effective columns.
 * @returns {string} HTML string for the card content body.
 */
function _buildStructuredLayout(isCritical, grazeMode, activityType, sourceItem, details, effectiveDamage) {
    // Header line: hit type badge and detail
    let hitType = "";
    let hitDetail = "";
    let hitTypeClass = "";

    if (grazeMode) {
        hitType = game.i18n.localize("ND5T.DamagePrompt.GrazeBadge");
        hitTypeClass = "nd5t-status-badge nd5t-graze-text";
    } else if (activityType === "attack") {
        if (isCritical) {
            hitType = game.i18n.localize("ND5T.DamagePrompt.CritBadge");
            hitTypeClass = "nd5t-status-badge nd5t-crit-text";
        }
    } else if (activityType === "save") {
        hitDetail = game.i18n.localize("ND5T.DamagePrompt.Structured.SaveDescription");
    } else {
        // Generic / non-attack: show source item if available
        if (sourceItem && sourceItem.parent) {
            hitDetail = `${sourceItem.parent.name} — ${sourceItem.name}`;
        }
    }

    // Build header HTML
    let headerHtml = "";
    if (hitType || hitDetail) {
        headerHtml += `<div class="nd5t-structured-header">`;
        if (hitType) {
            headerHtml += `<span class="${hitTypeClass}">${hitType}</span>`;
            if (hitDetail) {
                headerHtml += ` — <span class="nd5t-hit-detail">${hitDetail}</span>`;
            }
        } else {
            headerHtml += `<span class="nd5t-hit-detail">${hitDetail}</span>`;
        }
        headerHtml += `</div>`;
    }

    // Column headers
    const colType = game.i18n.localize("ND5T.DamagePrompt.Structured.ColType");
    const colRaw = game.i18n.localize("ND5T.DamagePrompt.Structured.ColRaw");
    const colMod = game.i18n.localize("ND5T.DamagePrompt.Structured.ColModifier");
    const colEff = game.i18n.localize("ND5T.DamagePrompt.Structured.ColEffective");
    const totalLabel = game.i18n.localize("ND5T.DamagePrompt.Structured.Total");

    // Determine if we need the full breakdown (raw / modifier / effective)
    // or a simple two-column layout (type / damage)
    const hasModifiers = details.some(d => d.modifier);

    // Build table rows
    let rowsHtml = "";
    for (const d of details) {
        const typeLabel = _localizeType(d.type);
        const icon = _getDamageTypeIconHtml(d.type);
        rowsHtml += `<tr>`;
        rowsHtml += `<td>${icon}&nbsp;${typeLabel}</td>`;
        if (hasModifiers) {
            const modHtml = _getModifierCellHtml(d.modifier);
            rowsHtml += `<td class="nd5t-num-cell">${d.raw}</td>`;
            rowsHtml += `<td class="nd5t-mod-cell ${modHtml.cssClass}">${modHtml.text}</td>`;
            rowsHtml += `<td class="nd5t-num-cell">${d.effective}</td>`;
        } else {
            rowsHtml += `<td class="nd5t-num-cell">${d.raw}</td>`;
        }
        rowsHtml += `</tr>`;
    }

    // Build the table header
    let tableHtml = `<table class="nd5t-damage-table">`;
    tableHtml += `<thead><tr>`;
    tableHtml += `<th>${colType}</th>`;
    if (hasModifiers) {
        tableHtml += `<th class="nd5t-num-cell">${colRaw}</th>`;
        tableHtml += `<th class="nd5t-mod-cell">${colMod}</th>`;
        tableHtml += `<th class="nd5t-num-cell">${colEff}</th>`;
    } else {
        const colDamage = game.i18n.localize("ND5T.DamagePrompt.Structured.ColDamage");
        tableHtml += `<th class="nd5t-num-cell">${colDamage}</th>`;
    }
    tableHtml += `</tr></thead>`;
    tableHtml += `<tbody>${rowsHtml}</tbody>`;

    // Total row (only if multiple types)
    if (details.length > 1) {
        const totalRaw = details.reduce((sum, d) => sum + d.raw, 0);
        tableHtml += `<tfoot><tr class="nd5t-damage-total-row">`;
        tableHtml += `<td>${totalLabel}</td>`;
        if (hasModifiers) {
            tableHtml += `<td class="nd5t-num-cell" colspan="2">${totalRaw}</td>`;
            tableHtml += `<td class="nd5t-num-cell">${effectiveDamage}</td>`;
        } else {
            tableHtml += `<td class="nd5t-num-cell">${totalRaw}</td>`;
        }
        tableHtml += `</tr></tfoot>`;
    }

    tableHtml += `</table>`;

    return headerHtml + tableHtml;
}

/**
 * Build a generic (non-attack, non-save) description for the classic layout.
 * @returns {string} HTML string.
 */
function _buildGenericDescription(damageDisplay, sourceItem, isPureHealing) {
    if (sourceItem && sourceItem.parent) {
        if (isPureHealing) {
            return game.i18n.format("ND5T.DamagePrompt.RecoversHP", {
                damage: damageDisplay,
                sourceName: sourceItem.parent.name,
                itemName: sourceItem.name
            });
        }
        return game.i18n.format("ND5T.DamagePrompt.ReceivesDamage", {
            damage: damageDisplay,
            sourceName: sourceItem.parent.name,
            itemName: sourceItem.name
        });
    }
    if (isPureHealing) {
        return game.i18n.format("ND5T.DamagePrompt.RecoversHPGeneric", {
            damage: damageDisplay
        });
    }
    return game.i18n.format("ND5T.DamagePrompt.ReceivesDamageGeneric", {
        damage: damageDisplay
    });
}

/**
 * Get the display text and CSS class for a modifier cell in the structured table.
 * @param {string} modifier  The modifier annotation (e.g. "immune", "resist", "vuln", "+3", "-3, resist").
 * @returns {{text: string, cssClass: string}}
 */
function _getModifierCellHtml(modifier) {
    if (!modifier) return { text: "—", cssClass: "" };
    if (modifier === "immune") {
        return { text: game.i18n.localize("ND5T.DamagePrompt.Structured.Immune"), cssClass: "nd5t-mod-immune" };
    }
    if (modifier === "resist") {
        return { text: game.i18n.localize("ND5T.DamagePrompt.Structured.Resist"), cssClass: "nd5t-mod-resist" };
    }
    if (modifier === "vuln") {
        return { text: game.i18n.localize("ND5T.DamagePrompt.Structured.Vulnerable"), cssClass: "nd5t-mod-vulnerable" };
    }
    // Combined modifiers (e.g. "-3, resist")
    if (modifier.includes("resist")) {
        return { text: modifier, cssClass: "nd5t-mod-resist" };
    }
    if (modifier.includes("vuln")) {
        return { text: modifier, cssClass: "nd5t-mod-vulnerable" };
    }
    // Flat modifier only
    return { text: modifier, cssClass: "nd5t-mod-flat" };
}


// ── Button handling ──────────────────────────────────────────────────

/**
 * Handle updateChatMessage to sync the "Damage Applied" button state on every client. Foundry V14 re-renders the
 * message after an update as well (a queued render, which replaces this element shortly after), so this keeps the
 * element that is on screen meanwhile and any copy outside the chat log in step.
 *
 * Reads the message's current flag rather than the update data: in V14, `unsetFlag` puts a `ForcedDeletion` operator
 * into the update data, not a `-=damageApplied` key or `null`.
 * @param {ChatMessage} message    The updated message document.
 * @param {object}      updateData The differential update data.
 */
function _onUpdateDamageApplied(message, updateData) {
    if (!foundry.utils.hasProperty(updateData ?? {}, `flags.${MODULE_ID}.damageApplied`)) return;
    const prompt = _getChatMessageElement(message.id)?.querySelector(".nd5t-damage-prompt");
    if (!prompt) return;

    const flagValue = message.getFlag(MODULE_ID, "damageApplied");
    if (flagValue) {
        debug("Player Damage Prompt | updateChatMessage: damageApplied flag set for message", message.id);
        _setPromptStateApplied(message, prompt, flagValue);
    } else {
        debug("Player Damage Prompt | updateChatMessage: damageApplied flag unset for message", message.id);
        _setPromptStateUnapplied(prompt);
    }
}

/**
 * Helper to safely find a chat message element in the DOM.
 */
function _getChatMessageElement(id) {
    return document.querySelector(`.message[data-message-id="${id}"]`)
        ?? document.querySelector(`li[data-message-id="${id}"]`);
}

/**
 * Transition the buttons into the "Applied" state, adding an Undo button.
 */
function _setPromptStateApplied(message, prompt, flagData) {
    const buttons = prompt.querySelectorAll('button[data-action="nd5t-apply-damage"]');
    if (!buttons.length) return;

    // If already in applied state (has undo button), return
    if (prompt.querySelector('.nd5t-undo-btn')) return;

    const appliedText = game.i18n.localize("ND5T.DamagePrompt.Applied");
    const canUndo = flagData && typeof flagData.hp === "number";

    buttons.forEach(button => {
        if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
        button.disabled = true;

        if (button === buttons[0]) {
            button.innerHTML = `<i class="fas fa-check"></i> ${appliedText}`;

            if (canUndo) {
                // Ensure the parent is a horizontal flex container
                button.parentElement.style.display = "flex";
                button.parentElement.style.flexDirection = "row";
                button.parentElement.style.gap = "4px";

                const undoBtn = document.createElement("button");
                undoBtn.className = "nd5t-undo-btn";
                undoBtn.innerHTML = `<i class="fas fa-undo"></i> ${game.i18n.localize("ND5T.DamagePrompt.Undo")}`;
                undoBtn.title = game.i18n.localize("ND5T.DamagePrompt.UndoHint");
                undoBtn.style.flex = "0 0 auto";
                undoBtn.style.width = "auto";
                undoBtn.style.padding = "0 12px";

                undoBtn.addEventListener("click", async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();

                    // Restore the HP only once, however often the button is clicked
                    if (undoBtn.disabled) return;
                    undoBtn.disabled = true;

                    const actor = await fromUuid(flagData.actorUuid);
                    if (actor) {
                        const newHp = Math.max(0, Math.min(actor.system.attributes.hp.max, actor.system.attributes.hp.value + flagData.hp));
                        const newTemp = Math.max(0, actor.system.attributes.hp.temp + flagData.temp);
                        await actor.update({
                            "system.attributes.hp.value": newHp,
                            "system.attributes.hp.temp": newTemp
                        });
                        debug(`Player Damage Prompt | Undo applied | Restored ${flagData.hp} HP and ${flagData.temp} Temp HP`);
                    }

                    _requestUnmarkApplied(message.id);
                });

                button.parentElement.appendChild(undoBtn);
                button.style.flex = "1";
            }
        } else {
            button.style.display = "none";
        }
    });
}

/**
 * Restore the buttons back to their unapplied state.
 */
function _setPromptStateUnapplied(prompt) {
    const buttons = prompt.querySelectorAll('button[data-action="nd5t-apply-damage"]');
    
    buttons.forEach(button => {
        button.disabled = false;
        button.style.display = "";
        button.style.flex = "";
        button.parentElement.style.flexDirection = "";
        if (button.dataset.originalHtml) {
            button.innerHTML = button.dataset.originalHtml;
        }
    });
    
    const undoBtn = prompt.querySelector('.nd5t-undo-btn');
    if (undoBtn) undoBtn.remove();
    delete prompt.dataset.busy;
}

/**
 * Bind a click handler to the "Apply Damage" button inside a rendered
 * chat message.
 * @param {ChatMessage} message
 * @param {HTMLElement}  element
 */
function _bindApplyDamageButton(message, element) {
    const el = element instanceof HTMLElement ? element : element?.[0];
    const prompt = el?.querySelector?.(".nd5t-damage-prompt");
    if (!prompt) return;

    // Prevent double binding if render hooks fire multiple times on the same element
    if (prompt.dataset.bound) return;
    prompt.dataset.bound = "true";

    // Allow individual players to suppress damage prompts (defense-in-depth)
    if (!game.user.isGM && getSetting("suppressDamagePrompt")) {
        if (el) {
            el.style.display = "none";
            el.remove?.();
        }
        return;
    }

    const buttons = prompt.querySelectorAll('button[data-action="nd5t-apply-damage"]');
    if (!buttons.length) return;

    // If damage was already applied (flag set by _markMessageApplied),
    // visually transition the buttons to the disabled + undo state.
    const flagData = message.getFlag(MODULE_ID, "damageApplied");
    if (flagData) {
        _setPromptStateApplied(message, prompt, flagData);
        return;
    }

    buttons.forEach(button => {
        button.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();

            // One application per card: a double-click (or a second button) must not apply the damage again
            if (prompt.dataset.busy || button.disabled) return;
            prompt.dataset.busy = "true";
            const setButtonsDisabled = disabled => buttons.forEach(b => { b.disabled = disabled; });
            const release = () => {
                delete prompt.dataset.busy;
                setButtonsDisabled(false);
            };
            setButtonsDisabled(true);

            const actorUuid = button.dataset.actorUuid;
            const damages = JSON.parse(button.dataset.damages);
            const multiplier = parseFloat(button.dataset.multiplier || "1");

            debug("Player Damage Prompt | Button clicked",
                "| Message ID:", message.id,
                "| Actor UUID:", actorUuid,
                "| Multiplier:", multiplier,
                "| Damages:", damages);

            // Reconstruct property Sets for applyDamage. The multiplier goes to applyDamage, which sums the parts
            // before rounding (rounding each part down lost damage on cards with several damage types).
            for (const d of damages) {
                if (d.properties) d.properties = new Set(d.properties);
            }

            const actor = fromUuidSync(actorUuid);
            if (!actor) {
                debug("Player Damage Prompt | ✗ Could not resolve actor UUID:", actorUuid);
                ui.notifications.warn("ND5T.DamagePrompt.ActorNotFound", { localize: true });
                release();
                return;
            }

            debug(`Player Damage Prompt | Applying damage to ${actor.name}`,
                `| HP before: ${actor.system.attributes.hp.value}/${actor.system.attributes.hp.max}`,
                `| Temp HP: ${actor.system.attributes.hp.temp || 0}`);

            try {
                const hpBefore = actor.system.attributes.hp.value;
                const tempBefore = actor.system.attributes.hp.temp || 0;

                const origMsgId = message.getFlag(MODULE_ID, "originatingMessageId");
                const originatingMessage = origMsgId ? game.messages.get(origMsgId) : message;

                const damageMessage = game.messages.get(message.getFlag(MODULE_ID, "damageMessageId"));
                await actor.applyDamage(damages, {
                    ..._getDamageApplicationOptions(damageMessage),
                    multiplier,
                    originatingMessage: originatingMessage,
                    origin: originatingMessage
                });

                const hpAfter = actor.system.attributes.hp.value;
                const tempAfter = actor.system.attributes.hp.temp || 0;

                debug(`Player Damage Prompt | ✓ Damage applied to ${actor.name}`,
                    `| HP after: ${hpAfter}/${actor.system.attributes.hp.max}`,
                    `| Temp HP: ${tempAfter}`);

                const deltas = {
                    hp: hpBefore - hpAfter,
                    temp: tempBefore - tempAfter,
                    actorUuid: actorUuid
                };

                // Immediately update DOM
                _setPromptStateApplied(message, prompt, deltas);

                // Ask the GM to persist the disabled state in the message content
                _requestMarkApplied(message.id, deltas);
            } catch (err) {
                console.error("Nik's DnD5e Tweaks | Failed to apply damage:", err);
                debug("Player Damage Prompt | ✗ applyDamage failed:", err.message);
                ui.notifications.error("ND5T.DamagePrompt.ApplyFailed", { localize: true });
                release();
            }
        });
    });
}

// ── Socket sync ──────────────────────────────────────────────────────

/**
 * Request that the message be flagged as applied so the button appears
 * disabled on all clients.  If the current user is the GM (message
 * author), set the flag directly; otherwise emit a socket event so
 * the GM's client does it.
 * @param {string} messageId
 * @param {object} deltas
 */
function _requestMarkApplied(messageId, deltas) {
    const msg = game.messages.get(messageId);
    if (!msg) return;
    const authorId = msg.author?.id ?? msg.user?.id;

    if (game.user.id === authorId || game.user.isGM) {
        _markMessageApplied(messageId, deltas);
    } else {
        debug("Player Damage Prompt | Emitting socket to mark message applied:", messageId);
        _emitToFlagWriter({ type: "damagePromptApplied", messageId, deltas }, authorId);
    }
}

/**
 * Send a flag request to the client that writes it: the active GM, else the prompt's author (the handler accepts
 * either, see onSocketMessage).
 * @param {object} data
 * @param {string} authorId
 */
function _emitToFlagWriter(data, authorId) {
    if (game.users.activeGM) emitToActiveGM(data);
    else if (game.users.get(authorId)?.active) emitSocket(data, { to: authorId });
    else ui.notifications?.warn("ND5T.NoGMConnected", { localize: true });
}

/**
 * Handle a request to unset the "damageApplied" flag on a chat message.
 */
function _requestUnmarkApplied(messageId) {
    const msg = game.messages.get(messageId);
    if (!msg) return;
    const authorId = msg.author?.id ?? msg.user?.id;

    if (game.user.id === authorId || game.user.isGM) {
        _unmarkMessageApplied(messageId);
    } else {
        debug("Player Damage Prompt | Emitting socket to unmark message applied:", messageId);
        _emitToFlagWriter({ type: "damagePromptUnapplied", messageId }, authorId);
    }
}

/**
 * Whether a damage prompt's Apply buttons are for this actor.
 * @param {ChatMessage} message
 * @param {string} actorUuid
 * @returns {boolean}
 */
function _promptNamesActor(message, actorUuid) {
    if (!actorUuid || (typeof actorUuid !== "string")) return false;
    const template = document.createElement("template");
    template.innerHTML = message.content ?? "";
    return Array.from(template.content.querySelectorAll('button[data-action="nd5t-apply-damage"]'))
        .some(button => button.dataset.actorUuid === actorUuid);
}

/**
 * Whether a socket sender is a GM or owns the actor.
 * @param {string} senderId  From the server, not the payload.
 * @param {string} actorUuid
 * @returns {boolean}
 */
function _senderOwns(senderId, actorUuid) {
    const sender = game.users.get(senderId);
    if (!sender) return false;
    if (sender.isGM) return true;
    const doc = actorUuid ? fromUuidSync(actorUuid, { strict: false }) : null;
    const actor = doc?.actor ?? doc;
    return (actor instanceof Actor) && actor.testUserPermission(sender, "OWNER");
}

/**
 * Handle incoming socket messages for this module.
 * Registered with the socket router (see the end of this file).
 * @param {object} data  The socket payload.
 */
function onSocketMessage(data, senderId) {
    if (data?.type === "damagePromptApplied") {
        const msg = game.messages.get(data.messageId);
        if (!msg) return;
        // The sender (from the server) must own the creature the prompt is for, and the undo data must name it
        const actorUuid = data.deltas?.actorUuid;
        if (!_promptNamesActor(msg, actorUuid) || !_senderOwns(senderId, actorUuid)) return;
        if (!Number.isFinite(data.deltas.hp) || !Number.isFinite(data.deltas.temp)) return;
        const authorId = msg.author?.id ?? msg.user?.id;
        const activeGM = game.users.activeGM;
        if (activeGM) {
            if (!activeGM.isSelf) return;
        } else if (game.user.id !== authorId && !game.user.isGM) {
            return;
        }

        debug("Player Damage Prompt | Socket received: damagePromptApplied for message", data.messageId);
        _markMessageApplied(data.messageId, data.deltas);
        return;
    }

    if (data?.type === "damagePromptUnapplied") {
        const msg = game.messages.get(data.messageId);
        if (!msg) return;
        if (!_senderOwns(senderId, msg.getFlag(MODULE_ID, "damageApplied")?.actorUuid)) return;
        const authorId = msg.author?.id ?? msg.user?.id;
        const activeGM = game.users.activeGM;
        if (activeGM) {
            if (!activeGM.isSelf) return;
        } else if (game.user.id !== authorId && !game.user.isGM) {
            return;
        }

        debug("Player Damage Prompt | Socket received: damagePromptUnapplied for message", data.messageId);
        _unmarkMessageApplied(data.messageId);
    }
}

/**
 * Mark a damage prompt chat message as applied by setting a flag.
 * The flag is read by `_bindApplyDamageButton` during the subsequent
 * re-render to disable the button in the DOM.  We use a flag rather
 * than persisting the `disabled` HTML attribute in the message content
 * because Foundry's HTML sanitiser strips `disabled` during rendering.
 *
 * Must be called on the GM's client (the message author).
 * @param {string} messageId
 * @param {object} deltas - The HP/TempHP deltas and actor UUID for undo.
 */
async function _markMessageApplied(messageId, deltas) {
    const message = game.messages.get(messageId);
    if (!message) {
        debug("Player Damage Prompt | ✗ Could not find message to mark applied:", messageId);
        return;
    }

    // Check if already marked
    if (message.getFlag(MODULE_ID, "damageApplied")) {
        debug("Player Damage Prompt | Button already marked as applied in message", messageId);
        return;
    }

    const flagData = deltas || true;
    await message.setFlag(MODULE_ID, "damageApplied", flagData);
    debug("Player Damage Prompt | ✓ Message flagged as damage applied:", messageId);
}

/**
 * Server/GM-side handler to unset the "damageApplied" flag on a message.
 * @param {string} messageId 
 */
async function _unmarkMessageApplied(messageId) {
    const message = game.messages.get(messageId);
    if (!message) return;

    if (!message.getFlag(MODULE_ID, "damageApplied")) return;

    await message.unsetFlag(MODULE_ID, "damageApplied");
    // The damage may have been rerolled while the prompt was applied
    await _rebuildPrompts(game.messages.get(message.getFlag(MODULE_ID, "damageMessageId")) ?? null, [message]);
    debug("Player Damage Prompt | ✓ Message flagged as damage unapplied:", messageId);
}

registerSocketHandlers("Player Damage Prompt", ["damagePromptApplied", "damagePromptUnapplied"], onSocketMessage);
