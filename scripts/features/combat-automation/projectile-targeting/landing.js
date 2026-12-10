/**
 * Projectile Targeting: the caster's landing spot after the strikes (Steel Wind Strike: "you can then teleport to an
 * unoccupied space you can see within 5 feet of one of the targets you hit or missed").
 *
 * Uses core's teleport picker (`api.teleportTargeting.pickDestination`, `canPlace` since API_VERSION 13): spots that
 * are occupied, farther than 5 ft from every struck creature, or hidden from them by a wall show the reason and can't
 * be clicked. The token moves with a "blink" waypoint, like the Teleport activity in `teleport-targeting.js`.
 * Without the picker (Enhanced Teleport Targeting UI off, older core) the user gets a notice and moves the token.
 */
import { MODULE_ID, debug } from "../../../context.js";
import { coreApi } from "../../../core-integration.js";
import { tokenDistance } from "../../../utils/token-distance.js";
import { convertLength } from "../../../utils/dnd5e-compat.js";

/**
 * Let the caster pick a landing spot near the struck creatures and move there.
 * @param {object} options
 * @param {Token} options.token        The caster's token.
 * @param {Item5e} options.item        The spell (banner title).
 * @param {Token[]} options.struck     The creatures attacked (hit or missed).
 * @param {number} options.within      Distance in feet.
 * @returns {Promise<boolean>} Whether the landing was handled (picked, or declined with Esc).
 */
export async function pickLanding({ token, item, struck, within }) {
    const targets = struck.filter(t => t && !t.destroyed && (t.scene?.id === canvas.scene?.id));
    if (!targets.length || token.destroyed) return false;
    const api = coreApi()?.teleportTargeting;
    const reach = convertLength(within, "ft", canvas.grid.units) ?? within;
    const notice = () => ui.notifications?.info(game.i18n.format("ND5T.ProjectileTargeting.LandManually", { item: item.name, distance: within }));

    if (!api?.isActive?.() || !((coreApi()?.API_VERSION ?? 0) >= 13)) {
        notice();
        return false;
    }
    const placement = await api.pickDestination({
        sourceToken: token,
        itemName: game.i18n.format("ND5T.ProjectileTargeting.LandTitle", { item: item.name }),
        range: null,
        checkCollision: false,
        canPlace: topLeft => landingCheck(token, topLeft, targets, reach)
    });
    if (placement === undefined) {
        notice();
        return false;
    }
    if (!placement) return true;

    const doc = token.document;
    const waypoint = { x: placement.x, y: placement.y, elevation: doc.elevation, action: "blink", snapped: true };
    try {
        await doc.move([waypoint]);
        debug(`Projectile Targeting | ${item.name}: landed at ${placement.x}, ${placement.y}.`);
    } catch (err) {
        console.error(`${MODULE_ID} | Projectile Targeting: landing move failed:`, err);
    }
    return true;
}

/**
 * Whether the caster may land with its top-left corner here.
 * @param {Token} token
 * @param {{x: number, y: number}} topLeft
 * @param {Token[]} targets
 * @param {number} reach  In scene units.
 * @returns {true|string}
 */
function landingCheck(token, topLeft, targets, reach) {
    const doc = token.document;
    const stand = doc.clone({ x: topLeft.x, y: topLeft.y }, { keepId: true });
    const center = { x: topLeft.x + (token.w / 2), y: topLeft.y + (token.h / 2) };
    const standIn = { document: stand, center };

    if (isOccupied(token, topLeft)) return game.i18n.localize("ND5T.ProjectileTargeting.LandOccupied");
    const near = targets.some(target => {
        if (tokenDistance(standIn, target) > (reach + 0.01)) return false;
        try {
            return !target.checkCollision(center, { type: "sight", mode: "any" });
        } catch {
            return true;
        }
    });
    return near || game.i18n.format("ND5T.ProjectileTargeting.LandTooFar", { distance: reach });
}

/**
 * Whether another token the user can see covers part of the spot.
 * @param {Token} token
 * @param {{x: number, y: number}} topLeft
 * @returns {boolean}
 */
function isOccupied(token, topLeft) {
    const eps = 1;
    const left = topLeft.x + eps;
    const top = topLeft.y + eps;
    const right = topLeft.x + token.w - eps;
    const bottom = topLeft.y + token.h - eps;
    const level = token.document.level;
    return canvas.tokens.placeables.some(other => {
        if ((other === token) || !other.isVisible || !other.actor) return false;
        if (level && other.document.level && (other.document.level !== level)) return false;
        const b = other.bounds;
        return (left < b.right) && (right > b.left) && (top < b.bottom) && (bottom > b.top);
    });
}
