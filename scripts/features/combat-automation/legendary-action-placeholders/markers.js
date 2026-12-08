/**
 * Legendary Action Placeholders: Turn markers on legendary creatures during placeholder turns, and the Combat patches.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { patchMethod } from "../../../utils/patch-helper.js";
import { getPlaceholderLegendaryCombatants } from "./placement.js";
import { handleNextTurn, handlePreviousTurn, isLegendaryPlaceholderTurn } from "./turns.js";
import { getCombatantRemainingLegendaryActions } from "./uses.js";

/**
 * Helper to collect all scene Tokens corresponding to combatants with remaining legendary actions.
 * @param {Combat} combat
 * @returns {Set<Token>}
 */
function _getLegendaryTokensWithRemainingActions(combat) {
    const tokens = new Set();
    if (!combat?.combatants?.size) return tokens;

    for (const combatant of getPlaceholderLegendaryCombatants(combat, combat.combatant)) {
        if (combatant.sceneId && canvas.scene?.id && combatant.sceneId !== canvas.scene.id) continue;
        if ((combatant.hidden || combatant.token?.hidden) && !game.user.isGM) continue;
        if (getCombatantRemainingLegendaryActions(combatant) > 0) {
            const token = canvas.tokens?.get(combatant.tokenId) ?? combatant.token?._object;
            if (token) tokens.add(token);
        }
    }

    return tokens;
}

/**
 * Check if a token is eligible to display the turn marker during a legendary action placeholder turn.
 * @param {Token} token
 * @param {Combat} [combat]
 * @returns {boolean}
 */
function _isTokenEligibleForPlaceholderTurnMarker(token, combat) {
    if (!token || !combat?.combatants?.size) return false;
    const sceneId = canvas.scene?.id ?? token.document?.parent?.id;
    for (const combatant of getPlaceholderLegendaryCombatants(combat, combat.combatant)) {
        if (combatant.sceneId && sceneId && combatant.sceneId !== sceneId) continue;
        if ((combatant.hidden || combatant.token?.hidden) && !game.user.isGM) continue;
        if (combatant.tokenId === token.id) {
            if (getCombatantRemainingLegendaryActions(combatant) > 0) return true;
        }
    }
    return false;
}

/**
 * Handle Combat#_updateTurnMarkers: when a placeholder turn is active, ensure all eligible
 * creatures with remaining legendary actions are flagged to display turn markers, and any
 * tokens that no longer qualify have their turn markers refreshed (removed).
 *
 * Does NOT call core wrapped during placeholder turns to avoid core flagging all tokens in
 * canvas.tokens.turnMarkers, which would destroy and rebuild existing active meshes on every update.
 *
 * @param {Function} wrapped Original or downstream _updateTurnMarkers function
 * @param {...any} args
 */
function _handleUpdateTurnMarkers(wrapped, ...args) {
    if (!canvas.ready || !canvas.tokens?.turnMarkers || !this.isView) return wrapped.apply(this, args);
    if (!isLegendaryPlaceholderTurn(this)) return wrapped.apply(this, args);

    const legendaryTokens = _getLegendaryTokensWithRemainingActions(this);

    // Flag tokens currently in turnMarkers that are no longer eligible (e.g. previous turn's token, or 0 uses left)
    for (const token of canvas.tokens.turnMarkers) {
        if (!legendaryTokens.has(token)) {
            token.renderFlags.set({ refreshTurnMarker: true });
        }
    }

    // Flag eligible tokens that do not currently have an active turn marker
    for (const token of legendaryTokens) {
        if (!canvas.tokens.turnMarkers.has(token)) {
            token.renderFlags.set({ refreshTurnMarker: true });
        }
    }
}

/**
 * Handle Token#_refreshTurnMarker: if currently on a legendary action placeholder turn and
 * this token is an alive creature with remaining legendary actions, temporarily set the
 * placeholder combatant's tokenId to this token so core's turn marker activation logic
 * executes completely natively (including sprite meshes, shaders, and disposition tinting).
 *
 * @param {Function} wrapped Original or downstream _refreshTurnMarker function
 * @param {...any} args
 */
function _handleRefreshTurnMarker(wrapped, ...args) {
    const combat = game.combat;
    if (isLegendaryPlaceholderTurn(combat) && _isTokenEligibleForPlaceholderTurnMarker(this, combat)) {
        const combatant = combat.combatant;
        if (combatant) {
            const originalDescriptor = Object.getOwnPropertyDescriptor(combatant, "tokenId");
            Object.defineProperty(combatant, "tokenId", {
                value: this.id,
                configurable: true,
                writable: true
            });
            try {
                return wrapped.apply(this, args);
            } finally {
                if (originalDescriptor) {
                    Object.defineProperty(combatant, "tokenId", originalDescriptor);
                } else {
                    delete combatant.tokenId;
                }
            }
        }
    }
    return wrapped.apply(this, args);
}

/**
 * Wrap nextTurn and previousTurn on Combat document class, as well as turn marker methods
 * on Combat and Token to display the core combat turn marker on all creatures with remaining
 * legendary actions when a placeholder turn is active.
 *
 * Uses libWrapper when available to avoid conflicts with modules like Monk's Combat Details,
 * falling back to prototype wrapping if libWrapper is not present.
 */
export function wrapCombatMethods() {
    patchMethod("Combat.prototype.nextTurn", handleNextTurn, "MIXED");
    patchMethod("Combat.prototype.previousTurn", handlePreviousTurn, "MIXED");
    patchMethod("Combat.prototype._updateTurnMarkers", _handleUpdateTurnMarkers, "MIXED");
    patchMethod("CONFIG.Token.objectClass.prototype._refreshTurnMarker", _handleRefreshTurnMarker, "WRAPPER");
}
