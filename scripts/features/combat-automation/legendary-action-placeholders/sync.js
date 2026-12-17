/**
 * Legendary Action Placeholders: Creating and updating the placeholder combatants.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug } from "../../../context.js";
import { DEFAULT_ICON, PLACEHOLDER_OFFSET, TIE_BREAKER_STEP, canActAfter, _coreGroup, getPlaceholderFollowed, getPlacementMode, groupCreatures, invalidateLegendaryCache, isPlaceholder, isPlaceholderSecret } from "./placement.js";
import { isLegendaryPlaceholderTurn } from "./turns.js";
import { isLegendaryCombatant } from "./uses.js";

/**
 * Handle ActiveEffect changes (creation, deletion, or enabled/disabled toggles) on combatants
 * to ensure status changes (e.g. "dead") immediately reflect on placeholder turn markers.
 * @param {ActiveEffect} effect
 * @param {object} [changed=null]
 */
export function handleActiveEffectChange(effect, changed = null) {
    const rawTarget = effect.target ?? effect.parent;
    const actor = rawTarget instanceof Actor ? rawTarget : (rawTarget?.parent instanceof Actor ? rawTarget.parent : null);
    if (!(actor instanceof Actor)) return;

    const defeatedId = CONFIG.specialStatusEffects?.DEFEATED || "defeated";
    const isDefeatedOrDead = effect.statuses?.has("dead")
        || effect.statuses?.has(defeatedId)
        || effect.statuses?.has("defeated")
        || (changed && ("disabled" in changed || "statuses" in changed));
    if (!isDefeatedOrDead) return;

    for (const combat of game.combats ?? []) {
        if (combat.isView && isLegendaryPlaceholderTurn(combat)) {
            if (combat.combatants?.some(c => c.actorId === actor.id || c.actor === actor || c.actor?.id === actor.id)) {
                combat._updateTurnMarkers();
            }
        }
    }
}

/** Pending placeholder syncs, by combat id. */
const _pendingSyncs = new Map();

/** Combats whose placeholders are being synced right now, by id. */
const _runningSyncs = new Set();

/** Combats whose start placeholders this client is creating right now, by id. */
export const startingCombats = new Set();

/**
 * Queue a placeholder sync for a started combat (on the active GM), once for several changes in a row.
 * @param {Combat} [combat]
 */
export function queuePlaceholderSync(combat) {
    if (!combat?.started || !game.users.activeGM?.isSelf) return;
    if (!getSetting("enableLegendaryActionPlaceholders")) return;
    clearTimeout(_pendingSyncs.get(combat.id));
    _pendingSyncs.set(combat.id, setTimeout(() => {
        _pendingSyncs.delete(combat.id);
        if (_runningSyncs.has(combat.id) || startingCombats.has(combat.id)) {
            queuePlaceholderSync(combat);
            return;
        }
        _runningSyncs.add(combat.id);
        _syncPlaceholders(combat)
            .then(() => _syncPlaceholderVisibility(combat))
            .catch(err => console.error(`${MODULE_ID} | Failed to add legendary action placeholders:`, err))
            .finally(() => _runningSyncs.delete(combat.id));
    }, 250));
}

/** Pending placeholder clean-ups, by combat id: several creatures removed at once are handled together. */
const _pendingCleanUps = new Map();

/**
 * Queue a placeholder clean-up after creatures were removed from a combat (active GM). See `_cleanUpPlaceholders`.
 * @param {Combat} [combat]
 */
export function queuePlaceholderCleanUp(combat) {
    if (!combat || !game.users.activeGM?.isSelf || !getSetting("enableLegendaryActionPlaceholders")) return;
    clearTimeout(_pendingCleanUps.get(combat.id));
    _pendingCleanUps.set(combat.id, setTimeout(() => {
        _pendingCleanUps.delete(combat.id);
        _cleanUpPlaceholders(combat)
            .catch(err => console.error(`${MODULE_ID} | Failed to remove legendary action placeholders:`, err));
    }, 100));
}

/**
 * Remove the placeholders that removed creatures left without a purpose:
 * - every placeholder, when no legendary creature is left in the combat;
 * - otherwise all but the first of placeholders that now follow each other directly in turn order (the first one
 *   follows the creature still before it). Turn order wraps: placeholders at the top of the order count as following
 *   one at the bottom.
 * Defeated legendary creatures still in the combat count: removing them is what ends their placeholders.
 * @param {Combat} combat
 * @returns {Promise<void>}
 */
async function _cleanUpPlaceholders(combat) {
    if (combat.destroyed || !game.combats?.has(combat.id) || !game.users.activeGM?.isSelf) return;
    invalidateLegendaryCache(combat);
    const turns = combat.combatants.contents.sort(combat._sortCombatants);
    const placeholders = turns.filter(c => isPlaceholder(c));
    if (!placeholders.length) return;

    let remove;
    if (!turns.some(c => !isPlaceholder(c) && isLegendaryCombatant(c))) remove = placeholders;
    else {
        remove = turns.filter((c, i) => isPlaceholder(c) && (i > 0) && isPlaceholder(turns[i - 1]));
        // Wrapping around: placeholders at the top directly follow one at the bottom
        if (isPlaceholder(turns.at(-1))) {
            for (const c of turns) {
                if (!isPlaceholder(c)) break;
                if (c !== turns.at(-1) && !remove.includes(c)) remove.push(c);
            }
        }
        // Never all of them: with only placeholders left there is nothing to follow anyway
        if (remove.length === placeholders.length) remove = remove.slice(1);
    }
    const ids = remove.map(c => c.id).filter(id => combat.combatants.has(id));
    if (!ids.length) return;
    debug(`Legendary Action Placeholders | Removing ${ids.length} placeholders from combat ${combat.id} after creatures left it.`);
    await combat.deleteEmbeddedDocuments("Combatant", ids, { nd5tPlaceholderSync: true });
}

/**
 * Add the placeholders a started combat is missing, e.g. after a legendary creature (or any creature after whose turn
 * one may act) joined it. See "Later additions" in the header.
 * @param {Combat} combat
 * @returns {Promise<void>}
 */
async function _syncPlaceholders(combat) {
    if (!combat?.started || combat.destroyed || !game.combats?.has(combat.id)) return;
    if (!getSetting("enableLegendaryActionPlaceholders")) return;
    invalidateLegendaryCache(combat);
    const turns = combat.turns ?? [];
    const legendary = turns.filter(c => !isPlaceholder(c) && isLegendaryCombatant(c));
    if (!legendary.length) return;
    const mode = getPlacementMode();

    // Groups acting together; placeholders and creatures without initiative split them
    const groups = [];
    let run = [];
    const flush = () => {
        if (run.length) groups.push(...groupCreatures(run));
        run = [];
    };
    for (const c of turns) {
        if (isPlaceholder(c) || !Number.isNumeric(c.initiative)) flush();
        else run.push(c);
    }
    flush();

    // Initiatives after the pending tie breakers. A core combatant group's members share the group's initiative
    const groupUpdates = new Map();
    const combatantUpdates = new Map();
    const initiativeOf = c => {
        const group = _coreGroup(c);
        if (group && groupUpdates.has(group.id)) return groupUpdates.get(group.id);
        return combatantUpdates.get(c.id) ?? c.initiative;
    };
    const lower = (c, value) => {
        const group = _coreGroup(c);
        if (group) groupUpdates.set(group.id, value);
        else combatantUpdates.set(c.id, value);
    };

    const flagUpdates = [];
    const placements = [];
    for (const group of groups) {
        if (!legendary.some(l => group.some(c => canActAfter(l, c, mode)))) continue;
        const last = group.at(-1);
        const index = turns.indexOf(last);
        // Already acted this round: inserting before the current turn would move it. Added at the next round
        if (index < (combat.turn ?? 0)) continue;
        const next = turns[index + 1];

        // Already followed by a placeholder: it covers new members of the group too
        if (isPlaceholder(next)) {
            const ids = next.flags?.[MODULE_ID]?.afterCombatantIds ?? [];
            if (group.some(c => !ids.includes(c.id))) {
                flagUpdates.push({
                    _id: next.id,
                    [`flags.${MODULE_ID}.afterCombatantId`]: last.id,
                    [`flags.${MODULE_ID}.afterCombatantIds`]: group.map(c => c.id)
                });
            }
            continue;
        }

        const initiative = Number((initiativeOf(last) - PLACEHOLDER_OFFSET).toFixed(5));
        // Lower the creatures right behind that would tie with the new placeholder (each below the one before it)
        let floor = initiative;
        const loweredGroups = new Set();
        for (let i = index + 1; i < turns.length; i++) {
            const c = turns[i];
            // Members of one core group share its initiative: the group is lowered once
            const coreGroup = _coreGroup(c);
            if (coreGroup && loweredGroups.has(coreGroup.id)) continue;
            const current = initiativeOf(c);
            if (!Number.isNumeric(current) || (current < floor)) break;
            lower(c, Number((current - TIE_BREAKER_STEP).toFixed(5)));
            if (coreGroup) loweredGroups.add(coreGroup.id);
            floor = initiativeOf(c);
        }
        placements.push({ group, last, initiative });
    }

    if (!flagUpdates.length && !placements.length) return;
    if (!game.combats?.has(combat.id)) return;
    const syncOptions = { nd5tPlaceholderSync: true, turnEvents: false };

    if (flagUpdates.length) await combat.updateEmbeddedDocuments("Combatant", flagUpdates, syncOptions);
    if (groupUpdates.size) {
        await combat.updateEmbeddedDocuments("CombatantGroup",
            Array.from(groupUpdates, ([_id, initiative]) => ({ _id, initiative })), syncOptions);
    }
    if (combatantUpdates.size) {
        // Lowering keeps the turn order, so the current turn stays where it is
        await combat.updateEmbeddedDocuments("Combatant",
            Array.from(combatantUpdates, ([_id, initiative]) => ({ _id, initiative })), syncOptions);
    }
    if (!placements.length) return;

    const img = await resolveIcon(getSetting("legendaryActionPlaceholderIcon"));
    const showToPlayers = getSetting("showLegendaryActionPlaceholders");
    const newCombatants = placements.map(({ group, last, initiative }) => ({
        name: game.i18n.localize("ND5T.LegendaryActionPlaceholder") || "Legendary Action Placeholder",
        hidden: !showToPlayers || isPlaceholderSecret(group, legendary, mode),
        img,
        initiative,
        flags: {
            [MODULE_ID]: {
                isLegendaryPlaceholder: true,
                afterCombatantId: last.id,
                afterCombatantIds: group.map(c => c.id)
            }
        }
    }));

    // All after the current turn, so its index stays the same
    debug(`Legendary Action Placeholders | Adding ${newCombatants.length} placeholders to combat ${combat.id} after it started.`);
    await combat.createEmbeddedDocuments("Combatant", newCombatants, syncOptions);
}

/**
 * Hide or reveal existing placeholders to match their creatures (see `isPlaceholderSecret`), e.g. after a hidden
 * legendary creature joined or a creature was hidden or revealed. Only with "Show Placeholders to Players" on:
 * with it off every placeholder starts hidden, and one the GM revealed by hand stays revealed.
 * @param {Combat} combat
 * @returns {Promise<void>}
 */
async function _syncPlaceholderVisibility(combat) {
    if (!combat?.started || combat.destroyed || !game.combats?.has(combat.id)) return;
    if (!getSetting("showLegendaryActionPlaceholders")) return;
    const legendary = (combat.turns ?? []).filter(c => !isPlaceholder(c) && isLegendaryCombatant(c));
    if (!legendary.length) return;
    const mode = getPlacementMode();
    const updates = [];
    for (const placeholder of combat.combatants) {
        if (!isPlaceholder(placeholder)) continue;
        const hidden = isPlaceholderSecret(getPlaceholderFollowed(combat, placeholder), legendary, mode);
        if (hidden !== placeholder.hidden) updates.push({ _id: placeholder.id, hidden });
    }
    if (!updates.length) return;
    debug(`Legendary Action Placeholders | Changing the visibility of ${updates.length} placeholders in combat ${combat.id}.`);
    await combat.updateEmbeddedDocuments("Combatant", updates, { nd5tPlaceholderSync: true, turnEvents: false });
}

/**
 * Preloads an image path using HTMLImageElement to test whether it can be loaded.
 * @param {string} src
 * @returns {Promise<boolean>}
 */
function _canLoadImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = src;
    });
}

/**
 * Validate that an icon path exists and can be rendered by the browser.
 * Falls back to DEFAULT_ICON for any error (404, 403, CORS, network failure, or corrupt/invalid image file).
 * @param {string} path
 * @returns {Promise<string>}
 */
export async function resolveIcon(path) {
    if (!path || typeof path !== "string") return DEFAULT_ICON;
    const trimmed = path.trim();
    if (!trimmed || trimmed === DEFAULT_ICON) return DEFAULT_ICON;

    try {
        const canLoad = await _canLoadImage(trimmed);
        if (canLoad) return trimmed;
    } catch (err) {
        debug(`Legendary Action Placeholders | Custom icon "${trimmed}" failed validation:`, err);
    }

    debug(`Legendary Action Placeholders | Custom icon "${trimmed}" could not be loaded. Falling back to default icon.`);
    return DEFAULT_ICON;
}
