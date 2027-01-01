/**
 * No-Target Warning: shared checks (which rolls and activities are warned about, the scene setting, target lists).
 */
import { MODULE_ID, getSetting, isFeatureActive } from "../../../context.js";
import { identifierOf, safeFromUuid } from "../../../utils/item-match.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import { isAlwaysTreatedAsSelf } from "../self-effect-application.js";

/** Target types of activities used without a roll that are warned about. */
const USAGE_AFFECTS = new Set(["ally", "enemy", "creature", "creatureOrObject", "any", "willing"]);

/** Target types aimed at friends: their warning offers the target picker. */
const PICKER_AFFECTS = new Set(["ally", "creature", "creatureOrObject", "any", "willing"]);

/** Target types that say outright that the activity is meant for friends. */
const FRIENDLY_AFFECTS = new Set(["ally", "willing"]);

/**
 * Conditions that mark an effect as harmful. Left out: those that help or are neutral (Invisible, Ethereal, cover,
 * Transformed, Stable) and Dead (an undead ally can be sacrificed).
 */
const HARMFUL_STATUSES = new Set([
    "bleeding", "blinded", "burning", "charmed", "cursed", "deafened", "diseased", "exhaustion", "frightened", "grappled",
    "incapacitated", "marked", "paralyzed", "petrified", "poisoned", "prone", "restrained", "silenced", "sleeping",
    "stunned", "suffocation", "unconscious"
]);

/** Items meant for enemies whose effects (in at least one official version) carry none of those conditions. */
const HARMFUL_ITEMS = new Set([
    // Spells (Hunter's Mark and True Strike: the 2014 versions)
    "hunters-mark", "hex", "irresistible-dance", "maze", "true-strike",
    // Class features and feats
    "brutal-strike", "improved-brutal-strike", "defensive-tactics", "divine-power", "eldritch-strike", "focused-strike",
    "harper-teamwork", "open-hand-technique", "power-of-the-wilds", "quivering-palm", "relentless-avenger",
    "spiritual-protectors", "vow-of-enmity",
    // Monsters and magic items
    "dimensional-shackles", "read-thoughts", "summon-eyes-of-immolthar", "touch-of-death", "wrath-of-mardum"
]);

/** Items meant for a friend or the user although their effects carry such a condition. */
const FRIENDLY_ITEMS = new Set(["feign-death", "philter-of-love", "sequester"]);

/** Target types of activities without rolls that are warned about when only enemies are targeted. */
const ENEMY_USAGE_AFFECTS = new Set(["ally", "willing"]);

/** The setting that switches the no-target warning on, by kind. */
const EMPTY_SETTINGS = {
    attack: "noTargetWarningAttack",
    damage: "noTargetWarningDamage",
    healing: "noTargetWarningHealing",
    usage: "noTargetWarningEffects"
};

/** @returns {boolean} The feature is on for this user. */
export function isActive() {
    return isFeatureActive("enableNoTargetWarning", "clientEnableNoTargetWarning");
}

/** @returns {boolean} Whether the scene setting allows a warning right now. */
export function sceneAllows() {
    switch (getSetting("noTargetWarningScene")) {
        case "always": return true;
        case "combat": return Boolean(game.combat?.started);
        default: return hasTokens();
    }
}

/** @returns {boolean} Whether the viewed scene has tokens (otherwise targets are actors, not tokens). */
export function hasTokens() {
    return Boolean(canvas?.ready) && ((canvas.scene?.tokens?.size ?? 0) > 0);
}

/**
 * Which kind of roll this is, or null when it shouldn't be warned about.
 * @param {object} config  The roll process configuration.
 * @returns {"attack"|"damage"|"healing"|null}
 */
export function rollKind(config) {
    const activity = config?.subject;
    if (!activity?.item || !activity.type) return null;
    if (activity.target?.affects?.type === "self") return null;
    const hooks = config.hookNames ?? [];
    let kind = null;
    if (hooks.includes("attack")) kind = "attack";
    else if (hooks.includes("damage")) kind = (activity.type === "heal") ? "healing" : "damage";
    if (!kind) return null;
    return (warnsEmpty(kind) || checksEnemies(activity, kind)) ? kind : null;
}

/**
 * Whether a roll or usage of this kind is warned about when it has no target.
 * @param {"attack"|"damage"|"healing"|"usage"} kind
 * @returns {boolean}
 */
export function warnsEmpty(kind) {
    const key = EMPTY_SETTINGS[kind];
    return Boolean(key && getSetting(key));
}

/**
 * Whether this roll or usage is warned about when only enemies are targeted: healing (unless the activity is meant
 * for enemies) and effects meant for allies or willing creatures. Not with midi-qol (see `index.js`).
 * @param {Activity} activity
 * @param {"attack"|"damage"|"healing"|"usage"} kind
 * @returns {boolean}
 */
export function checksEnemies(activity, kind) {
    if (!getSetting("noTargetWarningEnemies") || isMidiActive()) return false;
    const type = activity?.target?.affects?.type;
    if (kind === "healing") return (type !== "enemy") && (type !== "self");
    if (kind === "usage") return (activity?.type === "utility") && ENEMY_USAGE_AFFECTS.has(type);
    return false;
}

/**
 * The side of the caster: its token's disposition (Friendly or Hostile), Friendly for a player's actor without a
 * token, else its prototype token's. Null for Neutral and Secret, which have no enemies to tell apart.
 * @param {Actor5e} actor
 * @returns {number|null}
 */
function _casterSide(actor) {
    if (!actor) return null;
    const { FRIENDLY, HOSTILE } = CONST.TOKEN_DISPOSITIONS;
    const token = actor.token ?? actor.getActiveTokens(false, true)[0] ?? null;
    const side = token?.disposition ?? (actor.hasPlayerOwner ? FRIENDLY : actor.prototypeToken?.disposition);
    return [FRIENDLY, HOSTILE].includes(side) ? side : null;
}

/**
 * Whether a token is on the opposing side of the activity's caster (Friendly against Hostile). Neutral and Secret
 * tokens are never enemies.
 * @param {Activity} activity
 * @param {TokenDocument|null} token
 * @returns {boolean}
 */
export function isEnemyToken(activity, token) {
    const side = _casterSide(activity?.actor);
    if ((side === null) || !token || (token.actor && (token.actor === activity.actor))) return false;
    const { FRIENDLY, HOSTILE } = CONST.TOKEN_DISPOSITIONS;
    return token.disposition === ((side === FRIENDLY) ? HOSTILE : FRIENDLY);
}

/**
 * Whether there are targets and every one is an enemy of the caster. Actor-only targets (no token) never are.
 * @param {Activity} activity
 * @param {Array<TokenDocument|null>} tokens
 * @returns {boolean}
 */
export function allEnemies(activity, tokens) {
    return (tokens.length > 0) && tokens.every(token => isEnemyToken(activity, token));
}

/**
 * The token documents of a card's recorded targets (null for actor-only targets and tokens that are gone).
 * @param {object} message  The message configuration.
 * @returns {Array<TokenDocument|null>}
 */
export function cardTokens(message) {
    return cardTargets(message).map(t => (t?.token ? (fromUuidSync(t.token, { strict: false }) ?? null) : null));
}

/**
 * The tokens the roll or usage will have as targets, given what the user has targeted or picked now (as
 * `targetCount`). Picked actors are the picker's allies: an empty list.
 * @param {object} state
 * @returns {Array<TokenDocument|null>}
 */
export function targetTokens(state) {
    if (state.picked?.size) return [];
    if (state.fromUser && !isMidiActive()) return Array.from(game.user.targets ?? [], t => t.document);
    return cardTokens(state.message);
}

/**
 * Whether the roll's or usage's targets right now are all enemies, for a roll or usage that checks for them.
 * @param {object} state
 * @returns {boolean}
 */
export function targetsAreEnemies(state) {
    return Boolean(state.enemyCheck) && allEnemies(state.activity, targetTokens(state));
}

/**
 * Untarget the user's targets that are enemies of the caster (before targeting the picked Self or allies instead).
 * @param {Activity} activity
 */
export function releaseEnemyTargets(activity) {
    for (const token of Array.from(game.user.targets ?? [])) {
        if (isEnemyToken(activity, token.document)) token.setTarget(false, { releaseOthers: false });
    }
}

/**
 * Whether using this activity is warned about: spells and features without an attack or damage roll whose target is
 * someone else (utility activities with effects, save activities without damage, check activities). Skipped: Self,
 * no target type, objects and spaces, templates (they pick the targets afterwards), and Always Treat as Self items.
 * Warned when they have no target (`noTargetWarningEffects`) or, for effects meant for allies, when only enemies are
 * targeted (`noTargetWarningEnemies`).
 * @param {Activity} activity
 * @returns {boolean}
 */
export function isWarnedUsage(activity) {
    if (!activity?.item || !(warnsEmpty("usage") || checksEnemies(activity, "usage"))) return false;
    if (!USAGE_AFFECTS.has(activity.target?.affects?.type)) return false;
    if (activity.target?.template?.type) return false;
    switch (activity.type) {
        case "utility": if (!activity.effects?.length) return false; break;
        case "save": if (activity.damage?.parts?.length) return false; break;
        case "check": break;
        default: return false;
    }
    return !isAlwaysTreatedAsSelf(activity.item);
}

/**
 * Whether an activity is meant for an enemy although its target type is only "creature", which dnd5e uses for Bless
 * and Hunter's Mark alike: one of its effects carries a harmful condition (works for homebrew and in every language),
 * or the item is a known one.
 * @param {Activity} activity
 * @returns {boolean}
 */
export function isHarmful(activity) {
    if (FRIENDLY_AFFECTS.has(activity?.target?.affects?.type)) return false;
    const item = activity?.item;
    const identifier = identifierOf(item);
    if (FRIENDLY_ITEMS.has(identifier)) return false;
    if (HARMFUL_ITEMS.has(identifier)) return true;
    return (activity?.effects ?? []).some(({ _id, uuid }) => {
        // Not `getEffect()`: it returns a promise for effects linked by uuid. An unloaded compendium effect is only an
        // index entry without statuses and counts as harmless.
        const effect = uuid ? safeFromUuid(uuid) : item?.effects?.get(_id);
        return Array.from(effect?.statuses ?? []).some(status => HARMFUL_STATUSES.has(status));
    });
}

/**
 * Whether the warning for this activity offers the target picker (Self and allies): healing rolls and activities
 * aimed at friends, never attacks, damage, saves, checks or harmful effects (Hunter's Mark, Hex).
 * @param {Activity} activity
 * @param {"attack"|"damage"|"healing"|"usage"} kind
 * @returns {boolean}
 */
export function offersPicker(activity, kind) {
    if (kind === "healing") return true;
    if (kind !== "usage") return false;
    return (activity?.type === "utility") && PICKER_AFFECTS.has(activity.target?.affects?.type) && !isHarmful(activity);
}

/**
 * Whether a roll was deliberately made without a target: Projectile Targeting's No Target button.
 * @param {object} message  The message configuration.
 * @returns {boolean}
 */
export function isDeliberatelyUntargeted(message) {
    return Boolean(foundry.utils.getProperty(message ?? {}, `data.flags.${MODULE_ID}.projectile.untargeted`));
}

/**
 * The targets a chat card will record.
 * @param {object} message  The message configuration.
 * @returns {object[]}
 */
export function cardTargets(message) {
    const targets = foundry.utils.getProperty(message ?? {}, "data.system.targets");
    return Array.isArray(targets) ? targets : [];
}

/** @returns {string[]} The token uuids the user has targeted. */
export function userTargetUuids() {
    return Array.from(game.user.targets ?? [], t => t.document?.uuid).filter(Boolean);
}

/**
 * Do both lists name the same tokens?
 * @param {string[]} a
 * @param {string[]} b
 * @returns {boolean}
 */
export function sameTokens(a, b) {
    if (a.length !== b.length) return false;
    const set = new Set(a);
    return b.every(uuid => set.has(uuid));
}

/**
 * How many targets the roll or usage will have, given what the user has targeted or picked now.
 * @param {object} state  The roll's or usage's state (see `index.js`).
 * @returns {number}
 */
export function targetCount(state) {
    if (state.picked?.size) return state.picked.size;
    if (state.fromUser && !isMidiActive()) return game.user.targets?.size ?? 0;
    return cardTargets(state.message).length;
}

/** @returns {Function|undefined} dnd5e's TargetsField class */
export function targetsField() {
    return dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
}
