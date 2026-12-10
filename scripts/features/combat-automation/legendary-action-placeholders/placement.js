/**
 * Legendary Action Placeholders: Constants, the legendary combatant cache, placement and grouping.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting } from "../../../context.js";
import { isLegendaryCombatant } from "./uses.js";

export const DEFAULT_ICON = "icons/svg/combat.svg";
export const PLACEHOLDER_OFFSET = 0.0001;
export const TIE_BREAKER_STEP = 0.0002;

/** Activation types that mark a feature as a legendary action (dnd5e CONFIG.DND5E.activityActivationTypes keys). */
export const LEGENDARY_ACTIVATION_TYPES = new Set(["legendary", "mythic"]);

/** Cache of legendary creature combatant IDs for active combats. Keyed by Combat document. */
const _legendaryCombatantsCache = new WeakMap();

/**
 * Invalidate the cached legendary combatants for a given combat.
 * @param {Combat} [combat]
 */
export function invalidateLegendaryCache(combat) {
    if (combat) _legendaryCombatantsCache.delete(combat);
}

/**
 * Legendary combatants of a combat (see isLegendaryCombatant), cached per combat until its combatant count changes
 * or the cache is invalidated.
 * @param {Combat} combat
 * @returns {Combatant[]}
 */
export function getLegendaryCombatants(combat) {
    if (!combat?.combatants?.size) return [];
    let cache = _legendaryCombatantsCache.get(combat);
    if (!cache || cache.size !== combat.combatants.size) {
        const ids = [];
        for (const c of combat.combatants) {
            if (isLegendaryCombatant(c)) ids.push(c.id);
        }
        cache = { size: combat.combatants.size, ids };
        _legendaryCombatantsCache.set(combat, cache);
    }
    return cache.ids.map(id => combat.combatants.get(id)).filter(Boolean);
}

/**
 * Whether a combatant is a legendary action placeholder.
 * @param {Combatant} [combatant]
 * @returns {boolean}
 */
export function isPlaceholder(combatant) {
    return Boolean(combatant?.flags?.[MODULE_ID]?.isLegendaryPlaceholder);
}

/**
 * The placement setting: "all" (after every creature's turn) or "opposing" (friendly and hostile legendary creatures
 * only after the turns of creatures with the opposite disposition).
 * @returns {"all"|"opposing"}
 */
export function getPlacementMode() {
    return getSetting("legendaryActionPlaceholderPlacement") === "opposing" ? "opposing" : "all";
}

/**
 * Whether a legendary creature may take a legendary action after another creature's turn.
 * Never after its own turn. In "opposing" mode, a Friendly legendary creature only acts after Hostile creatures and a
 * Hostile one only after Friendly creatures; Neutral and Secret legendary creatures act after everyone.
 * @param {Combatant} legendary
 * @param {Combatant} after
 * @param {"all"|"opposing"} mode
 * @returns {boolean}
 */
export function canActAfter(legendary, after, mode) {
    if (!legendary || !after || (legendary.id === after.id)) return false;
    if (mode !== "opposing") return true;
    const { FRIENDLY, HOSTILE } = CONST.TOKEN_DISPOSITIONS;
    const own = legendary.token?.disposition;
    const other = after.token?.disposition;
    if (own === FRIENDLY) return other === HOSTILE;
    if (own === HOSTILE) return other === FRIENDLY;
    return true;
}

/**
 * The legendary creatures that may act during a placeholder turn: those that can act after the creature the
 * placeholder follows. Placeholders made before 14.81.0 don't know that creature and count every legendary creature.
 * @param {Combat} combat
 * @param {Combatant} placeholder
 * @returns {Combatant[]}
 */
export function getPlaceholderLegendaryCombatants(combat, placeholder) {
    const legendary = getLegendaryCombatants(combat);
    const after = getPlaceholderFollowed(combat, placeholder);
    if (!after.length) return legendary;
    const mode = getPlacementMode();
    return legendary.filter(l => after.some(a => canActAfter(l, a, mode)));
}

/**
 * Whether a placeholder following a group should be hidden from players (with "Show Placeholders to Players" on):
 * a visible placeholder after a hidden group would give the group's position away, and one where only hidden
 * legendary creatures may act would give those creatures away.
 * @param {Combatant[]} group          The creatures the placeholder follows (empty: every legendary creature may act)
 * @param {Combatant[]} legendary      The combat's legendary creatures
 * @param {"all"|"opposing"} mode
 * @returns {boolean}
 */
export function isPlaceholderSecret(group, legendary, mode) {
    if (group.length && group.every(c => c.hidden)) return true;
    const acting = group.length ? legendary.filter(l => group.some(c => canActAfter(l, c, mode))) : legendary;
    return acting.every(l => l.hidden);
}

/**
 * The creatures a placeholder follows: every member of its group (from 14.102.0), or the single creature stored by
 * 14.81.0 – 14.101.x. Empty for older placeholders or when those creatures were removed from the combat.
 * @param {Combat} combat
 * @param {Combatant} [placeholder]
 * @returns {Combatant[]}
 */
export function getPlaceholderFollowed(combat, placeholder) {
    const flags = placeholder?.flags?.[MODULE_ID];
    if (!flags) return [];
    const ids = Array.isArray(flags.afterCombatantIds) && flags.afterCombatantIds.length
        ? flags.afterCombatantIds
        : (flags.afterCombatantId ? [flags.afterCombatantId] : []);
    return ids.map(id => combat.combatants.get(id)).filter(Boolean);
}

/**
 * The core combatant group a combatant belongs to. `Combatant#group` holds the raw id when its group doesn't exist.
 * @param {Combatant} combatant
 * @returns {CombatantGroup|null}
 */
export function _coreGroup(combatant) {
    const group = combatant?.group;
    return (group instanceof foundry.documents.CombatantGroup) ? group : null;
}

/**
 * Split creatures (in turn order) into groups that act together: consecutive creatures in the same core combatant
 * group, or, outside core groups, with the same initiative count (integer part) and token disposition.
 * @param {Combatant[]} creatures
 * @returns {Combatant[][]}
 */
export function groupCreatures(creatures) {
    const sameGroup = (a, b) => {
        const ga = _coreGroup(a);
        const gb = _coreGroup(b);
        if (ga || gb) return Boolean(ga) && (ga === gb);
        if (!Number.isNumeric(a.initiative) || !Number.isNumeric(b.initiative)) return false;
        if (Math.floor(a.initiative) !== Math.floor(b.initiative)) return false;
        return (a.token?.disposition ?? null) === (b.token?.disposition ?? null);
    };
    const groups = [];
    for (const c of creatures) {
        const current = groups.at(-1);
        if (current && sameGroup(current.at(-1), c)) current.push(c);
        else groups.push([c]);
    }
    return groups;
}
