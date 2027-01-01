## Conditions

### Prone Rules
The system only stops Prone creatures from flying, climbing or swimming. This feature adds the rest of the Prone rules. Each rule can be turned off on its own:
* **Crawl While Prone**: A Prone token switches to the **Crawl** movement action, and back to what it used before once it stands up. Walking while Prone costs 1 extra foot per foot, just like crawling, so a creature with 30 ft of Speed can crawl 15 ft. Follows the system's *Movement Automation* setting: with automation off, movement costs are left alone.
* **Standing Up Costs Half Speed**: Removing Prone on the creature's own turn in combat costs half its Speed (rounded down), or only 5 feet with the *Athlete* feat. The cost is added to the first step the creature takes after standing up, so the ruler shows it and the system's speed limit counts it. Undoing that move gives the movement back, and the next move pays it again. A player can't remove Prone without enough movement left this turn (or with a Speed of 0) and gets a message instead; the GM gets a warning but can still remove it. Outside combat, or on another creature's turn, standing up is free.
* **Prone Attack Rolls**: A Prone attacker has Disadvantage on attack rolls. An attack roll against a Prone creature has Advantage if the attacker is within 5 feet of it (measured between the closest spaces, including height), and Disadvantage otherwise. Both apply together, so a Prone creature attacking a Prone creature next to it rolls normally. The roll dialog opens with the right mode already selected. Only applied when the attack has a single target. Switched off while Automated Conditions 5e or midi-qol's optional *Condition Rules* are active, which handle this themselves.

### Condition Advantage & Disadvantage
The system applies the movement, check and save parts of conditions, but not what they do to attack rolls, critical hits or Strength and Dexterity saves. This feature adds the Advantage and Disadvantage, so the roll dialog opens with the right mode already selected. When both apply, they cancel out as usual. Rules that depend on the target are only applied when the attack has a single target. Each condition can be turned off on its own:
* **Blinded & Invisible**: A creature that can't see its target attacks with Disadvantage. An attack against a creature that can't see the attacker has Advantage. Blinded creatures can't see anyone, and Invisible creatures can't be seen. *Blindsight* sees through both, and *Truesight* and *See Invisibility* see Invisible creatures, each only within its range. Walls and light aren't checked. Without a single target, a Blinded attacker still has Disadvantage and an Invisible one Advantage.
  * **Umbral Sight** (Gloom Stalker): With [Nik's Vision 5e](https://github.com/nschoenwald/niks-vision-5e) (14.6.1 or newer), a character with this feature can't be seen while it is entirely in darkness and its token shows the effect *Unseen by Darkvision*. It attacks with Advantage, and attacks against it have Disadvantage. *Blindsight*, *Truesight*, the Warlock's *Devil's Sight*, and *See Invisibility* together with Darkvision see it within their range. Needs the *Umbral Sight Effect* setting of Nik's Vision 5e (on by default) and a single target.
* **Restrained**: A Restrained creature attacks with Disadvantage, and attacks against it have Advantage.
* **Paralyzed, Petrified, Stunned & Unconscious**: Attacks against these creatures have Advantage. (An Unconscious creature is also Prone, so **Prone Attack Rolls** adds Disadvantage from more than 5 feet away, and the two cancel out, as the rules say.)
* **Poisoned, Exhaustion & Encumbrance**: A Poisoned creature attacks with Disadvantage. The same goes for 2014 exhaustion level 3, and for Heavily Encumbered (variant encumbrance) on Strength, Dexterity and Constitution attacks. The system lists these but only applies the ability check part.
* **Frightened**: A Frightened creature has Disadvantage on attack rolls and ability checks, including skills, tools and initiative. This applies whether or not the source of its fear is in sight.
* **Grappled (2024)**: With the 2024 rules, a Grappled creature attacks anyone but its grappler with Disadvantage. The grappler is the creature whose item or effect applied Grappled. If you set Grappled by hand from the token HUD, the grappler is unknown and nothing is applied.
* **Dodging**: Attacks against a Dodging creature have Disadvantage if it can see the attacker. As in the system, Dodging ends while the creature is Incapacitated or can't move.
* **Critical Hits Within 5 Feet**: A hit against a Paralyzed or Unconscious creature is a critical hit if the attacker is within 5 feet of it. A miss stays a miss, and a natural 1 still misses. The attack card shows the hit as critical and the damage dialog opens with **Critical** selected. Only applied when the attack has a single target. With midi-qol, the workflow's own hit check decides, and its damage is rolled as critical.
* **Failed Strength & Dexterity Saves**: Paralyzed, Petrified, Stunned and Unconscious creatures fail Strength and Dexterity saving throws automatically. The dice are still rolled, but the total counts as 0, a natural 20 isn't critical, and the chat card adds the reason (e.g. *fails automatically: Paralyzed*). Works for saves rolled from chat cards, the sheet and midi-qol.

Prone is under [Prone Rules](#prone-rules). Immunity to a condition is respected. The whole feature is switched off while Automated Conditions 5e or midi-qol's optional *Condition Rules* are active. **Blinded & Invisible** is also switched off while midi-qol's *Invisible Advantage* rule is on, which handles both through token vision.

### Pack Tactics
Creatures with *Pack Tactics* (wolves, kobolds, jackals, Summon Beast's spirit and many other creatures) have Advantage on an attack roll against a creature when one of their allies is within 5 feet of it and isn't Incapacitated.
* **Allies**: Creatures on the attacker's side (player characters always count as friendly, others by token disposition), the same check as Sneak Attack. Hidden tokens, dead creatures and creatures at 0 Hit Points don't help.
* **Needs** a single target. Summon Beast's *Pack Tactics (Land and Water Only)* doesn't apply while the spirit can fly.
* **Recognized** by the identifier `pack-tactics` or the name *Pack Tactics*. Homebrew: actor flag `flags.niks-dnd5e-tweaks.packTactics` = `true`. See [Homebrew Flags](#homebrew-flags).

### Bloodied Fury & Blood Frenzy
Advantage that depends on missing Hit Points:
* **Bloodied Fury** (boars, quaggoths and others): Advantage on attack rolls while the creature is Bloodied.
* **Bloodied Frenzy** (berserkers and others): the same, and also on saving throws, unless the feature's text only names attack rolls.
* **Blood Frenzy** (sahuagin, sharks and others): Advantage on attack rolls against a creature that doesn't have all its Hit Points. Needs a single target. The 2014 version only counts for melee attacks.
* **Recognized** by identifier or English name. Homebrew: actor flags `flags.niks-dnd5e-tweaks.bloodiedFury` and `flags.niks-dnd5e-tweaks.bloodFrenzy` = `true`. See [Homebrew Flags](#homebrew-flags).

### Dodging Ends on Your Turn
Dodging lasts until the start of the dodging creature's next turn, as the rules say. D&D 5e's Dodging status has no duration of its own, so Dodging turned on in the token HUD stays until someone removes it, and the SRD Dodge effect ends at the start of the turn of whoever applied it rather than of the creature that is dodging.

* **Which effects**: new effects on a creature that give the Dodging status, from the token HUD, the Dodge action or a feature. An effect with a length of its own (e.g. 1 minute) or another chosen end keeps it.
* **When it ends**: at the start of the creature's next turn; Dodging taken during its own turn lasts through the round. Out of combat it ends when game time passes. A companion that acts on its summoner's turn stops dodging at the start of the summoner's turn.
* Dodging that was already active before the feature was on isn't changed. **Disable Active Effect Expiry** stops this ending too, like every other effect duration.

### Condition Save Advantage
Traits, features, items and spells that give Advantage on saving throws to avoid or end a condition apply it to the roll.
* **Sources**: *Brave*, *Fey Ancestry*, *Dwarven Resilience*, *Duergar Resilience*, *Psychic Defenses*, *Beguiling Twist*, *Steel Will*, monster traits (*Dark Devotion*, *Poison Tolerant*, *Multiple Heads*, …), *Necklace of Adaptation*, *Periapt of Health*, *Belt of Dwarvenkind*, and species traits from Forge of the Artificer and World of Warcraft. *Susceptible to Charm* gives Disadvantage. Items count only while equipped (and attuned when required).
* **Effects on the creature**: *Antitoxin*, *Protection from Poison*, *Aura of Purity* and *Countercharm* count while their effect is on the creature.
* **Which saves**: The condition comes from the effects the save's spell or feature applies (Hold Person → Paralyzed, Cause Fear → Frightened, a poison → Poisoned). Saves from [Repeat Saves at End of Turn](#repeat-saves-at-end-of-turn) are checked against the effect they would end. A save without such an effect gets nothing.
* **Homebrew**: actor flags `flags.niks-dnd5e-tweaks.conditionSaveAdvantage` / `conditionSaveDisadvantage` with condition ids, comma-separated (e.g. `charmed, frightened`). See [Homebrew Flags](#homebrew-flags).

### Ranged Attacks in Close Combat
When you make a ranged attack roll (with a ranged or thrown weapon, a spell, or any other ranged attack) while an enemy is within 5 feet of you, the roll has Disadvantage, so the roll dialog opens with it already selected. It works without a target.
* **Enemies**: Tokens with the opposite disposition: Hostile and Secret tokens are enemies of Friendly and Neutral ones, Friendly tokens are enemies of Hostile ones. Tokens hidden by the GM, objects such as vehicles, and creatures at 0 HP don't count.
* **Can see you, not Incapacitated**: An enemy who is Blinded (without Blindsight), can't see you because you are Invisible or hidden by *Umbral Sight* (see [Condition Advantage & Disadvantage](#condition-advantage--disadvantage)), or stands behind a wall doesn't count. Neither does one that is Incapacitated, Paralyzed, Petrified, Stunned, Unconscious or Dead. Otherwise, light isn't checked.
* **Feats**: *Crossbow Expert* lifts it for crossbows (the 2014 version for all ranged attacks), *Sharpshooter* (2024) for Ranged weapons, *Spell Sniper* (2024) for spell attacks, and *Gunner* for firearms.
* **Thrown weapons**: The check uses the attack mode the roll starts with (the one used last, or the one [Thrown Attack Mode](#thrown-attack-mode) picks). If you switch a weapon from *Thrown* to a melee mode in the roll dialog, set the mode back to Normal by hand.

Switched off while Automated Conditions 5e or midi-qol's optional *Nearby Foe* rule are active, which apply the same rule.

### Long Range Disadvantage
When you attack with a ranged weapon, or with a thrown weapon in the *Thrown* attack mode, and your target is beyond the weapon's normal range but still within its long range (e.g. 25 to 60 feet for a *Dagger*, 20/60), the roll has Disadvantage, so the roll dialog opens with it already selected. Targets beyond long range get nothing extra. Melee attack modes are never affected; [Thrown Attack Mode](#thrown-attack-mode) picks *Thrown* for you when the target is out of reach.
* **Distance**: Measured between the closest spaces of the two tokens, including elevation, in the scene's grid units.
* **Single target**: Only checked when the attack has exactly one target.
* **Sharpshooter**: The 2024 feat lifts it for Ranged weapons, the 2014 feat for all ranged weapon attacks, thrown ones included.
* Weapons without a long range, and attacks whose activity overrides the weapon's range, aren't affected.
* **Attack mode**: The check uses the mode the roll starts with. If you change the mode in the roll dialog, adjust Disadvantage by hand.

Switched off while Automated Conditions 5e or midi-qol's *Check Range* mechanic are active, which handle long range themselves.

### Auto-Rotate Prone / Unconscious / Dead Tokens
Automatically tilts tokens when given the Prone, Unconscious or Dead condition, and restores them to 0° once the last of them ends. Fully compatible with locked rotation and unlinked tokens.
* **Rotation**: Prone & Unconscious and Dead each have their own setting: 90° clockwise (the default for both) or 90° counter-clockwise. Dead wins when a creature has both. Changing a setting turns the tokens on the scene the GM is viewing right away; other scenes follow when the GM opens them.
* **Manual rotations are kept**: A token you rotated yourself (for example to 180°) isn't turned back upright.

### Condition Immunity Notice
D&D 5e lets you apply a condition to a creature that is immune to it without a word: the condition sits on the creature but does nothing. Now whoever applies it gets a notification, for example "Skeleton is immune to Poisoned. The condition has no effect.", whether it was applied from the Token HUD or from a chat card's effects. Several creatures immune to the same condition share one notification. With Nik's Effects Panel 14.11.0 or newer, the panel shows such a condition with a shield, marked as suppressed by immunity.

## Concentration & Incapacitation

### Auto-Roll / Prompt Concentration Saves
Prompts or rolls concentration saves (DC 10 or half damage) when a concentrating creature takes damage. It follows the system's own rules for when a save is due, so no save is rolled when the system skips one (for example when a Wild Shape or Polymorph ends, or when only the creature's maximum HP drops). A creature reduced to 0 HP isn't asked for a save either.
* **Player Ownership**: Prompts are delivered directly to the connected player owning the character.
* **Concentration Badges**: Chat cards feature an interactive **"Concentrating on: [Spell]"** badge with sheet shortcuts.
* **One-Click End**: Appends an **End Concentration** button directly to roll cards. It switches to "Concentration Ended" for everyone as soon as concentration ends, however it ended.
* **Boon of the Iron Mind**: Automatically exempts characters with *Unshakable Focus*.
* *Sub-settings*: **Fast-Forward Rolls** (NPCs Only, All, Players Only, Never), **Auto-End Concentration on Failure**.

### Mage Slayer: Concentration Disadvantage
Deals damage to a concentrating creature from an attacker with the Mage Slayer feat -> concentration save is automatically rolled with Disadvantage (or cancels with Advantage). Fully synchronized across clients and supports unlinked tokens. The disadvantage applies only to the next concentration save, and it lapses if no save is rolled within 2 minutes of the damage.
* **Homebrew**: give any attacker the feat with the actor flag `flags.niks-dnd5e-tweaks.mageSlayer` = `true`. See [Homebrew Flags](#homebrew-flags).

### Auto-End Concentration & Class Features
* **Auto-End Concentration**: Ends concentration when gaining Incapacitated, Unconscious, Dead, Paralyzed, Petrified, or Stunned (respecting Boon of the Iron Mind rules). Works for each unlinked token separately, even when several fall at once.
* **Auto-End Class Features**: Automatically ends Barbarian Rage, Wrath of the Sea, Starry Form, Bladesong, Cloak of Shadows, Superior Defense, Unbreakable Majesty, Elemental Attunement, Draconic Flight, Divine Sense, Animated Shield, Form of Dread, Wrath of the Wild, Eerie Token's Remote Viewing, Boon of the Bright Sun, Shadowform on incapacitating conditions. Persistent Rage (level 15+) and the 2014 Rage only end on Unconscious or Dead. When Boon of the Bright Sun ends (this way or because you switch it off), its Daylight Presence area is removed from the scene too. Remote Viewing ignores the Incapacitated condition it gives you, and ending it destroys the token as the rules say. Effects these features put on other creatures, Wild Shape and summons aren't ended. Effects are disabled rather than deleted. Starry Form from the Player's Handbook content 3.0 (where you pick the constellation when assuming the form) is ended the same way as dismissing it, so the next use starts the form again. Wrath of the Sea only puts an effect on the druid from level 10 (Stormborn); below that there is nothing on the druid to end. Works for each unlinked token separately, even when several fall at once.

## Class Features & Spells

### Magic Resistance Automation
Creatures with **Magic Resistance** automatically roll saving throws against spells and magical effects with Advantage. Works when the save is rolled from a spell's or feature's chat card (including inline save links in chat). The roll dialog opens with Advantage pre-selected, and Disadvantage still cancels it out as usual.
* **Recognized Features**: Magic Resistance (monsters, Yuan-ti, Satyr), Spell Resistance (School of Abjuration, spells only), Gnome Cunning (2014, Intelligence, Wisdom and Charisma saves only) and an equipped, attuned Mantle of Spell Resistance (spells only). Homebrew features named "Magic Resistance" or "Spell Resistance" are recognized too.
* **Spell Resistance Damage**: Creatures with the Abjurer's Spell Resistance also have resistance to the damage of spells, shown in the damage tray and applied with the damage (also from the Player Damage Prompt and the chat card's right-click menu). Damage types they already resist aren't halved again. Can be turned off with the **Spell Resistance Damage** sub-setting. With midi-qol, give the creature midi-qol's spell damage resistance instead.
* **Homebrew Flag**: Give any actor Magic Resistance with an Active Effect or flag `flags.niks-dnd5e-tweaks.magicResistance` = `true` or `magic` (spells and magical effects) or `spell` (spells only). See [Homebrew Flags](#homebrew-flags).
* **Magical Monster Abilities**: Tick the **Magical** property on a monster feature (for example a Banshee's Wail) to make Magic Resistance apply against it. Breath weapons, claws and other mundane abilities are not affected.
* **Not Affected**: Concentration saves, death saves, and saves rolled from the character sheet without a source. Use the Retroactive Advantage buttons for edge cases.
* *Sub-settings*: **What Counts as Magical** (Spells Only, Spells & Magic Items, Spells, Magic Items & Magical Features).

### Guiding Bolt Automation
A creature hit by *Guiding Bolt* is marked until the end of the caster's next turn, and the next attack roll against it has Advantage.
* **Advantage**: An attack roll against a single creature with the Guiding Bolt effect, by anyone, has Advantage: the roll dialog opens with Advantage selected, and Disadvantage still cancels it out. That attack uses up the effect, hit or miss.
* **Marking**: The spell's own effect (Player's Handbook) is applied with the damage by [Apply Attack Effects with Damage](#apply-attack-effects-with-damage) or midi-qol, or by hand from the effect tray. When neither applies it (both off, or a Guiding Bolt without an effect), this feature puts the effect on the creature when the damage is applied, not on a recorded miss. A new Guiding Bolt from the same caster replaces the old mark.
* The effect ends at the end of the caster's next turn (dnd5e's own expiry), or when time passes outside combat.

### Combat Marks
Many features of the official books put an effect on a creature that only marks it: Faerie Fire's *Outlined*, *Vow of Enmity*, Vicious Mockery's *Mocked*, Goading Attack's *Goaded* and others. The books' notes say these effects are only there for tracking and don't apply the Advantage or Disadvantage. With this feature they do: the roll dialog opens with the right button already selected, and Disadvantage still cancels Advantage as usual.

| Effect | What it does |
|---|---|
| *Faerie Fire* (Outlined) | Attack rolls against the creature have Advantage if the attacker can see it, and it can't benefit from Invisible. |
| *Starry Wisp* (Illuminated) | The creature can't benefit from Invisible. |
| *Vow of Enmity* | The paladin has Advantage on attack rolls against the creature. |
| *Crusher* (critical hit) | Attack rolls against the creature have Advantage. [Crusher & Slasher](#crusher--slasher) applies the effect. |
| *Clairvoyant Combatant* | The warlock has Advantage on attack rolls against the creature, and it has Disadvantage on attack rolls against the warlock. |
| *Distracting Strike* | The next attack roll against the creature by anyone but the Battle Master has Advantage. |
| *Feinting Attack*, *Lords' Alliance Agent* (Reassert Honor) | The source's next attack roll against the creature has Advantage. |
| *Vicious Mockery* (Mocked) | The creature's next attack roll has Disadvantage. |
| *Boon of Bloodshed* (Killer's Fortune) | Your next attack roll has Advantage. |
| *Goading Attack*, *Compelled Duel*, *Steps of the Fey* (Taunted), *Thunder Pulse*, *Panache* (Goad), *Spiritual Protectors* (Distract) | The creature has Disadvantage on attack rolls against anyone but the source (for Spiritual Protectors, also not against other Barbarians with that feature). |
| *Lightning Launcher* (Glimmering), *Multiattack Defense* | The creature has Disadvantage on attack rolls against the source. |
| *Blur* | Attack rolls against you have Disadvantage, unless the attacker has Blindsight or Truesight reaching you. |
| *Protection* (fighting style) | Attack rolls against the protected creature have Disadvantage while the protector is within 5 feet of it. |
| *Protection from Evil and Good* | Aberrations, Celestials, Elementals, Fey, Fiends and Undead have Disadvantage on attack rolls against the creature. |
| *Spirit Lantern* (Ward Ally) | Attack rolls against the creature have Disadvantage. |
| *Tyro of the Gauntlet* (Vigilant) | The next attack roll against you has Disadvantage. |
| *Eldritch Strike* (Struck) | The creature's next saving throw against a spell of the Eldritch Knight has Disadvantage. |
| *Elder Champion* (Diminished Defiance) | The creature has Disadvantage on saving throws against the paladin's spells and Channel Divinity options. |
| *Staff of Withering* (Withered) | Disadvantage on Strength and Constitution checks and saving throws. |
| *Deck of Many Things* (Fool) | Disadvantage on attack rolls, ability checks and saving throws. |

* **Used up**: marks that last for one roll (*next* attack roll or save) are removed by that roll, whether it hits or misses. Removing a mark from a creature you don't own needs a GM online.
* **Which roll**: rules that depend on who attacks whom (only the source, or anyone but the source) need an attack with a single target. Rules for any attacker or target also work without one.
* **Recognized**: by the item the effect came from and the effect itself, so it works in every language. Effects whose source item is gone are recognized by their English name. A copy of the marker on the feature's own item (Crusher and Goading Attack keep theirs enabled there) doesn't count against its owner.
* **Invisible**: Creatures outlined by *Faerie Fire* or *Starry Wisp* don't count as Invisible for [Condition Advantage & Disadvantage](#condition-advantage--disadvantage) and [Ranged Attacks in Close Combat](#ranged-attacks-in-close-combat).
* **Homebrew**: give any effect the flag `flags.niks-dnd5e-tweaks.combatMark` with the rule's id (the item identifier in the table, e.g. `faerie-fire`, `vow-of-enmity`, `goading-attack`, `blur`) to make it work the same way. The source of the effect is the creature whose item applied it. See [Homebrew Flags](#homebrew-flags).
* **Not automated**: *Sanctuary*, *Mirror Image* and the Charmed / Frightened part of *Protection from Evil and Good*.

### Target-Aware Activity Choice
*Toll the Dead* picks its activity from the target instead of asking: d12 damage against a creature that is missing any Hit Points, d8 against one at full Hit Points.
* **Needs** a single target. With none or several, the activity dialog opens as usual; Shift-click still skips it.

### Last Charge Roll
When a wand, staff or rod spends its last charge, the d20 from its description is rolled and posted to chat with the outcome.
* **On a 1**: the message says what happens (crumbles, vanishes, becomes nonmagical, or the Staff of Power keeps only its +2). The item isn't deleted or changed: apply it as the table decides.
* **On a 20**: the *Staff of Power* (1d8 + 2) and the *Staff of the Magi* (1d12 + 1) regain charges automatically.
* **Recognized**: the official wands, staffs and rods by identifier, items whose English description says to roll a d20 after the last charge, and homebrew items with the flag `flags.niks-dnd5e-tweaks.lastCharge` (`"destroyed"`, `"nonmagical"` or `true`, see [Homebrew Flags](#homebrew-flags)). Recharging and resting don't trigger it.

### Circle of Power Automation
While inside a **Circle of Power** aura, the caster and their allies roll saving throws against spells and magical effects with Advantage. When they succeed on such a save against damage that a save halves, they take no damage instead of half.
* **The Aura**: The 2024 Player's Handbook spell already gives creatures inside the aura a "Circle's Power" effect, and removes it when they leave. Other versions of the spell (homebrew or imported, with the identifier `circle-of-power` and a 30-foot area) get the same aura from this module.
* **Damage**: The chat card's damage tray shows 0 damage for creatures in the aura that saved. If you change the multiplier by hand, your choice wins.
* **What Counts as Magical**: spells, magic items (items with the Magical property, potions, scrolls, wands and rods) and features with the Magical property.
* **Not Affected**: Concentration saves, and the Full/Half buttons of the Player Damage Prompt.

### Holy Aura Automation
Creatures the caster protects with **Holy Aura** have Advantage on all saving throws, and other creatures have Disadvantage on attack rolls against them. When a Fiend or Undead hits a protected creature with a melee attack, the spell's Constitution save is rolled against the attacker automatically as soon as the attack's damage is rolled, and the Blinded condition is applied from its chat card as usual. The module doesn't compare the attack with the target's AC, so an attack that hits although Foundry counts it as a miss (cover set wrong, a forgotten bonus) triggers the save once its damage is rolled.
* **Choosing Creatures**: Apply the spell's effect ("Holy Protection" in the 2024 Player's Handbook) from its chat card to the creatures you choose, as before.
* **Inside the Aura Only**: While the spell's area is on the scene, a protected creature only benefits while its token is inside it.
* **The Save**: The active GM rolls the save card publicly, without spending a spell slot. The attacker rolls its save from the card.
* **Recognized Effects**: effects from a spell with the identifier `holy-aura` (or named "Holy Aura"), effects named "Holy Protection" or "Holy Aura", and any effect with the flag `flags.niks-dnd5e-tweaks.holyAura`. See [Homebrew Flags](#homebrew-flags).
* **Not Affected**: attacks with several targets at once (one roll can't have Disadvantage for some targets only).

### Evasion Automation
A creature with **Evasion** takes no damage when it succeeds on a Dexterity save against damage that a save halves, and only half damage when it fails.
* **Who Benefits**: creatures with the Evasion or Leading Evasion feature (identifier `evasion` or `leading-evasion`), including monsters, and any creature with the flag `flags.niks-dnd5e-tweaks.evasion` (see [Homebrew Flags](#homebrew-flags)). Not while Incapacitated or at 0 HP.
* **Damage Tray**: the chat card's tray shows the reduced damage as soon as the creature has rolled its save. If you change the multiplier by hand, your choice wins.
* **Player Damage Prompt**: creatures with Evasion get Half (failed save) and 0 (saved) buttons instead of Full and Half.
* **Saves With a Choice of Ability**: the tray checks which ability the creature actually rolled. The Player Damage Prompt only adjusts its buttons for Dexterity-only saves.
* **Not Automated**: Leading Evasion's option to share the benefit with creatures within 5 feet.

### Death Ward Automation
The first time a creature under **Death Ward** would drop to 0 HP, it drops to 1 HP instead, the spell's effect is removed, and a chat message says so.
* **Recognized Effects**: the effect the spell applies (named "Protection from Death" in the 2024 Player's Handbook, or "Death Ward"), effects that come from a spell with the identifier `death-ward`, and any effect that sets the flag `flags.niks-dnd5e-tweaks.deathWard`. See [Homebrew Flags](#homebrew-flags).
* **Undead Fortitude**: a creature with both uses Death Ward first and doesn't roll.
* **Not automated**: the second part of the spell, which negates effects that kill instantly without dealing damage. Remove the effect by hand when that happens.

### Area Spell Automation
*Called Damage Emanation Automation before 14.120.0.* Handles the "enters the area or ends its turn there" rule of area spells, whether they deal damage or not: emanations such as *Spirit Guardians*, *Conjure Woodland Beings*, *Cacophonic Shield*, *Dirge* and *Yolande's Regal Presence*, and placed areas and walls such as *Moonbeam*, *Cloudkill*, *Doomtide*, *Web* and *Wall of Fire*:
* **Damage Rolled by the Caster's Player**: When the GM triggers an area (automatically or from the prompt card), the save card is posted as before, but the damage roll dialog opens for the caster's player, not the GM. Damage-only spells (*Cloud of Daggers*, *Wall of Fire*) always ask them; spells with a save follow the player's own **Auto-Open Damage Dialog for Saves** setting (otherwise they use the card's Damage button). Upcasting is kept. If the caster's player isn't online, or with midi-qol, the triggering client rolls as before.
* **When Something Is Missing**: If a spell on the list has no save or damage activity, the caster gets a notice when placing its area, instead of the area silently doing nothing. If an area's activity disappears (the spell was removed and added back, or replaced by another version), the caster's spell with the same identifier or name is used and the area is repaired. If that fails, or a hand-drawn area has neither a Spell nor an Activity, the GM gets a notice the first time a creature triggers it.
* **Players and GMs**: Players can cast the spells too. Only a GM may create an area that already contains automation, so the GM's client adds it right after a player places the area. A GM must be online for that; otherwise the player gets a notice and the area is placed without automation.
* **Spells Covered by Default**: *Blade Barrier*, *Cacophonic Shield*, *Cloud of Daggers*, *Cloudkill*, *Conjure Woodland Beings*, *Consecration*, *Control Water* (Whirlpool only), *Cordon of Arrows*, *Dirge*, *Doomtide*, *Evard's Black Tentacles*, *Forbiddance*, *Grease*, *Grave Ground*, *Gust of Wind*, *Hand of Gul'dan*, *Hunger of Hadar*, *Incendiary Cloud*, *Insect Plague*, *Jallarzi's Storm of Radiance*, *Lightning Ring*, *Moonbeam*, *Rain of Fire*, *Sleet Storm*, *Spellfire Storm*, *Starfall*, *Spirit Guardians*, *Stinking Cloud*, *Wall of Fire*, *Wall of Thorns*, *Web* and *Yolande's Regal Presence*.
* **Spells from Other Books**: *Lightning Ring* and *Grave Ground* (Arcana Unleashed) and *Spellfire Storm* (Heroes of Faerûn). *Grave Ground* only affects enemies, as written (any spell set to affect enemies skips creatures on the caster's side). *Spellfire Storm*'s save when a creature in the area casts a spell isn't automated. From World of Warcraft: *Hand of Gul'dan*, *Rain of Fire* (the Cylinder can be moved), *Starfall* (damage equal to your Druid level for a creature entering or ending its turn there) and *Consecration* (creatures of your choice starting their turn in it).
* **Hunger of Hadar**: Two behaviors: Cold damage for a creature starting its turn in the area, and the Acid save for a creature ending its turn there. Cast with a higher slot, only one of them gets the extra dice: the casting dialog asks whether it's the Cold or the Acid damage (Cold if the dialog is skipped). The choice only appears when the spell's damage actually grows with the slot level, so the 2014 version, which doesn't upcast, never asks.
* **Cordon of Arrows**: Each creature other than you that enters the area or ends its turn there uses one piece of ammunition: 4, plus 2 for each slot level above 2nd. The area is removed when the last piece is used, and the behavior's **Uses Left** field shows how many remain. Counting needs a GM online.
* **Triggers**: A creature enters the area, the area moves into a creature's space (an emanation moving with its caster, or *Moonbeam* being moved), or a creature ends its turn inside it. Some spells use other triggers, as written: *Web* and *Sleet Storm* trigger when a creature enters or starts its turn inside, *Stinking Cloud* only at the start of a turn, *Gust of Wind* only at the end of a turn. Turns the GM passes over by jumping ahead in the combat tracker don't count as starting or ending a turn inside. Start and end of turn triggers need a GM online (Foundry only reports them to a GM).
* **Saves, Damage or Both**: The spell's own activity is used. Spells with a save (*Spirit Guardians*, *Grease*) show the save card. Spells that deal damage without a save (*Cloud of Daggers*, *Wall of Fire*, *Forbiddance*) roll their damage against the triggered creatures.
* **Who Is Affected**: An emanation centered on the caster never affects the caster. Placed areas such as *Moonbeam* and *Cloudkill* affect every creature inside, including the caster and their allies, as written. *Gust of Wind* never affects its caster.
* **Drifting Areas** (optional, off by default): *Cloudkill*, *Doomtide* and *Incendiary Cloud* move 10 ft straight away from the caster at the start of each of the caster's turns. Creatures the area moves onto make their save. If the area is centered exactly on the caster, it stays put so the GM can move it. *Incendiary Cloud* lets the caster choose the direction: move it on the Regions layer instead if they want another one.
* **Walls**: *Wall of Fire*, *Wall of Thorns* and *Blade Barrier* trigger for creatures in the wall's own area. *Wall of Fire*'s damage to creatures ending their turn within 10 ft of its burning side isn't automated. A *Wall of Fire* ring covers its whole inside, as if the inner side burns.
* **Areas Drawn by Hand** (*Forbiddance*, or any spell without a template): Draw a region, add the **Area Spell Trigger** behavior, and drop the spell from the caster's sheet onto its **Spell** field. Pick the forbidden creature types in **Creature Types**. A creature that speaks the password can be left out on the prompt card.
* **Behavior Settings**: A region's **Area Spell Trigger** behavior also has **Triggers** (leave empty to follow the spell) and **Creature Types** (leave empty to affect all creatures).
* **Once Per Turn**: Each creature is affected only once per turn by each area. The turns of a group in the combat tracker count as one turn.
* **Start of Turn**: A save at the start of a creature's turn (*Web*, *Sleet Storm*, *Stinking Cloud*) is posted to chat straight away, without the prompt card, in every Trigger Mode. When a group of creatures in the combat tracker starts its turn, all members inside the area share one save card.
* **Creatures Inside When Cast**: When the area appears around creatures, it counts as moving into their space. Spells that trigger on that (*Spirit Guardians* and others with the default triggers) post their save or damage card for them right away, following the Trigger Mode, once per turn as usual. Spells whose cast activity already makes the save (*Moonbeam*, *Cloudkill*, *Web*) leave this to their own card, and spells that only trigger at the start or end of a turn (*Stinking Cloud*, *Hunger of Hadar*) or on entering (*Cordon of Arrows*) don't react to the cast.
* **Only Real Movement Counts**: Turning the area's behavior off and on, revealing a hidden area, or placing or summoning a token inside it doesn't count as entering.
* **Batched**: Creatures triggered at the same moment (for example when the caster walks past several enemies) share one save card. In the prompt modes, creatures triggered later in the same turn are added to that turn's card until someone rolls or skips it. Creatures sharing an initiative count (for example a group of identical monsters taking their turns one after another) share a card too.
* **Native Save Card**: Uses the spell's save activity at the level it was cast, without spending a spell slot. Save buttons, half damage, damage application and conditions such as Deafened (*Cacophonic Shield*) or Prone (*Dirge*) work as usual. Conditions applied from it end when the caster stops concentrating. The card is always posted publicly, whatever chat mode the GM has selected, so players can roll their saves from it.
* **Web**: Casting *Web* and creatures entering or starting their turn in it get a Dexterity save. A failed save makes the creature Restrained, which ends when the caster stops concentrating. A creature already Restrained by the web stays Restrained when it succeeds on a later save. No damage roll opens: the spell's 2d4 Fire damage only applies when the webs burn, so roll it from the card's Damage button then.
* **Prone**: A failed save against *Grease*, *Sleet Storm* or *Yolande's Regal Presence* makes the creature Prone. The official spells don't apply it themselves. Prone stays when the spell ends, until the creature stands up. A failed save against *Sleet Storm* also costs the creature its Concentration: if it is concentrating, its save card gets an **End Concentration** button for its player (or the GM) to click.
* **Conditions While Inside**: Creatures inside *Jallarzi's Storm of Radiance* are Blinded and Deafened, creatures inside *Hunger of Hadar* are Blinded. The conditions are added when a creature enters (or the area appears around it) and removed when it leaves, the area moves off it or the spell ends. "Inside" is decided by the token's center, so *Hunger of Hadar*'s "fully within" is approximated. A creature that already has the condition from something else keeps it. Removing the conditions when the spell ends needs a GM online.
* **Moving Moonbeam**: Move the *Moonbeam* area on the Regions layer when the caster takes the Magic action to move it. Creatures it moves onto make their save.
* **Emanation Always Placed**: Casting a listed spell always offers to place its emanation, even if the spell's casting activity has template placement turned off (*Yolande's Regal Presence*).
* **Upcasting**: Damage scales with the slot the spell was cast with, including Pact Magic slots.
* **Concentration Cleanup**: The emanation or area is removed from the scene when the caster stops concentrating on the spell. Areas of spells without concentration (*Grease*, *Forbiddance*) stay until the GM removes them. With [Remove Areas When Concentration Ends](#remove-areas-when-concentration-ends) on, that feature removes them instead, with its restore card.
* **Not Automated**: Being pushed or pulled (*Gust of Wind*, *Yolande's Regal Presence*, *Control Water*), and breaking free (*Web*, *Evard's Black Tentacles*) are left to the table.
* **Trigger Mode**: **Prompt Caster** (default) whispers a card to the caster's owners and the GM, listing the triggered creatures with checkboxes and **Roll Saves** / **Skip** buttons (**Roll Damage** for spells without a save). Only the first click counts, so the saves are never rolled twice. **Prompt GM Only** sends it to the GM only. **Automatic** rolls straight away. Saves at the start of a turn skip the prompt in every mode.
* **Other Spells**: Add spell identifiers to the **Area Spells** list, or add the **Area Spell Trigger** behavior in an activity's **Behaviors** tab and pick its save or damage activity and its triggers.
* *Sub-settings*: **Trigger Mode**, **Area Spells** (worlds that changed the list keep their own version: add new spells there by hand), **Only During Combat** (default on), **Exclude Allies** (creatures with the caster's token disposition are never affected by emanations centered on the caster or by spells that let the caster choose, default on; for spells that let the caster choose, this also applies to the effects and difficult terrain D&D 5e itself attaches to the area, such as the halved speed of *Spirit Guardians*), **Move Drifting Areas** (*Cloudkill*, *Doomtide* and *Incendiary Cloud*, default off), **Respect "Creature You Can See"** (*Conjure Woodland Beings* and *Yolande's Regal Presence* skip hidden and invisible creatures, default on), **Remember Damage Type** (*Spirit Guardians* keeps the Radiant or Necrotic choice from its first roll, on every scene, default on).

### Remove Areas When Concentration Ends
D&D 5e ends a spell's effects when its caster stops concentrating, but leaves the spell's placed areas on the scene. With this feature on, the areas of that spell (*Fog Cloud*, *Darkness*, *Silence*, *Moonbeam*, *Spirit Guardians*…) are removed from every scene as well.
* **Restore Card**: A card whispered to the caster's owners and the GM names the spell and how many areas were removed. Its **Restore** button brings back the areas where they were, the concentration on the spell and the effects that ended with it (such as *Hold Person*'s Paralyzed on its targets), in case concentration was ended by accident. The caster's player can click it too. Restoring needs a GM online. A creature already concentrating on the same spell again keeps that concentration, and anything that's already back is skipped.
* **Not Restored**: Summoned creatures, transformations and items that ended with the concentration. The card only appears when an area was removed.
* Only areas placed from the spell itself are matched. Areas drawn by hand stay. Areas of spells without concentration (*Grease*) are never touched.
* *Sub-setting*: **Restore Card** (default on).

## Active Effects

### Effects Only on Failed Saves
D&D 5e lets each effect of a Save activity be set to **Always Apply** (Activity sheet → Effect tab → the effect's settings). Without it, the effect is meant only for creatures that fail the save, but the effect tray's **Apply** button gives it to every target anyway. With this feature on, targets that succeeded on the save are skipped: *Faerie Fire* only outlines the creatures that failed their Dexterity save.
* Effects with **Always Apply** still go to everyone. The official content already sets this where the rules want it (*Flesh to Stone*'s first effect, *Otto's Irresistible Dance*'s short dance).
* Targets that haven't rolled their save yet still get the effect, so roll the saves first.
* A notification lists who didn't get an effect.
* Disabled while midi-qol is active (midi-qol applies save effects only on failed saves itself).

### Repeat Saves at End of Turn
When a creature's turn ends in combat, each effect on it that it repeats a save against gets a saving throw prompt: *Hold Person*, *Hold Monster*, *Slow*, *Confusion*, *Blindness/Deafness*, *Crown of Madness*, *Tasha's Hideous Laughter*, *Eyebite*, *Sunburst*, *Power Word Stun*, *Ray of Enfeeblement*, *Synaptic Static*, *Wrathful Smite* and *Blinding Smite* (2014 and 2024), and creature abilities, magic items and spells from other books worded the same way (for example a Gelatinous Cube's Engulf, Paralyzing Breath, Spores, Scare, Rod of Lordly Might, Pipes of Haunting, Yellow Mold, or World of Warcraft's *Shadow Word: Pain* and *Curse of Agony*).
* **The Save**: The card, whispered to the creature's owners, has a save button with the effect's ability and DC (the caster's current save DC). By default the roll dialog also opens for the creature's player, or for the GM when no player owner is online, as with concentration saves. The GM can switch to the card only, or to rolling automatically.
* **The Result**: A success ends the effect on that creature (together with the other effects of the same casting on it); the card shows the result. A Legendary Resistance spent on a failed save ends it too. When the save is changed afterwards (Retroactive Advantage, Dice Rerolls), the effect ends or comes back to match, unless the spell itself is over by then.
* **When Taking Damage**: A creature under *Tasha's Hideous Laughter* (2014 and 2024) also gets the prompt each time it takes damage, with Advantage on that save.
* **Only When Taking Damage**: A creature under *Dominate Person*, *Dominate Beast* or *Dominate Monster*, an Aboleth's *Enslave* or a similar ability gets the prompt each time it takes damage, and never at the end of its turn.
* **Not Included**: Repeated saves that do something else on a failure: *Phantasmal Killer* and *Weird* (damage), *Vision of Elapsing Eons* (Exhaustion), and *Contagion*, *Flesh to Stone* and *Prismatic Spray / Wall* (three successes or failures). Effects that end on their own at the start or end of a turn are skipped, and so are dead creatures.
* Effects are recognized by the spell, or by the English wording of the ability's description ("repeats the save at the end of each of its turns"); content in other languages isn't recognized unless it's one of the spells above.

### Apply Attack Effects with Damage
Some attacks come with an effect that happens on a hit: the *Giant Centipede*'s Bite poisons, the *Wolf*'s Bite knocks the target Prone. D&D 5e lists these effects in a separate effect tray on the attack's chat card, to be applied with its own **Apply** button. With this feature on, applying the attack's damage also applies its effect to the same creatures, so one click does both.
* Works however the damage is applied: the damage tray's **Apply** button, the chat card's right-click menu, or the **Player Damage Prompt**.
* The effect tray of these attacks starts collapsed. It is still there, e.g. to apply the effect without damage.
* Effects meant for the attacker itself (the *Darkmantle*'s "Self" effect) are never put on the target.
* Targets the attack roll missed get nothing (*Melf's Acid Arrow* still deals half damage on a miss). Damage applied with the **×0** multiplier, and healing, don't apply effects either. Applying the damage again doesn't add the effect a second time.
* Conditions in the description are checked:
  * **Size**: "Medium or smaller" and the like (*Wolf*, *Giant Frog*, *Remorhaz*, most grabs and knock-downs).
  * **Critical Hit only** (*Lyrandar Scion*'s Thunderbolt, *Rudolph van Richten*'s cane, *Flurry*).
  * **Only at 0 HP**: the *Phase Spider*'s Bite poisons and paralyzes only a target the damage drops to 0 Hit Points.
  * **Creature type**: "if the target isn't an Undead" (*Ghast Gravecaller*).
  * **Required condition**: "if the target has the Poisoned condition" (*Putrid Spirit*).
  An effect a target doesn't qualify for is listed on the notification card with the reason.
* Attacks with several effects:
  * Effects numbered "1: …" to "4: …" (the *Slaads*' chaos attacks) are picked with a d4 roll per target; the card shows the roll.
  * If the creature chooses the effect (*Pixie*, *Pirate Admiral*, *Githzerai Psion*), the ones checked in the effect tray are applied (by default the first). That tray stays open so you can pick before applying the damage.
  * Otherwise all of them apply, each with its own conditions (*Lyrandar Skyskiff*'s Tow Cable).
* Attacks whose effect needs a charge first ("moved at least 20 feet straight toward it": *Boar*, *Elephant*, *Rhinoceros*, *Warhorse*, *Allosaurus*) are left to the effect tray, which stays open: the module can't know whether the creature charged.
* These checks read the official English texts. Monsters with translated or homebrew descriptions that don't use these phrases get their effect applied without the check.
* *Sub-setting*: **Notification Card** (default on): each application whispers a chat card to the GM and the target's owners, listing the applied effects with an **Undo** button. After undoing, the button becomes **Don't Apply Again**: it asks whether to stop applying this effect from this attack to this target (the GM can also pick every target). It then covers every creature made from the same actor, e.g. all Wolves. **Allow Again** on the same card lifts it.
* Disabled while midi-qol is active (midi-qol applies an attack's effects to the creatures it hits itself).

### Self Effect Application
Abilities that only affect their user (*Rage*, *Shield*, *Mirror Image*, *Bladesong*) are handled in the effect tray of the ability's own chat card:
* The tray applies the effects to the user, even if a player still has an enemy targeted or another token selected.
* Each effect shows whether it is **Applied** from this card (with an **Undo** button for the actor's owners) or already **Active** from an earlier use (applying it again starts its duration over). This follows the actor's effects, so removing an effect elsewhere updates the card.
* Players see the tray on these cards even when D&D 5e's *Allow Player Effect Application* is off. D&D 5e still only lets them apply effects to creatures they own.
* When every effect is applied or active, the tray collapses. Otherwise the first effect still to apply is checked.
* The effects are created by D&D 5e itself, exactly as with its own Apply button: linked to the spell's concentration, scaled with the spell level, and an earlier copy from the same source is turned back on instead of added twice. An effect named only "Use", "Cast", "Utility" or "Effect" gets the ability's name.
* An ability counts as affecting only its user when its target is **Self** and it places no area. Abilities without a target and with range **Self** (potions, monsters' copies of spells such as the *Cloaker*'s *Mirror Image*) count too when one of their effects is on the **Auto-Apply Effects** list. Range Self alone isn't enough: it is D&D 5e's default, so many monster attacks have it.
* Abilities that can also target others (*Bless*, *Haste* cast on yourself) keep D&D 5e's normal tray.
* *Sub-setting*: **Automatically Apply Effects** (default on): the effects on the **Auto-Apply Effects** list are applied as soon as the ability is used. When off, they are applied from the tray like the others.
* *Sub-setting*: **Auto-Apply Effects** (effect names): the default covers about 145 effects that are always meant to go on when their ability is used, from the Player's Handbook, the Dungeon Master's Guide, the SRD and the other official books: class and subclass features (*Rage*, *Bladesong*, *Patient Defense*, *Step of the Wind*), feats, species traits, self-only spells (*Shield*, *Mirror Image*, *Divine Favor*), potions and magic items. Effects that depend on a roll or a choice are left out (Blink, the Hide action, Fire Shield, resistances to choose). Punctuation and capitalization are ignored when names are compared.
* *Sub-setting*: **Always Treat as Self** (item names or identifiers, default `Mage Armor`): items that can also target others but are usually used on yourself. Their effects on the Auto-Apply list are applied to the user, and the tray shows which are applied; the tray still applies to the targeted creatures.
* *Player setting*: **Apply My Self Effects Automatically**: a player can turn off the automatic application for their own abilities. The tray and its states stay.
* Both name lists are edited in the settings dashboard with an **Edit List** button that opens a pop-out editor: search the list, add entries one at a time (Enter; names may contain commas, such as *Giant Stature (Perfected, Large)*), remove them individually, or reset to the defaults. Lists are kept sorted alphabetically without duplicates.
* Chat cards posted by versions before 14.154.0 (a whispered card with Apply buttons) no longer apply anything; use the ability's effect tray instead.
* Bypassed while midi-qol applies item effects itself.

### Self-Targeted Activities Target Self
Players often still have an enemy targeted from their last attack when they use an ability that only affects themselves (*Second Wind*, *Rage*, *Bladesong*). D&D 5e then lists that enemy on the chat card, and the **Targeted** mode of the damage, healing and effect trays points at it. With this feature on, abilities whose target is **Self** list the user's own token instead, on the usage card and on their damage, healing and formula rolls.
* The user's own targets are not changed, so they can go straight back to attacking the same enemy.
* If the user's token isn't on the viewed scene, the cards list no targets.
* Bypassed while midi-qol is active (midi-qol already targets the user's own token for these abilities).
* *Sub-setting*: **Show Notification** (default on): tells the user when their targets were replaced.

### Disable Active Effect Expiry
Stops D&D 5e from ending and deleting Active Effects on its own (out of combat, at the end of combat, on a rest, and at turn-based expiry). Effects stay until you turn them off or remove them. Off by default.

### Homebrew Flags
Many features recognize official content by its identifier. Flags give the same rules to homebrew creatures, items and effects.

**The easy way**: the [Automation Section](#automation-section) on the *Details* tab of item and effect sheets sets all of these for you. The rest of this section is for setting them by hand, e.g. in macros or on a creature without an item.

**On a creature (actor flags)**: set them with an Active Effect on the creature or on one of its items (a feature, or equipment that transfers its effects).

1. Open the effect and go to its **Changes** tab, then click **+**.
2. **Attribute Key**: the flag's key, e.g. `flags.niks-dnd5e-tweaks.magicResistance`. Type it exactly, a typo fails without a warning. With Nik's DnD5e Effects Helper (14.6.0 or newer), you can pick it by name instead.
3. **Change Mode**: Override.
4. **Effect Value**: the value from the table. Any value turns the flag on, even `false`: to turn it off, remove the change or disable the effect.

| Key (`flags.niks-dnd5e-tweaks.…`) | Value | What it does |
|---|---|---|
| `magicResistance` | `true` or `magic`; `spell` | Advantage on saves against spells and magical effects (`spell`: spells only). [Magic Resistance Automation](#magic-resistance-automation) |
| `conditionSaveAdvantage` | condition ids, e.g. `charmed, frightened` | Advantage on saves to avoid or end these conditions. [Condition Save Advantage](#condition-save-advantage) |
| `conditionSaveDisadvantage` | condition ids | Disadvantage on those saves. [Condition Save Advantage](#condition-save-advantage) |
| `packTactics` | `true` | Pack Tactics. [Pack Tactics](#pack-tactics) |
| `bloodiedFury` | `true` | Bloodied Fury. [Bloodied Fury & Blood Frenzy](#bloodied-fury--blood-frenzy) |
| `bloodFrenzy` | `true` | Blood Frenzy. [Bloodied Fury & Blood Frenzy](#bloodied-fury--blood-frenzy) |
| `evasion` | `true` | Evasion. [Evasion Automation](#evasion-automation) |
| `mageSlayer` | `true` | Concentration saves of creatures it damages have Disadvantage. [Mage Slayer: Concentration Disadvantage](#mage-slayer-concentration-disadvantage) |
| `undeadFortitude` | `true` | Undead Fortitude. [Undead Fortitude Automation](#undead-fortitude-automation) |
| `indomitableMight` | `true` | Indomitable Might. [Indomitable Might Automation](#indomitable-might-automation) |
| `deathWard` | any | The effect with this change works as *Death Ward* and is used up when it saves the creature. [Death Ward Automation](#death-ward-automation) |

**Giving a flag to creatures nearby**: put the change on an aura effect of Nik's Aura Effects instead. Every creature the aura reaches gets the flag, and loses it when it leaves. Example: a *Holy Avenger* with an aura of the Friendly creatures within 10 feet (radius formula `10 + 20 * min(1, floor(@classes.paladin.levels / 17))` for 30 feet from Paladin level 17) and the change `flags.niks-dnd5e-tweaks.magicResistance` = `magic`. An aura on an item that requires attunement only works while the item is equipped and attuned.

**On an effect or an item**: these flags belong to the effect or item itself. Without the Automation section, set them with a script macro or in the browser console (F12): open the effect or item, copy its UUID with the passport icon in the window's title bar, and run

```js
await (await fromUuid("PASTE-UUID-HERE")).setFlag("niks-dnd5e-tweaks", "lastCharge", "destroyed");
```

Replace the key and value with those from the table; write text in quotes and objects as shown. `unsetFlag("niks-dnd5e-tweaks", "lastCharge")` removes it again. Items and effects in a locked compendium can't be changed: import them first. The creature flags above can be set the same way on an actor, without an effect.

| Key | On | Value | What it does |
|---|---|---|---|
| `combatMark` | effect | a rule id, e.g. `"faerie-fire"` | Works like that combat mark. [Combat Marks](#combat-marks) |
| `holyAura` | effect | `true` | Counts as *Holy Aura*'s protection. [Holy Aura Automation](#holy-aura-automation) |
| `circleOfPower` | effect | `true` | Counts as *Circle of Power*'s effect. [Circle of Power Automation](#circle-of-power-automation) |
| `retaliation` | effect | `{ formula: "2d8", type: "fire", range: 5 }` | Damage roll against a creature that hits the bearer with a melee attack (`range` in feet, `0` for any distance). [Damage Hooks](#damage-hooks) |
| `endOnDamage` | effect or item | `"end"` or `"wake"` | The effect ends when the creature takes damage (`"wake"`: only Unconscious ends). [Damage Hooks](#damage-hooks) |
| `maxHpDrain` | item | `true`, or a damage type such as `"necrotic"` | Damage of that type (or all damage) lowers the target's Hit Point maximum. [Damage Hooks](#damage-hooks) |
| `lifesteal` | item | `{ type: "necrotic", half: true, temp: false }` | The attacker regains Hit Points (or Temporary Hit Points) from the damage. [Damage Hooks](#damage-hooks) |
| `deathBurst` | item (feature) | `true` | Goes off when its owner dies. [Death Bursts](#death-bursts) |
| `lastCharge` | item | `"destroyed"`, `"nonmagical"` or `true` | When the last charge is used, roll a d20: on a 1 the item is destroyed (`"nonmagical"`: it loses its magic). [Last Charge Roll](#last-charge-roll) |
| `projectileSpell` | item (spell) | `{ kind: "attack", noun: "Bolt", count: 3, more: "slot", distinct: false }` | Several projectiles, each with its own target. `kind`: `"attack"` or `"darts"` (hits without a roll). `noun`: `Bolt`, `Ray`, `Beam`, `Dart`, `Blast`, `Orb` or `Strike`. `more`: `"slot"`, `"cantrip"` or `"none"`. [Projectile Targeting](#projectile-targeting) |
