/**
 * Feature: Ruler Elevation NaN Patch
 * Description: The token ruler no longer shows "NaN" as the elevation change while a token moves up or down.
 *
 * @introduced v14.173.1
 */
import { log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";

/**
 * Fix: "NaN" in Token Ruler Labels
 * ---------------------------------------------------------------------------
 * dnd5e's `TokenRuler5e#_getWaypointLabelContext` overrides core's without calling it, and keeps the V13 logic: it
 * stores `state.previousElevation` only when it is called for a waypoint without a `previous` one. Core V14
 * (`TokenRuler#_refreshPaths`) drops the waypoints a token has already passed before rendering the labels, so
 * during a move the first labeled waypoint has a `previous` one. dnd5e then computes `elevation - undefined` and
 * shows "NaN" as the elevation change. Core's own version handles this with `state.initialized`.
 *
 * The wrapper seeds the state the way core does, from the waypoint before the first labeled one, before dnd5e's
 * method reads it. Waypoints with nothing before them are left to dnd5e as they are.
 *
 * Not fixed in D&D 5e 6.1.2 (its master branch had the same code on 2026-12-17). Once a release fixes it, gate this
 * on that version: `foundry.utils.isNewerVersion(FIXED_IN_VERSION, game.system.version)`.
 */
export function initFixRulerElevationNaN() {
    patchMethod(
        "dnd5e.canvas.TokenRuler5e.prototype._getWaypointLabelContext",
        function patchedWaypointLabelContext(wrapped, waypoint, state, ...args) {
            const previous = waypoint?.previous;
            if ( previous && state && !state._nd5tSeeded && (state.previousElevation === undefined) ) {
                state.previousElevation = previous.elevation;
                // Also as core does: an elevation among the passed waypoints keeps the elevation shown
                for ( let w = previous; w && !state.hasElevation; w = w.previous ) state.hasElevation = w.elevation !== 0;
            }
            if ( state ) state._nd5tSeeded = true;
            return wrapped(waypoint, state, ...args);
        },
        "WRAPPER"
    );

    log("Fix: Ruler Elevation NaN | Initialized token ruler label patch.");
}
