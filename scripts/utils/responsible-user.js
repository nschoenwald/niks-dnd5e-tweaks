/**
 * Utility: Responsible User
 * Description: Which client handles something for an actor: rolls its saves, opens its dialogs, applies automation.
 *
 * One rule for every feature, so two features (or two clients) never pick different users for the same actor:
 *   1. the connected player owners (non-GM users with Owner permission), the player whose character it is first,
 *      then by user id;
 *   2. with none connected, the active GM.
 * Every client computes the same answer from the same data, so exactly one of them acts.
 *
 * @introduced v14.147.0
 */

/**
 * Connected non-GM owners of an actor, in the order they are chosen: the player whose character it is, then by id.
 * @param {Actor|null|undefined} actor
 * @returns {User[]}
 */
export function getConnectedPlayerOwners(actor) {
    if (!actor) return [];
    return game.users
        .filter(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"))
        .sort((a, b) => {
            const aChar = (a.character?.id === actor.id) ? 0 : 1;
            const bChar = (b.character?.id === actor.id) ? 0 : 1;
            return (aChar - bChar) || a.id.localeCompare(b.id);
        });
}

/**
 * The connected player owner who handles an actor, or null when none is connected.
 * @param {Actor|null|undefined} actor
 * @returns {User|null}
 */
export function getResponsiblePlayer(actor) {
    return getConnectedPlayerOwners(actor)[0] ?? null;
}

/**
 * The user who handles an actor: its connected player owner, else the active GM.
 * @param {Actor|null|undefined} actor
 * @returns {User|null}
 */
export function getResponsibleUser(actor) {
    return getResponsiblePlayer(actor) ?? game.users.activeGM ?? null;
}

/**
 * Whether this client handles an actor.
 * @param {Actor|null|undefined} actor
 * @returns {boolean}
 */
export function isResponsibleClient(actor) {
    return getResponsibleUser(actor)?.isSelf ?? false;
}
