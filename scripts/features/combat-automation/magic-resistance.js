/**
 * Feature: Magic Resistance Automation
 * Description: Grants Advantage on saving throws against spells and magical effects to creatures with
 * Magic Resistance (and similar features such as Spell Resistance or the Mantle of Spell Resistance).
 *
 * @introduced v14.50.0
 * @updated v14.105.0 (Source helpers shared with Circle of Power; German name fallbacks removed)
 * @updated v14.139.0 (Spell Resistance: resistance to the damage of spells)
 * @updated v14.155.1 (features found through the shared item matcher)
 * @updated v14.179.0 (shown in the Automation section)
 */
import { MODULE_ID, getSetting, debug } from "../../context.js";
import { getMidiSourceItem, isMidiActive } from "../../utils/module-compat.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { findItem, identifierOf, matchesName } from "../../utils/item-match.js";
import { registerRecognition, recognizeItem } from "../../utils/automation-registry.js";

/**
 * Magic Resistance
 *
 * dnd5e ships Magic Resistance as a description-only feat, and its Active Effect roll rules
 * cannot express "against spells" because their conditions only see the roller's own roll data.
 *
 * Implementation uses a single hook:
 *
 *  dnd5e.preRollSavingThrow — fires inside D20Roll.buildConfigure() before the roll dialog opens.
 *  Saves rolled from an activity card carry the source in the message data
 *  (`message.data.system.item` / `activity` / `origin`, see SaveActivity#rollSave). If the source is
 *  a spell or magical effect and the defender has a matching resistance feature, advantage is injected
 *  into the roll config. The system's own advantage/disadvantage resolver handles cancellation.
 *
 *  midi-qol: saves requested by a midi workflow still pass through this hook; their source is read
 *  from the workflow in `config.midiOptions`. midi only recognises a feat named exactly
 *  "Magic Resistance" and its own magicResistance flags, so this also covers Spell Resistance,
 *  Gnome Cunning and the Mantle of Spell Resistance there. Where both apply, advantage simply
 *  doesn't stack.
 *
 * Spell Resistance damage (the Abjurer's Spell Resistance, identifier `spell-resistance`, also "resistance to the
 * damage of spells"): `dnd5e.calculateDamage` runs after resistances and vulnerabilities, for the damage tray preview
 * and for applying. Its source is the roll or usage message in `options.origin` (damage tray, Player Damage Prompt) or
 * `options.originatingMessage` (chat card context menu); the tray's preview options get it as `options.nd5tSource`
 * from a `DamageApplicationElement#getMergedOptions` wrapper. A spell's damage (healing and temporary Hit Points
 * excluded) is halved unless that type is already resisted or resistance is ignored; the tray shows it as resisted.
 * midi-qol calculates damage without this source and has its own spell damage resistance (damage resistance
 * "spell"), so this steps aside there.
 */

/**
 * @typedef {object} MagicResistanceProfile
 * @property {"spell"|"magic"} scope     "spell" only covers spells, "magic" also covers magical effects.
 * @property {Set<string>|null} abilities Abilities the feature applies to, or null for all.
 * @property {string} name               Display name for debug output.
 */

/**
 * Known resistance features keyed by item identifier.
 * @type {Record<string, Omit<MagicResistanceProfile, "name">>}
 */
const KNOWN_IDENTIFIERS = {
    // Monsters (2014 & 2024 SRD), Yuan-ti Pureblood, Satyr
    "magic-resistance": { scope: "magic", abilities: null },
    // Wondrous item (2014 & 2024)
    "mantle-of-spell-resistance": { scope: "spell", abilities: null },
    // School of Abjuration, level 14 (2014 & 2024)
    "spell-resistance": { scope: "spell", abilities: null },
    // Gnome (2014) — the 2024 Gnomish Cunning has no magic condition
    "gnome-cunning": { scope: "magic", abilities: new Set(["int", "wis", "cha"]) }
};

/**
 * Name fallbacks for feats without an identifier (homebrew / imported statblocks).
 * @type {Array<[string, Omit<MagicResistanceProfile, "name">]>}
 */
const NAME_FALLBACKS = [
    [/\bmagic resistance\b/i, KNOWN_IDENTIFIERS["magic-resistance"]],
    [/\bspell resistance\b/i, KNOWN_IDENTIFIERS["spell-resistance"]]
];

/** Consumable subtypes that are always magical. */
const MAGICAL_CONSUMABLE_TYPES = new Set(["potion", "scroll", "wand", "rod"]);

// ── Defender detection ────────────────────────────────────────────────

/**
 * Whether a physical item currently grants its benefits (equipped and, if required, attuned).
 * Non-physical items (feats) are always active.
 * @param {Item5e} item
 * @returns {boolean}
 */
function _isItemActive(item) {
    const system = item.system ?? {};
    if (("equipped" in system) && !system.equipped) return false;
    if ((system.attunement === "required") && !system.attuned) return false;
    return true;
}

/**
 * Collect the magic resistance profiles of an actor.
 * Matches:
 *   - actor flag niks-dnd5e-tweaks.magicResistance (true / "magic" → spells & magical effects, "spell" → spells only)
 *   - item identifier from KNOWN_IDENTIFIERS (equipped & attuned for physical items)
 *   - feat name from NAME_FALLBACKS (case-insensitive)
 *
 * @param {Actor5e} actor
 * @returns {MagicResistanceProfile[]}
 */
function _getResistanceProfiles(actor) {
    const profiles = [];

    const flag = actor.getFlag?.(MODULE_ID, "magicResistance");
    if (flag) {
        profiles.push({ scope: flag === "spell" ? "spell" : "magic", abilities: null, name: "Magic Resistance (flag)" });
    }

    for (const item of actor.items ?? []) {
        let profile = KNOWN_IDENTIFIERS[identifierOf(item)];
        if (!profile && (item.type === "feat")) {
            profile = NAME_FALLBACKS.find(([pattern]) => matchesName(item.name, pattern))?.[1];
        }
        if (profile && _isItemActive(item)) profiles.push({ ...profile, name: item.name });
    }

    return profiles;
}

// ── Source detection ──────────────────────────────────────────────────

/**
 * Resolve the item and activity that caused the save: the midi-qol workflow that requested it,
 * else the roll's message configuration.
 * Falls back to the chat card containing the clicked button (inline [[/save]] enrichers).
 *
 * @param {object} config   Roll process configuration.
 * @param {object} message  Roll message configuration.
 * @returns {{ item: Item5e|null, itemType: string|null }}
 */
export function resolveSaveSource(config, message) {
    const system = message?.data?.system ?? {};
    const midiItem = getMidiSourceItem(config);
    if (midiItem) return { item: midiItem, itemType: midiItem.type ?? null };
    const safeFromUuid = uuid => {
        if (!uuid) return null;
        try {
            return fromUuidSync(uuid);
        } catch {
            return null;
        }
    };

    let item = safeFromUuid(system.item?.uuid);
    if (!item) item = safeFromUuid(system.activity?.uuid)?.item ?? null;

    if (!item && system.origin) {
        const origin = game.messages?.get(system.origin);
        item = origin?.getAssociatedItem?.() ?? null;
    }

    if (!item) {
        const cardId = config.event?.target?.closest?.("[data-message-id]")?.dataset.messageId;
        const card = cardId ? game.messages?.get(cardId) : null;
        item = card?.getAssociatedItem?.() ?? null;
    }

    // Spells cast through a Cast activity may not be resolvable, but the message sources keep their type
    return { item, itemType: item?.type ?? system.item?.type ?? null };
}

/**
 * Classify the source of a save.
 * @param {Item5e|null} item
 * @param {string|null} itemType
 * @returns {"spell"|"magicItem"|"magicFeature"|null}
 */
export function classifyMagicSource(item, itemType) {
    if (itemType === "spell") return "spell";
    if (!item) return null;

    const system = item.system ?? {};
    if ((item.type === "consumable") && MAGICAL_CONSUMABLE_TYPES.has(system.type?.value)) return "magicItem";
    if (system.properties?.has?.("mgc")) return item.type === "feat" ? "magicFeature" : "magicItem";
    return null;
}

/**
 * Whether a source category counts as magical under the configured scope setting.
 * @param {"spell"|"magicItem"|"magicFeature"} category
 * @returns {boolean}
 */
function _isCategoryEnabled(category) {
    const scope = getSetting("magicResistanceScope");
    if (category === "spell") return true;
    if (category === "magicItem") return scope !== "spells";
    return scope === "all";
}

// ── Saving throw hook ─────────────────────────────────────────────────

/**
 * dnd5e.preRollSavingThrow — fires before the roll dialog opens for any saving throw.
 *
 * @param {AbilityRollProcessConfiguration} config
 * @param {BasicRollDialogConfiguration}   _dialog
 * @param {BasicRollMessageConfiguration}  message
 */
function _onPreRollSavingThrow(config, _dialog, message) {
    try {
        if (!getSetting("enableMagicResistance")) return;

        // Concentration saves are made against damage, not against the spell
        if (config.isConcentration || config.hookNames?.includes("concentration")) return;

        const actor = config.subject;
        if (!actor) return;

        const profiles = _getResistanceProfiles(actor)
            .filter(p => !p.abilities || p.abilities.has(config.ability));
        if (!profiles.length) return;

        const { item, itemType } = resolveSaveSource(config, message);
        const category = classifyMagicSource(item, itemType);
        if (!category || !_isCategoryEnabled(category)) return;

        const profile = profiles.find(p => (p.scope === "magic") || (category === "spell"));
        if (!profile) return;

        debug(`Magic Resistance | ${actor.name} has ${profile.name} — granting advantage against ${item?.name ?? itemType} (${category})`);
        config.advantage = true;
        for (const roll of config.rolls ?? []) {
            roll.options ??= {};
            roll.options.advantage = true;
        }
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error in _onPreRollSavingThrow for Magic Resistance:", err);
    }
}

// ── Spell Resistance damage ───────────────────────────────────────────

/**
 * Whether an actor has the Abjurer's Spell Resistance (identifier, English name as fallback).
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _hasSpellResistance(actor) {
    return Boolean(findItem(actor, { identifiers: ["spell-resistance"], names: /^spell resistance$/i }, { types: ["feat"] }));
}

/**
 * Whether resistance to a damage type is ignored by the application options.
 * @param {object} options
 * @param {string} type
 * @returns {boolean}
 */
function _resistanceIgnored(options, type) {
    const ignore = options?.ignore;
    if ((ignore === true) || (ignore?.resistance === true)) return true;
    return Boolean(ignore?.resistance?.has?.(type) || ignore?.resistance?.has?.("ALL"));
}

/**
 * Whether a damage description was already resisted (by type, by "all damage" or by a special resistance).
 * @param {object} d
 * @returns {boolean}
 */
function _alreadyResisted(d) {
    const active = d.active ?? {};
    if (active.type?.resistance || active.all?.resistance) return true;
    return Object.values(active.special ?? {}).some(s => s?.resistance);
}

/**
 * dnd5e.calculateDamage — halve the damage of spells for creatures with Spell Resistance.
 * @param {Actor5e} actor
 * @param {object} damages  Damage descriptions, with the summed `amount`.
 * @param {object} options  Damage application options.
 */
function _onCalculateDamage(actor, damages, options) {
    try {
        if (!getSetting("enableMagicResistance") || !getSetting("magicResistanceSpellDamage") || isMidiActive()) return;
        if (!_hasSpellResistance(actor)) return;
        const message = options?.nd5tSource ?? options?.origin ?? options?.originatingMessage;
        const item = message?.getAssociatedItem?.() ?? null;
        if (item?.type !== "spell") return;

        let reduced = 0;
        for (const d of damages) {
            if (!(d.type in CONFIG.DND5E.damageTypes) || !(d.value > 0)) continue;
            if (_alreadyResisted(d) || _resistanceIgnored(options, d.type)) continue;
            // dnd5e halves before doubling for vulnerability: trunc(raw / 2) * 2
            const vulnerable = Boolean(d.active?.type?.vulnerability || d.active?.all?.vulnerability
                || Object.values(d.active?.special ?? {}).some(s => s?.vulnerability));
            const value = vulnerable ? Math.trunc(d.value / 4) * 2 : Math.trunc(d.value / 2);
            reduced += d.value - value;
            d.value = value;
            d.active ??= {};
            d.active.type ??= {};
            d.active.type.resistance = true;
            d.active.multiplier = (d.active.multiplier ?? 1) / 2;
        }
        if (!reduced) return;
        damages.amount = Math.max(0, damages.amount - reduced);
        debug(`Magic Resistance | Spell Resistance: ${actor.name} resists ${reduced} damage of ${item.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Magic Resistance: Spell Resistance damage failed`, err);
    }
}

/**
 * Wrapper for DamageApplicationElement#getMergedOptions: the damage tray's preview gets its roll message, so Spell
 * Resistance shows there too.
 * @param {Function} wrapped
 * @param {...any} args
 * @returns {object}
 */
function _wrapGetMergedOptions(wrapped, ...args) {
    const options = wrapped(...args);
    if (options && this.chatMessage) options.nd5tSource ??= this.chatMessage;
    return options;
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Initialize the Magic Resistance feature.
 * Called once during the "setup" phase from main.js.
 */
export function initMagicResistance() {
    Hooks.on("dnd5e.preRollSavingThrow", _onPreRollSavingThrow);
    Hooks.on("dnd5e.calculateDamage", _onCalculateDamage);
    patchMethod("dnd5e.applications.components.DamageApplicationElement.prototype.getMergedOptions",
        _wrapGetMergedOptions, "WRAPPER");
    debug("Magic Resistance | Initialized");
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableMagicResistance", item => recognizeItem(item, { identifiers: Object.keys(KNOWN_IDENTIFIERS) })
    ?? recognizeItem(item, { names: NAME_FALLBACKS.map(([pattern]) => pattern) }, { types: ["feat"] }), { key: "magicResistance" });
