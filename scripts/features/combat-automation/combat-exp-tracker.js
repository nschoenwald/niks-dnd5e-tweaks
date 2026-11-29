/**
 * Feature: Combat Experience Tracker
 * Description: Tracks hostile NPCs involved in combat encounters and whispers an XP tally to the GM upon encounter conclusion with an even distribution button.
 *
 * @introduced v14.10.0
 * @updated v14.118.1 (Tracks the combat when any GM starts it, not only the active GM)
 * @updated v14.121.1 (Distribute XP works only once, also on a double-click)
 */
import { MODULE_ID, getSetting, debug } from "../../context.js";

/**
 * Combat Experience Tracker
 *
 * When a combat starts, snapshots all hostile NPC combatants and all player
 * character combatants.  Combatants added mid-combat are also tracked.
 *
 * When the combat ends (is deleted), whispers a summary chat message to the
 * GM listing every hostile NPC with its XP value, the total XP, the per-PC
 * share (rounded down), and a one-click "Distribute XP" button.
 *
 * All tracking state is persisted to the Combat document via flags, so the
 * feature survives mid-combat browser reloads.
 *
 * The feature is gated by the `enableCombatExpTracker` setting.
 */

// ── Flag key ─────────────────────────────────────────────────────────

const FLAG_KEY = "xpTracker";

// ── Initialisation ───────────────────────────────────────────────────

/**
 * Register hooks for the Combat Experience Tracker feature.
 * Called once during the "setup" phase from main.js.
 */
export function initCombatExpTracker() {
    Hooks.on("combatStart", _onCombatStart);
    Hooks.on("createCombatant", _onCreateCombatant);
    Hooks.on("deleteCombat", _onDeleteCombat);

    Hooks.on("renderChatMessageHTML", (message, html) => {
        _bindDistributeButton(message, html);
    });

    debug("Combat Exp Tracker | Initialized");
}

// ── Flag helpers ─────────────────────────────────────────────────────

/**
 * Read the xpTracker flag from a combat document.
 * @param {Combat} combat
 * @returns {{ npcs: Object<string, {name: string, xp: number}>, pcs: Object<string, {name: string}> } | undefined}
 */
function _getFlag(combat) {
    return combat.getFlag(MODULE_ID, FLAG_KEY);
}

/**
 * Write the xpTracker flag to a combat document.
 * @param {Combat} combat
 * @param {Object} data   { npcs: {...}, pcs: {...} }
 */
async function _setFlag(combat, data) {
    await combat.setFlag(MODULE_ID, FLAG_KEY, data);
}

// ── Combat lifecycle hooks ───────────────────────────────────────────

/**
 * Snapshot all combatants at the start of combat.
 * @param {Combat} combat    The combat that just started.
 */
async function _onCombatStart(combat) {
    try {
        // combatStart only runs on the client that started the combat (Combat#startCombat), which isn't
        // necessarily the active GM, so any GM records the snapshot here
        if (!game.user.isGM) return;
        if (!getSetting("enableCombatExpTracker")) return;

        const npcs = {};
        const pcs = {};

        for (const combatant of combat.combatants) {
            _classifyCombatant(combatant, npcs, pcs);
        }

        // Defer flag write to the next microtask tick after combat.startCombat() completes.
        // In Foundry VTT core, combatStart fires BEFORE started: true is committed to the database.
        // Writing a flag synchronously inside combatStart triggers an updateCombat event
        // while combat.started is still false, causing third-party modules (like Calendaria)
        // to misidentify combat as unstarted and clear their internal state.
        queueMicrotask(async () => {
            try {
                await _setFlag(combat, { npcs, pcs });
                debug("Combat Exp Tracker | Combat started — tracked",
                    Object.keys(npcs).length, "hostile NPC(s) and",
                    Object.keys(pcs).length, "PC(s)");
            } catch (err) {
                console.error(`Nik's DnD5e Tweaks | Failed writing XP tracker flag:`, err);
            }
        });
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Error in _onCombatStart for Combat Exp Tracker:`, err);
    }
}

/**
 * Track a combatant added mid-combat.
 * @param {Combatant} combatant   The newly created combatant.
 */
async function _onCreateCombatant(combatant) {
    try {
        if (!game.users.activeGM?.isSelf) return;
        if (!getSetting("enableCombatExpTracker")) return;

        const combat = combatant.combat;
        if (!combat) return;

        const flag = _getFlag(combat);
        if (!flag) return; // No tracker running on this combat

        const newNpcs = {};
        const newPcs = {};

        _classifyCombatant(combatant, newNpcs, newPcs);

        const updates = {};
        for (const [k, v] of Object.entries(newNpcs)) {
            updates[`flags.${MODULE_ID}.${FLAG_KEY}.npcs.${k}`] = v;
        }
        for (const [k, v] of Object.entries(newPcs)) {
            updates[`flags.${MODULE_ID}.${FLAG_KEY}.pcs.${k}`] = v;
        }

        if (Object.keys(updates).length > 0) {
            await combat.update(updates);
        }

        debug("Combat Exp Tracker | Combatant added mid-combat:",
            combatant.actor?.name ?? "(unknown)");
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Error in _onCreateCombatant for Combat Exp Tracker:`, err);
    }
}

/**
 * When a combat is deleted (ended), post the XP summary.
 * @param {Combat} combat    The combat that was just deleted.
 */
async function _onDeleteCombat(combat) {
    try {
        if (!game.users.activeGM?.isSelf) return;
        if (!getSetting("enableCombatExpTracker")) return;

        const flag = _getFlag(combat);
        if (!flag) return; // No tracker was running on this combat

        debug("Combat Exp Tracker | Combat ended — building XP summary");

        const npcs = flag.npcs ?? {};
        const pcs = flag.pcs ?? {};
        const npcCount = Object.keys(npcs).length;
        const pcCount = Object.keys(pcs).length;

        // Only post if there are both NPCs and PCs
        if (npcCount === 0 || pcCount === 0) {
            debug("Combat Exp Tracker | Skipping summary: no hostile NPCs or no PCs tracked");
            return;
        }

        // Defer posting the XP summary chat card so ChatMessage.create runs AFTER
        // the deleteCombat hook stack completes on all modules.
        setTimeout(() => {
            _sendExpSummary(npcs, pcs).catch(err => {
                console.error(`Nik's DnD5e Tweaks | Failed to send XP summary:`, err);
            });
        }, 50);
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Error in _onDeleteCombat for Combat Exp Tracker:`, err);
    }
}

// ── Combatant classification ─────────────────────────────────────────

/**
 * Classify a combatant and add it to the appropriate tracking object.
 * - Hostile NPCs (disposition HOSTILE, actor type "npc") → npcs
 * - Player characters (actor type "character") → pcs
 *
 * NPCs are keyed by `combatant.id` so that each individual combatant
 * (even multiple unlinked tokens of the same base actor) is counted
 * separately for XP.  PCs are keyed by `actor.uuid` so that the same
 * player character is only counted once even with multiple tokens.
 * @param {Combatant} combatant
 * @param {Object<string, {name: string, xp: number}>} npcs   Mutated in-place
 * @param {Object<string, {name: string}>}              pcs    Mutated in-place
 */
function _classifyCombatant(combatant, npcs, pcs) {
    const actor = combatant.actor;
    if (!actor) return;

    if (actor.type === "character") {
        const key = combatant.id;
        if (!pcs[key]) {
            pcs[key] = { name: actor.name, uuid: actor.uuid };
            debug("Combat Exp Tracker |   PC:", actor.name, `(${actor.uuid})`);
        }
    } else if (actor.type === "npc") {
        // Check disposition — only track hostile NPCs
        const disposition = combatant.token?.disposition
            ?? actor.prototypeToken?.disposition
            ?? CONST.TOKEN_DISPOSITIONS.HOSTILE;

        if (disposition === CONST.TOKEN_DISPOSITIONS.HOSTILE) {
            // Key by combatant ID so unlinked tokens (which share the
            // same base actor UUID) are each counted individually.
            const key = combatant.id;
            if (!npcs[key]) {
                const xp = actor.system.details?.xp?.value ?? 0;
                npcs[key] = { name: actor.name, xp };
                debug("Combat Exp Tracker |   Hostile NPC:", actor.name,
                    `| XP: ${xp}`, `(combatant ${key})`);
            }
        }
    }
}

// ── XP summary message ──────────────────────────────────────────────

/**
 * Build and send the GM-whispered XP summary chat message.
 * @param {Object<string, {name: string, xp: number}>} npcs
 * @param {Object<string, {name: string}>}              pcs
 */
async function _sendExpSummary(npcs, pcs) {
    const npcEntries = Object.values(npcs);
    
    // Deduplicate PCs by UUID in case multiple combatants reference the same actor
    const uniquePcs = {};
    for (const pc of Object.values(pcs)) {
        if (pc.uuid) uniquePcs[pc.uuid] = pc;
    }
    const pcEntries = Object.entries(uniquePcs);

    const totalXP = npcEntries.reduce((sum, npc) => sum + npc.xp, 0);
    const pcCount = pcEntries.length;
    const perPC = Math.floor(totalXP / pcCount);

    // HTML-escape helper (with fallback for pre-V12 compatibility)
    const esc = (str) => foundry.utils.escapeHTML?.(str) ?? str;

    const loc = (key, data) => data ? game.i18n.format(`ND5T.CombatExpTracker.${key}`, data) : game.i18n.localize(`ND5T.CombatExpTracker.${key}`);
    const shareMathKey = pcCount === 1 ? "Summary.ShareMathSingle" : "Summary.ShareMathPlural";
    const participatingKey = pcCount === 1 ? "Summary.ParticipatingSingle" : "Summary.ParticipatingPlural";

    // Build NPC table rows
    const npcRows = npcEntries
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(npc => `
            <tr>
                <td>${esc(npc.name)}</td>
                <td class="nd5t-exp-xp-cell">${npc.xp.toLocaleString()} ${loc("Summary.XP")}</td>
            </tr>
        `).join("");

    // Build PC list
    const pcList = pcEntries
        .map(([, pc]) => pc)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(pc => `<li>${esc(pc.name)}</li>`)
        .join("");

    // Serialise PC UUIDs for the button
    const pcUuids = JSON.stringify(pcEntries.map(([uuid]) => uuid));

    const content = `
        <div class="dnd5e chat-card nd5t-exp-summary">
            <header class="card-header flexrow">
                <h3>${loc("Summary.Header")}</h3>
            </header>
            <div class="card-content">
                <table class="nd5t-exp-table">
                    <thead>
                        <tr>
                            <th>${loc("Summary.Creature")}</th>
                            <th class="nd5t-exp-xp-cell">${loc("Summary.XP")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${npcRows}
                    </tbody>
                    <tfoot>
                        <tr class="nd5t-exp-total-row">
                            <td><strong>${loc("Summary.Total")}</strong></td>
                            <td class="nd5t-exp-xp-cell"><strong>${totalXP.toLocaleString()} ${loc("Summary.XP")}</strong></td>
                        </tr>
                    </tfoot>
                </table>
                <p class="nd5t-exp-share">
                    ${loc("Summary.ShareEach", { xp: perPC.toLocaleString() })}
                    ${loc(shareMathKey, { totalXP: totalXP.toLocaleString(), count: pcCount })}
                </p>
                <details class="nd5t-exp-pc-details">
                    <summary>${loc(participatingKey, { count: pcCount })}</summary>
                    <ul class="nd5t-exp-pc-list">${pcList}</ul>
                </details>
            </div>
            <div class="card-buttons">
                <button data-action="nd5t-distribute-xp"
                        data-xp-per-pc="${perPC}"
                        data-pc-uuids='${pcUuids.replace(/'/g, "&#39;")}'>
                    <i class="fas fa-gift"></i>
                    ${loc("Button.Distribute", { xp: perPC.toLocaleString() })}
                </button>
            </div>
        </div>
    `;

    const gmUsers = game.users.filter(u => u.isGM).map(u => u.id);

    await ChatMessage.create({
        content,
        whisper: gmUsers,
        speaker: { alias: loc("SpeakerAlias") }
    });

    debug("Combat Exp Tracker | Summary posted:",
        totalXP, "total XP,", perPC, "per PC,", pcCount, "PCs");
}

// ── Button handling ──────────────────────────────────────────────────

/**
 * Bind a click handler to the "Distribute XP" button inside a rendered
 * chat message.
 * @param {ChatMessage} message
 * @param {HTMLElement}  element
 */
function _bindDistributeButton(message, element) {
    const summary = element.querySelector(".nd5t-exp-summary");
    if (!summary) return;

    const button = summary.querySelector('button[data-action="nd5t-distribute-xp"]');
    if (!button || button.disabled) return;

    button.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();

        // Only GMs should be able to distribute XP
        if (!game.user.isGM) return;

        // Once: disabled before the first update, so a double-click can't award the XP twice
        if (button.disabled) return;
        button.disabled = true;

        const xpPerPC = parseInt(button.dataset.xpPerPc, 10);
        const pcUuids = JSON.parse(button.dataset.pcUuids);

        debug("Combat Exp Tracker | Distribute button clicked",
            "| XP per PC:", xpPerPC,
            "| PCs:", pcUuids.length);

        let successCount = 0;
        for (const uuid of pcUuids) {
            const actor = fromUuidSync(uuid);
            if (!actor) {
                debug("Combat Exp Tracker | ✗ Could not resolve actor:", uuid);
                continue;
            }

            const currentXP = actor.system.details?.xp?.value ?? 0;
            const newXP = currentXP + xpPerPC;

            debug(`Combat Exp Tracker |   ${actor.name}: ${currentXP} → ${newXP} XP`);

            try {
                await actor.update({ "system.details.xp.value": newXP });
                successCount++;
            } catch (err) {
                console.error(`Nik's DnD5e Tweaks | Failed to update XP for ${actor.name}:`, err);
            }
        }

        // Disable the button
        button.disabled = true;
        const buttonText = game.i18n.localize("ND5T.CombatExpTracker.Button.Distributed");
        button.innerHTML = `<i class="fas fa-check"></i> ${buttonText}`;

        // Persist the disabled state in the message content
        _markMessageDistributed(message.id);

        const notifKey = successCount === 1 ? "Notification.DistributedSingle" : "Notification.DistributedPlural";
        const notifMsg = game.i18n.format(`ND5T.CombatExpTracker.${notifKey}`, { xp: xpPerPC.toLocaleString(), count: successCount });
        ui.notifications.info(notifMsg);
    });
}

/**
 * Update the chat message content to persist the "distributed" button state.
 * @param {string} messageId
 */
async function _markMessageDistributed(messageId) {
    const message = game.messages.get(messageId);
    if (!message) return;

    const buttonText = game.i18n.localize("ND5T.CombatExpTracker.Button.Distributed");
    const updatedContent = message.content.replace(
        /<button\s+data-action="nd5t-distribute-xp"[\s\S]*?<\/button>/,
        `<button data-action="nd5t-distribute-xp" disabled><i class="fas fa-check"></i> ${buttonText}</button>`
    );

    if (updatedContent === message.content) return;

    await message.update({ content: updatedContent });
    debug("Combat Exp Tracker | ✓ Message content updated with disabled button:", messageId);
}
