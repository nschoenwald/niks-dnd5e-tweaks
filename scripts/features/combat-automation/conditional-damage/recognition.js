/**
 * Conditional Damage Bonuses: the features and spells it recognizes, for the Automation section of the item sheets.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * The bonuses look their features up inline (`feature(["frenzy"], /^frenzy$/i)`). This table repeats those lookups:
 * a new bonus also gets a row here.
 */
import { getSetting } from "../../../context.js";
import { itemRecognizer, registerRecognition } from "../../../utils/automation-registry.js";

const SETTING = "enableConditionalDamage";
const FEATS = { types: ["feat"] };
const SPELLS = { types: ["spell"] };

/** Identifier → English name pattern of the class features, species traits and feats. */
const FEATURES = {
    // core-bonuses.js, collect.js
    "sneak-attack": /sneak attack/i,
    "rakish-audacity": /rakish audacity/i,
    "genies-wrath": /^genie's (?:wrath|vessel)/i,
    "genies-vessel": null,
    "great-weapon-master": /great weapon master/i,
    "charger": /\bcharger\b/i,
    "savage-attacker": /\bsavage attacker\b/i,
    "boon-of-irresistible-offense": /\birresistible\s+offense\b/i,
    "assassinate": /^assassinate$/i,
    "foe-slayer": /^foe slayer$/i,
    // cunning-strike.js
    "cunning-strike": null,
    "devious-strikes": null,
    "supreme-sneak": null,
    "envenom-weapons": null,
    "strike-fear": null,
    "panache": null,
    "dashing-strikes": null,
    "improved-cunning-strike": /^improved cunning strike$/i,
    // feature-bonuses.js
    "hunters-prey": /^hunter's prey(?::\s*colossus slayer)?$|^colossus slayer$/i,
    "divine-strike": /^(?:blessed strikes:\s*)?divine strike$/i,
    "primal-strike": /^(?:elemental fury:\s*)?primal strike$/i,
    "divine-fury": /^divine fury$/i,
    "frenzy": /^frenzy$/i,
    "dreadful-strikes": /^dreadful strikes?$/i,
    "dread-ambusher": /^dread ambusher$/i,
    "elemental-epitome": /^elemental epitome$/i,
    "fires-burn": /^fire's burn/i,
    "frosts-chill": /^frost's chill/i,
    "lunar-form": /^lunar form$/i,
    "psionic-power": /^psionic power$/i,
    "hand-of-harm": /^hand of harm$/i,
    "eldritch-smite": /^(?:eldritch invocation:\s*)?eldritch smite$/i,
    "lifedrinker": /^(?:eldritch invocation:\s*)?lifedrinker$/i,
    "frigid-explorer": /^frigid explorer$/i,
    "boon-of-bloodshed": /^boon of bloodshed$/i,
    "ancient-might": /^ancient might$/i,
    "arcane-jolt": /^arcane jolt$/i,
    "improved-defender": /^improved defender$/i,
    "grave-touched": /^grave touched$/i,
    "metamorphosis": /^metamorphosis\b/i,
    "fists-of-fury": /^fists of fury$/i,
    // spell-bonuses.js
    "empowered-evocation": /^empowered evocation$/i,
    "disciple-of-life": /^disciple of life$/i,
    "radiant-soul": /^radiant soul$/i,
    "celestial-revelation": /^celestial revelation$/i,
    "circle-of-mortality": /^circle of mortality$/i,
    "guided-precision": /^guided precision$/i,
    "arcane-firearm": /^arcane firearm$/i,
    "alchemical-savant": /^alchemical savant$/i,
    "arcane-conduit": /^arcane conduit$/i,
    "empowered-channeling": /^empowered channeling$/i,
    "arcane-overload": /^arcane overload$/i,
    "boon-of-poison-mastery": /^boon of poison mastery$/i,
    "fury-of-the-small": /^fury of the small$/i,
    "touch-of-the-grave": /^touch of the grave$/i,
    "entropic-embrace": null
};

registerRecognition(SETTING, itemRecognizer({
    identifiers: Object.keys(FEATURES), names: Object.values(FEATURES).filter(Boolean)
}, FEATS));
registerRecognition(SETTING, itemRecognizer({
    identifiers: ["hex", "hunters-mark", "death-and-decay", "rain-of-fire"], names: /^(?:hex|hunter's mark)$/i
}, SPELLS));
registerRecognition(SETTING, itemRecognizer({ identifiers: ["lightning-launcher"], names: /lightning launcher/i }, { types: ["weapon"] }));

// Brutal Strike Automation adds the damage itself, see collect.js
const brutalStrike = itemRecognizer({ identifiers: ["brutal-strike"], names: /^brutal strike/i }, FEATS);
registerRecognition(SETTING, item => (getSetting("enableBrutalStrike") ? null : brutalStrike(item)));
