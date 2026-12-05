/**
 * Damage Hooks: which rule an item's damage carries. Pure functions (no Foundry calls at import), so they can be
 * checked against the extracted compendium data with node.
 *
 * Known items by identifier first (they also work when the description is translated), then English patterns in
 * the description (the official content is English; other languages simply don't match). Generic identifiers such as
 * `bite` or `slam` are never listed: only the text tells a Vampire's Bite from a Wolf's.
 */

/**
 * Maximum Hit Point reduction by identifier. `type`: only that damage type counts (null: all damage). `failOnly`:
 * only a failed save drains. `minimum`: the lowest maximum the reduction can leave.
 */
export const KNOWN_DRAIN = {
    "life-drain": { type: null, failOnly: true },
    "wraith-life-drain": { type: null, failOnly: true },
    "draining-kiss": { type: null, failOnly: false },
    "fell-word": { type: null, failOnly: true },
    "life-draining-root": { type: "necrotic", failOnly: true },
    "proboscis": { type: "necrotic", failOnly: false },
    "sanguine-drain": { type: null, failOnly: true },
    "consume-life": { type: "necrotic", failOnly: true },
    "drink-sapience": { type: "psychic", failOnly: true },
    "sup": { type: null, failOnly: true },
    "vampiric-longsword": { type: "necrotic", failOnly: false },
    "harm": { type: "necrotic", failOnly: true, minimum: 1 }
};

/**
 * Healing the attacker by identifier. `half`: half the damage. `temp`: Temporary Hit Points instead. `fromDrain`: the
 * amount the maximum was reduced by. `critOnly`: only when the attack roll was a 20.
 */
export const KNOWN_LIFESTEAL = {
    "vampiric-touch": { type: "necrotic", half: true },
    "enervation": { type: "necrotic", half: true },
    "life-draining-root": { fromDrain: true, type: "necrotic" },
    "proboscis": { fromDrain: true, type: "necrotic" },
    "sanguine-drain": { fromDrain: true, type: null },
    "consume-life": { fromDrain: true, type: "necrotic" },
    "drink-sapience": { fromDrain: true, type: "psychic" },
    "sup": { fromDrain: true, type: null },
    "consume-energy": { type: "necrotic" },
    "psychic-drain": { type: null },
    "devouring-plague": { type: "necrotic" },
    "sword-of-life-stealing": { type: "necrotic", temp: true, critOnly: true, exclude: ["construct", "undead"] }
};

/** Effects that end when the creature takes damage, by the identifier of the item they came from. */
export const KNOWN_END = new Set([
    "sleep", "hypnotic-pattern", "catnap", "sleep-breath", "sleep-gaze", "narcotize", "song-of-nyalotha", "charming",
    "fey-melody", "freezing-trap", "hypnotic-presence", "friends", "sequester"
]);

/** Items whose Unconscious condition (only that) ends when the creature takes damage. */
export const KNOWN_WAKE = new Set([
    "drow-poison", "oil-of-taggit", "essence-of-ether", "lolths-sting", "spiders-sting", "symbol", "eyebite"
]);

/**
 * Plain text of a description: enrichers become placeholders, `&Reference[x]{label}` its label, tags are removed.
 * @param {string} html
 * @returns {string}
 */
export function plainText(html) {
    return String(html ?? "")
        .replace(/\[\[\/save[^\]]*\]\]/gi, "saving throw")
        .replace(/\[\[[^\]]*\]\](?:\{([^}]*)\})?/g, (m, label) => label ?? "X")
        .replace(/&(?:amp;)?Reference\[([^\]\s]*)[^\]]*\](?:\{([^}]*)\})?/g, (m, id, label) => label ?? id)
        .replace(/@UUID\[[^\]]*\](?:\{([^}]*)\})?/g, (m, label) => label ?? "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/[’‘]/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * A damage type key from a word in the text, or null.
 * @param {string|undefined} word
 * @param {Set<string>} damageTypes
 * @returns {string|null}
 */
function _type(word, damageTypes) {
    const key = String(word ?? "").toLowerCase();
    return damageTypes.has(key) ? key : null;
}

const DRAIN_PATTERN = /hit points? maximum (?:decreases|is reduced) by an amount equal to (?:the |that )?(?:(\w+) )?damage(?: (?:taken|it took|dealt|the target took|it takes))?/i;

/**
 * The maximum Hit Point reduction an item's text describes.
 * @param {string} text  Plain text.
 * @param {Set<string>} damageTypes
 * @returns {{type: string|null, failOnly: boolean, minimum?: number}|null}
 */
export function parseDrain(text, damageTypes) {
    const match = DRAIN_PATTERN.exec(text);
    if (!match) return null;
    const before = text.slice(0, match.index);
    const sentenceStart = before.lastIndexOf(".") + 1;
    const sentence = text.slice(sentenceStart, match.index);
    // 2024 Monster Manual: the last "Failure:" / "Success:" / "Failure or Success:" label before the rule decides
    const labels = [...before.matchAll(/\b(Failure or Success|Failure|Success|Hit)\s*:/gi)];
    const label = labels.at(-1)?.[1]?.toLowerCase() ?? "";
    const failOnly = (label === "failure")
        || /on a failed save|must succeed on[^.]*\bor\b|if (?:it|the target) fails/i.test(sentence);
    const result = { type: _type(match[1], damageTypes), failOnly };
    if (/can(?:no|')t reduce (?:a |the )?target's hit points? maximum below 1/i.test(text)) result.minimum = 1;
    return result;
}

const LIFESTEAL_PATTERN = /(?<!target |creature )(?:regains?|gains?) (?:a number of )?(temporary )?hit points equal to (half )?(?:the |that )?(?:amount(?: of)? )?(?:(\w+) )?(damage|amount)\b/i;

/**
 * The healing of the attacker an item's text describes.
 * @param {string} text  Plain text.
 * @param {Set<string>} damageTypes
 * @returns {{type: string|null, half: boolean, temp: boolean, fromDrain: boolean, critOnly: boolean,
 *            exclude: string[]}|null}
 */
export function parseLifesteal(text, damageTypes) {
    const match = LIFESTEAL_PATTERN.exec(text);
    if (!match) return null;
    const word = match[3]?.toLowerCase();
    // "equal to the extra damage dealt": only part of the damage, which the applied total doesn't tell apart
    if (word === "extra") return null;
    // A choice between several benefits (Ravenloft's Vampiric Bite) stays with the player
    if (/in one of the following ways/i.test(text)) return null;
    // "regains Hit Points equal to half its Hit Point maximum" isn't damage-based
    if (word && !damageTypes.has(word) && (match[4].toLowerCase() === "amount")) return null;
    const fromDrain = (match[4].toLowerCase() === "amount") && !word && /\bthat\b/i.test(match[0]);
    return {
        type: _type(word, damageTypes),
        half: Boolean(match[2]),
        temp: Boolean(match[1]),
        fromDrain,
        critOnly: /\broll(?:s|ed)? a 20 on the (?:d20 for the )?attack roll/i.test(text),
        exclude: parseExcludedTypes(text)
    };
}

/**
 * Creature types a rule doesn't work on ("if the target isn't a Construct or an Undead").
 * @param {string} text
 * @returns {string[]}
 */
export function parseExcludedTypes(text) {
    const match = /(?:isn't|is not|that isn't) (?:a |an )?(construct|undead)(?: or (?:a |an )?(construct|undead))?/i.exec(text);
    return match ? [match[1], match[2]].filter(Boolean).map(t => t.toLowerCase()) : [];
}

/**
 * What taking damage does to the effects an item's text describes: "end" (the whole effect), "wake" (only the
 * Unconscious condition), or null.
 * @param {string} text  Plain text.
 * @returns {"end"|"wake"|null}
 */
export function parseEndOnDamage(text) {
    if (/\b(?:wakes? up|awakens|wakes?) if (?:it|the target|the creature) takes (?:any )?damage|unconscious\b[^.]{0,80}(?:which ends early if (?:the target|it) takes (?:any )?damage|until it takes damage)/i.test(text)) {
        return "wake";
    }
    if (/(?:spell|effect|condition) ends (?:early )?(?:for|on) (?:an affected creature|the target|a target|it|that creature) if it takes (?:any )?damage|(?:spell|effect) ends (?:early )?if the target takes (?:any )?damage|or until it takes damage|until it takes damage,|or the target takes damage|if the creature takes any damage, the \w+ condition from/i.test(text)) {
        return "end";
    }
    return null;
}
