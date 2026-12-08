/**
 * Utility: Item Match
 * Description: Recognize items and effects the way the module's translation rule asks for: by identifier first, with
 * an English name pattern only as the fallback (items without the expected identifier, homebrew copies).
 *
 * - Items: `system.identifier`, else dnd5e's `Item5e#identifier` (the slugged name).
 * - Effects: the identifier of the item they came from (the parent item of a transferred effect, else the item or
 *   activity behind `origin`), their status ids, then the name pattern.
 *
 * Name patterns are RegExps matched against the trimmed name with curly apostrophes made straight. Anchor them
 * (`/^bless$/i`) unless a prefix or a fragment is meant.
 *
 * @introduced v14.155.1
 */

/**
 * @typedef {object} ItemMatcher
 * @property {string[]} [identifiers]          Lower-case identifiers.
 * @property {RegExp|RegExp[]|null} [names]     English name fallback.
 * @property {string[]} [statuses]              Effects only: status ids.
 */

/**
 * Identifier of an item, lower case ("" when none).
 * @param {Item5e|null|undefined} item
 * @returns {string}
 */
export function identifierOf(item) {
    return String(item?.system?.identifier || item?.identifier || "").toLowerCase();
}

/**
 * A name made comparable: trimmed, curly apostrophes and backticks made straight.
 * @param {string|null|undefined} name
 * @returns {string}
 */
export function cleanName(name) {
    return String(name ?? "").replace(/[‘’`]/g, "'").trim();
}

/**
 * Whether a name matches one of the patterns.
 * @param {string|null|undefined} name
 * @param {RegExp|RegExp[]|null|undefined} names
 * @returns {boolean}
 */
export function matchesName(name, names) {
    if (!names) return false;
    const clean = cleanName(name);
    return [names].flat().some(pattern => {
        pattern.lastIndex = 0;
        return pattern.test(clean);
    });
}

/**
 * Whether an item matches by identifier, or by name as the fallback.
 * @param {Item5e|null|undefined} item
 * @param {ItemMatcher} matcher
 * @returns {boolean}
 */
export function matchesItem(item, { identifiers = [], names = null } = {}) {
    if (!item) return false;
    return identifiers.includes(identifierOf(item)) || matchesName(item.name, names);
}

/**
 * The first item of an actor that matches.
 * @param {Actor5e|null|undefined} actor
 * @param {ItemMatcher} matcher
 * @param {object} [options]
 * @param {string[]} [options.types]                      Item types to consider (e.g. ["feat"]).
 * @param {(item: Item5e) => boolean} [options.filter]    Further condition.
 * @returns {Item5e|null}
 */
export function findItem(actor, matcher, { types = null, filter = null } = {}) {
    if (!actor?.items) return null;
    return actor.items.find(i => (!types || types.includes(i.type)) && (!filter || filter(i)) && matchesItem(i, matcher))
        ?? null;
}

/**
 * fromUuidSync that never throws (unloaded compendium, deleted actor).
 * @param {string|null|undefined} uuid
 * @returns {object|null}
 */
export function safeFromUuid(uuid) {
    if (!uuid) return null;
    try {
        return fromUuidSync(uuid, { strict: false }) ?? null;
    } catch {
        return null;
    }
}

/**
 * The item an effect came from: its parent item for a transferred effect, else the item behind its origin (an item,
 * an activity's item, or the parent item of an origin effect).
 * @param {ActiveEffect|null|undefined} effect
 * @returns {Item5e|null}
 */
export function effectOriginItem(effect) {
    if (!effect) return null;
    if (effect.parent instanceof Item) return effect.parent;
    const origin = safeFromUuid(effect.origin);
    if (origin instanceof Item) return origin;
    if (origin?.item instanceof Item) return origin.item;
    return (origin?.parent instanceof Item) ? origin.parent : null;
}

/**
 * Whether an effect matches by its status ids, the identifier of the item it came from, or its name as the fallback.
 * @param {ActiveEffect|null|undefined} effect
 * @param {ItemMatcher} matcher
 * @returns {boolean}
 */
export function matchesEffect(effect, { identifiers = [], names = null, statuses = [] } = {}) {
    if (!effect) return false;
    if (statuses.length && statuses.some(s => effect.statuses?.has?.(s))) return true;
    if (identifiers.length && identifiers.includes(identifierOf(effectOriginItem(effect)))) return true;
    return matchesName(effect.name, names);
}

/**
 * The actor's applied, enabled effects that match.
 * @param {Actor5e|null|undefined} actor
 * @param {ItemMatcher} matcher
 * @returns {ActiveEffect[]}
 */
export function findEffects(actor, matcher) {
    return (actor?.appliedEffects ?? []).filter(e => !e.disabled && !e.isSuppressed && matchesEffect(e, matcher));
}
