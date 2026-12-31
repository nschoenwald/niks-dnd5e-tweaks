/**
 * Damage Hooks: Retaliation Damage (Armor of Agathys, Fire Shield).
 *
 * Armor of Agathys: dnd5e gives the Temporary Hit Points through the spell's healing card and leaves nothing on the
 * caster. When Temporary Hit Points from an Armor of Agathys card are applied (`dnd5e.applyDamage` with that card as
 * origin), the creature gets the flag `armorOfAgathys` with the cold damage (5 × the slot level). A melee attack that
 * hits it while it still had Temporary Hit Points deals that damage to the attacker. The flag is removed when the
 * Temporary Hit Points are gone (the spell ends early then).
 *
 * Fire Shield: the caster's Warm Shield / Chill Shield effect (from a spell with the identifier `fire-shield`). A
 * creature within 5 feet that hits it with a melee attack takes 2d8 Fire (warm) or Cold (chill) damage. Which shield
 * is told by the effect's source (the effect ids are the same in the SRD 2014, SRD 2024 and the Player's Handbook),
 * then by its English name.
 *
 * Homebrew: an effect with `flags.niks-dnd5e-tweaks.retaliation = { formula, type, range }` (range in feet, 0 or
 * missing for any distance) retaliates the same way.
 *
 * The damage isn't applied: a damage roll targeting the attacker is prompted or posted (rolls.js), and applied
 * from its card's tray.
 */
import { MODULE_ID, debug } from "../../../context.js";
import { postRoll } from "./rolls.js";
import { areTokensWithin } from "../../../utils/token-distance.js";
import { attackInfo, attackerToken, effectSource, tokenOf } from "./source.js";
import { matchesItem } from "../../../utils/item-match.js";
import { registerRecognition, recognizeItem } from "../../../utils/automation-registry.js";

export const AGATHYS_FLAG = "armorOfAgathys";

/** Fire Shield effects by source effect id: SRD 2014 and SRD 2024 / Player's Handbook. */
const WARM_IDS = new Set(["lVKx8swB08jm6IFE", "YbUr13GTnMrootmf"]);
const CHILL_IDS = new Set(["UUXwEKSPX4nYfDzo", "CMEUOmIT16kjGT5J"]);

/** Retaliations already done, as "<usage card id>.<creature uuid>.<kind>", so applying the same damage twice doesn't
 * retaliate twice. */
const _done = new Set();

/**
 * Whether an item is Armor of Agathys.
 * @param {Item5e|null} item
 * @returns {boolean}
 */
function _isAgathys(item) {
    return matchesItem(item, { identifiers: ["armor-of-agathys"], names: /^armor of agathys$/i });
}

/**
 * The damage type of a Fire Shield effect, or null when it isn't one.
 * @param {ActiveEffect} effect
 * @returns {"fire"|"cold"|null}
 */
function _fireShieldType(effect) {
    const { item } = effectSource(effect);
    const identifier = item?.system?.identifier;
    if (!item || (identifier ? identifier !== "fire-shield" : !/^fire shield$/i.test(item.name ?? ""))) return null;
    const sourceUuid = effect._stats?.duplicateSource ?? effect._stats?.compendiumSource ?? "";
    const sourceId = String(sourceUuid).split(".").pop();
    const profile = effect.system?.origin?.profile;
    for (const id of [sourceId, profile, effect.id]) {
        if (WARM_IDS.has(id)) return "fire";
        if (CHILL_IDS.has(id)) return "cold";
    }
    if (/warm/i.test(effect.name)) return "fire";
    if (/chill/i.test(effect.name)) return "cold";
    return null;
}

/**
 * The retaliations a creature has against a melee hit.
 * @param {Actor5e} actor
 * @param {number} tempBefore  Its Temporary Hit Points before the damage.
 * @param {object|null} agathys Its Armor of Agathys flag before the damage (the update may remove it).
 * @returns {{kind: string, formula: string, type: string, range: number, label: string, effectUuid?: string}[]}
 */
export function retaliationsOf(actor, tempBefore, agathys) {
    const list = [];
    for (const effect of actor.effects ?? []) {
        if (!effect.active) continue;
        const flag = effect.getFlag(MODULE_ID, "retaliation");
        if (flag?.formula && flag?.type) {
            list.push({ kind: `flag-${effect.id}`, formula: String(flag.formula), type: flag.type,
                range: Number(flag.range) || 0, label: effect.name, effectUuid: effect.uuid });
            continue;
        }
        const type = _fireShieldType(effect);
        if (type) list.push({ kind: "fire-shield", formula: "2d8", type, range: 5, label: effect.name, effectUuid: effect.uuid });
    }
    if (agathys?.damage && (tempBefore > 0)) {
        list.push({ kind: "agathys", formula: String(agathys.damage), type: "cold", range: 0, label: agathys.name });
    }
    return list;
}

/**
 * dnd5e.applyDamage part: remember Armor of Agathys when its Temporary Hit Points are applied.
 * @param {Actor5e} actor
 * @param {object} source       From damageSource.
 * @param {number} tempBefore
 */
export async function trackAgathys(actor, source, tempBefore) {
    if (!_isAgathys(source.item) || !actor.isOwner) return;
    const temp = Number(actor.system.attributes.hp.temp) || 0;
    if (temp <= tempBefore) return;
    const level = Number(source.usage?.system?.level ?? source.item.system?.level) || 1;
    await actor.setFlag(MODULE_ID, AGATHYS_FLAG, { damage: 5 * level, name: source.item.name });
    debug(`Damage Hooks | ${actor.name}: Armor of Agathys, ${5 * level} cold damage`);
}

/**
 * Remove the Armor of Agathys flag once the Temporary Hit Points are gone (updateActor, active GM).
 * @param {Actor5e} actor
 */
export async function checkAgathysEnded(actor) {
    if (!actor.getFlag(MODULE_ID, AGATHYS_FLAG)) return;
    if ((Number(actor.system.attributes?.hp?.temp) || 0) > 0) return;
    await actor.unsetFlag(MODULE_ID, AGATHYS_FLAG);
}

/**
 * dnd5e.applyDamage part: retaliate against a melee attack that hit the creature.
 * @param {Actor5e} actor       The creature that was hit.
 * @param {object} options      Damage application options.
 * @param {object} source       From damageSource.
 * @param {{tempBefore: number, agathys: object|null}} before  The creature's state before the damage.
 */
export async function checkRetaliation(actor, options, source, before) {
    const attacker = source.attacker;
    if (!attacker || (attacker === actor)) return;
    const attack = attackInfo(source, actor, options);
    if (!attack?.melee || attack.isMiss) return;
    const retaliations = retaliationsOf(actor, before.tempBefore, before.agathys);
    if (!retaliations.length) return;

    const bearerToken = tokenOf(actor);
    const attackerTok = attackerToken(source);
    for (const r of retaliations) {
        const key = `${source.usage.id}.${actor.uuid}.${r.kind}`;
        if (_done.has(key)) continue;
        if (r.range && !(bearerToken && attackerTok && areTokensWithin(bearerToken, attackerTok, r.range))) continue;
        _done.add(key);
        setTimeout(() => _done.delete(key), 60_000);
        debug(`Damage Hooks | ${actor.name}'s ${r.label}: ${r.formula} ${r.type} against ${attacker.name}`);
        await postRoll({ kind: "retaliation", formula: r.formula, type: r.type, roller: actor, target: attacker, label: r.label });
    }
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableRetaliationDamage", doc => {
    if (doc instanceof ActiveEffect) {
        const type = _fireShieldType(doc);
        return type ? { by: "source", as: "Fire Shield", values: { formula: "2d8", type, range: 5 }, customizable: true } : null;
    }
    return recognizeItem(doc, { identifiers: ["armor-of-agathys", "fire-shield"], names: /^(?:armor of agathys|fire shield)$/i });
}, { key: "retaliation" });
