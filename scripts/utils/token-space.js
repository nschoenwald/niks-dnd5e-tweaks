/**
 * Utility: Token Space
 * Description: Whether a spot on the canvas is free for a token. Shared by Projectile Targeting (Steel Wind Strike's
 *              landing) and Crusher's push.
 *
 * @introduced v14.169.0 (moved here from projectile-targeting/landing.js)
 */

/**
 * Whether another token the user can see covers part of the spot.
 * @param {Token} token
 * @param {{x: number, y: number}} topLeft
 * @returns {boolean}
 */
export function isOccupied(token, topLeft) {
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
