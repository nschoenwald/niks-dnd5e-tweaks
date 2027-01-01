# Changelog

All notable changes to this project will be documented in this file.

## [14.181.0] - 2027-01-01
### Added
- **Ability Score Drain**: Effects that lower an ability score, such as a Shadow's *Strength Drain* or *Draining Swipe*, now add up in one effect when you apply them from the chat card. Before, only the latest hit counted. On by default.

### Changed
- **Hit Point Maximum Reduction**: Drains from different creatures and attacks now add up in one effect, e.g. "HP Max. -15 (Life Drain, Bite)", instead of one effect per source.

## [14.180.0] - 2027-01-01
### Added
- **Condition Advantage & Disadvantage**: Supports the Gloom Stalker's *Umbral Sight*. In complete darkness, they attack with Advantage and attacks against them have Disadvantage, unless the other creature can see them (e.g. with Blindsight, or See Invisibility and Darkvision). Needs Nik's Vision 5e 14.6.1 or newer.

### Changed
- **No-Target Warning**: Harmful spells and features such as *Hunter's Mark*, *Hex* and *Vow of Enmity* no longer suggest you and your allies as targets. They only remind you to target a token.

## [14.179.0] - 2026-12-31
### Added
- **Automation Section**: The *Details* tab of item, feature, spell and effect sheets has a new **Automation** section for GMs. On by default.
  - Shows which automations of this module apply to an item or effect, and why (identifier, English name, wording of the description).
  - Gives your homebrew the same automations: pick one from a list and set its options. No flags, macros or console needed.
  - Changes the values of recognized automations with **Customize**.
  - Says when an automation can't work, e.g. because its feature is switched off.
- **Projectile Targeting**: Homebrew spells can fire several projectiles too. Set their number, name, whether they need an attack roll, and how the number grows, in the new Automation section.
- **Nik's DnD5e Effects Helper**: Its attribute picker lists the creature traits of this module (Effects Helper 14.6.0 or newer).

## [14.178.1] - 2026-12-25
### Changed
- **Recommended Modules**: Foundry now offers to install Nik's DnD5e Cover and Nik's DnD Content Manager along with this module. Both are optional.

## [14.178.0] - 2026-12-25
### Added
- **Damage at 0 Hit Points**: Damage taken at 0 Hit Points now adds a failed death save, two from a critical hit, and a chat note says so. Damage that equals or exceeds the Hit Point maximum kills outright (Massive Damage, can be turned off on its own). For player characters and important NPCs. On by default.
- **Death Bursts**: When a creature that explodes on death dies (mephits, magmins, the Balor and others), the GM gets a whispered card with the creatures in the area and a button that asks them for their saving throws. On by default.
- **Bloodied Fury & Blood Frenzy**: Creatures with *Bloodied Fury* or *Bloodied Frenzy* have Advantage on attack rolls while Bloodied (*Bloodied Frenzy* also on saving throws). Creatures with *Blood Frenzy* have Advantage against a target that is missing Hit Points. On by default.

### Changed
- **Prone Rules**: Standing up costs a creature with the *Athlete* feat only 5 feet of movement.

### Fixed
- **Undead Fortitude Automation**: Critical hits are now also recognized when the damage is applied from the Player Damage Prompt.
- **Self-Targeted Activities Target Self**: An explosion that lists its own creature as the target (Fireball Fungus) keeps the creatures in its area as targets.

## [14.177.0] - 2026-12-22
### Added
- **Spell List Manager**: Put your custom spells on class, subclass and other spell lists without editing journals. The *Details* tab of a spell's sheet has a new **Spell Lists** section, and a new window (**Spell Lists** button in the Items sidebar, a spell compendium's context menu, or **Open** in the settings dashboard) shows all spells of a compendium in a table with one column per class. Changes apply for everyone without a reload.
  - Suggests the lists of the official version for spells you changed, for one spell or all at once.
  - Creates lists for homebrew classes and subclasses.
  - Moves spells from the Items sidebar to a compendium, which spell lists need.
  - Finds list entries whose spell no longer exists, and replaces or removes them.
  - Lists are stored in a journal in your world. You can also use spell list pages you already have.
  - On by default, in the *Sheets & Items* section of the UI & Visuals tab.

## [14.176.2] - 2026-12-22
### Changed
- **Condition Immunity Notice**: Applying a condition to several immune creatures at once shows one notification instead of one for each.
- **Player Damage Prompt**: Open prompts follow an attack roll that was changed afterwards. When the attack now misses, the prompt says so. A Graze prompt appears when a hit becomes a miss, and goes away when the miss becomes a hit.

### Fixed
- **Retroactive Advantage / Disadvantage**: Changing a death saving throw now also changes the creature's successes and failures. Before, only the chat card changed. Once the creature has been healed, the roll can't be changed anymore.
- **Retroactive Advantage / Disadvantage**: Players no longer see or change the roll mode of their own blind rolls.
- **Retroactive Advantage / Disadvantage**: Owners of a creature can now change its rolls when someone else made them, as described in the documentation.
- **Retroactive Advantage / Disadvantage**, **Dice Rerolls** and **Retroactive Critical Hit**: Two changes to the same roll shortly after each other no longer overwrite each other.
- **Secret Death Saves**: A death save rerolled into the third success keeps the three successes on the sheet.
- **Repeat Saves at End of Turn** and **Topple**: When a successful save is changed into a failure, the effect comes back or the creature falls Prone. Before, only the change to a success was followed. Changing a successful Topple save no longer removes a Prone condition that has another cause.
- **Armor Class on Hover**: The label also updates when an effect or an item changes the AC while you hover over the token.
- **Short & Long Rest Features**: Special characters in feature and creature names are shown correctly on the rest card.

## [14.176.1] - 2026-12-21
### Fixed
- **Retroactive Advantage / Disadvantage**: With Dice So Nice, the new total now appears once the extra d20 has landed instead of while it is still rolling. When Dice So Nice is set to show chat messages immediately, the card changes at once as before. The die is shown in the dice colors of whoever changed the roll, and private, blind and hidden NPC rolls follow Dice So Nice's usual rules (e.g. ghost dice for other players). Clicking again while the die is still rolling no longer rolls a second die.
- **Dice Rerolls** and **Retroactive Critical Hit**: The new dice follow the same Dice So Nice rules, and no longer hold back the card when Dice So Nice is set to show chat messages immediately.

## [14.176.0] - 2026-12-19
### Added
- **Official Spell Scroll Image**: Newly created spell scrolls use the art of the official Dungeon Master's Guide (2024) module when it is installed. Existing scrolls keep their image. On by default, in the *Sheets & Items* section of the UI & Visuals tab.

## [14.175.0] - 2026-12-19
### Added
- **Unlink Compendium Source**: The *Configure Source* dialog of actors and items has a new button next to *Original Source* that removes the link to the compendium entry they were imported from, e.g. for an NPC you reworked. The link is only a record of origin: neither side updates the other. The book shown is kept. Links to compendium entries that no longer exist are shown too, so they can be removed. On by default, in the *Sheets & Items* section of the UI & Visuals tab.

## [14.174.0] - 2026-12-18
### Added
- **Condition Immunity Notice**: Applying a condition to a creature that is immune to it now shows a notification. D&D 5e keeps such a condition on the creature without effect and didn't say anything. On by default, in the *Conditions* section of the Conditions & Effects tab.

## [14.173.2] - 2026-12-17
### Fixed
- **Legendary Action Placeholders**: Removing creatures from a combat no longer leaves several placeholders in a row: the extra ones are removed. When the last legendary creature is removed, all placeholders go with it.
- **Aggregate Short Rest Hit Dice Rolls**: Clicking the roll button again while a Hit Point Die is still being rolled no longer starts another roll. Overlapping rolls could roll more dice than the character has, while spending fewer Hit Dice and restoring fewer Hit Points than they showed (e.g. 27 dice on the card, 15 spent). Extra clicks are now ignored.

## [14.173.1] - 2026-12-17
### Changed
- **Auto-Collapse Damage Trays for GM**: Healing and temporary HP rolls whose targets all belong to connected players now collapse the GM's tray too, whoever rolled them (e.g. a cleric's *Mass Cure Wounds* on the party). The players apply the healing themselves.
- **Retroactive Critical Hit**: The button now sits left of the damage total. With *Show Only on Hover*, it stays visible but faded until you hover over the card, instead of being hidden.

### Fixed
- **Ruler Elevation**: The token ruler no longer shows "NaN" as the change in elevation while a token moves up or down.

## [14.173.0] - 2026-12-16
### Added
- **Armor Class on Hover**: When cover raises the AC, the label shows it as AC plus cover bonus, e.g. "AC 17+2" for Half Cover. With Nik's DnD5e Cover 14.1.3 or newer, the bonus follows the cover shown against your selected token.

## [14.172.2] - 2026-12-16
### Fixed
- **Armor Class on Hover**: The cover icon no longer piles up in the AC label when the cover module refreshes its hover label (e.g. while tokens move).

## [14.172.1] - 2026-12-16
### Changed
- **Armor Class on Hover**: Works with the hover label of the new Nik's DnD5e Cover module (a rewrite of Simple Cover 5e) the same way as with Simple Cover 5e: its cover icon moves into the AC label, and both labels sit next to each other on the same side.

## [14.172.0] - 2026-12-16
### Added
- **Secret Death Saves**: Death saving throws of player characters can be kept secret. They are always rolled as a Blind GM Roll (only the GM sees the result, and players don't see their successes and failures on the sheet, also on Tidy5e sheets) or, if the GM chooses, as a Private GM Roll (the rolling player sees it too). A character stabilized by its third success keeps the three successes, so the GM sees it is stable and it isn't asked to roll again. Can also cover important NPCs. Off by default; in the *Hit Points, Death & Dying* section of the Combat Flow tab.

## [14.171.0] - 2026-12-15
### Added
- **Hit Point Die Bonuses**: Hit Point Die rolls now follow the items that change them. A worn Periapt of Wound Closure or the Blessing of Wound Closure doubles the Hit Points regained, Durable (2014) makes the minimum twice your Constitution modifier, and Black Blood Healing rerolls a 1 or 2. Characters also get a *Hit Point Dice* section in their Special Traits for a Hit Point Die bonus, advantage and maximized Hit Point Dice.
- **Song of Rest & Chef**: A creature that spends Hit Point Dice during a Short Rest regains the extra Hit Points of a party bard's Song of Rest and of a Chef's food. The dice are rolled with the rest and shown on its chat card.
- **Arcane Recovery & Natural Recovery**: Wizards and Circle of the Land druids pick the spell slots they recover right in the Short Rest dialog. The slots come back when the rest ends, and the feature's use is spent.
- **Resourceful**: Characters with Resourceful (2024 Human) gain Heroic Inspiration when they finish a Long Rest.
- These four are in the new **Short & Long Rests** section of the Combat Flow tab, and switch off while Rest Recovery for 5E is active.

### Changed
- **Aggregate Short Rest Hit Dice Rolls**: The summary counts one Hit Point Die per roll, also when the die is rolled with advantage or maximized.

## [14.170.1] - 2026-12-15
### Fixed
- **Free Cast Spell Level Picker**: Spells cast without a spell slot can be upcast again when one of their consumption costs scales with the level (e.g. a resource that costs more at higher levels). The **Cast at Level** choice is only hidden on spells whose costs don't scale, such as *Mystic Arcanum*.

## [14.170.0] - 2026-12-14
### Changed
- **Retroactive Advantage / Disadvantage** and **Retroactive Critical Hit**: Players now also see the buttons on rolls they can't change, such as those of other players. They can't be clicked there, but show at a glance whether a roll was made with Advantage or Disadvantage, or was a critical hit. Private and blind rolls don't show them.

## [14.169.2] - 2026-12-14
### Changed
- **Armor Class on Hover**: The label now sits closer to the token, just outside its border. Simple Cover 5e's distance label moves along when both are shown next to each other.

## [14.169.1] - 2026-12-14
### Fixed
- **Projectile Targeting: Chromatic Orb**: With Automated Animations or Boss Loot FX, each leap is now animated from the creature the orb just hit to the next one. Before, every leap flew from the caster.

## [14.169.0] - 2026-12-14
### Added
- **Projectile Targeting: Chromatic Orb**: The 2024 version of the spell now leaps by itself. Click the first creature after casting. When the damage dice show the same number twice or more, click the next creature within 30 ft of the one just hit, and its attack and damage are rolled. The damage type stays the same, no creature can be targeted twice, and the orb leaps at most as often as the spell slot's level. The chat card shows the chain and lets you continue if you stopped, or if a reroll such as *Empowered Spell* makes a match afterwards.
- **Crusher & Slasher**: Both feats are now automated.
  - **Slasher**: Once per turn, a hit with Slashing damage lowers the creature's Speed by 10 ft. A critical hit gives it Disadvantage on attack rolls.
  - **Crusher**: Once per turn, a hit with Bludgeoning damage offers a **Push** button on the damage card: pick a free space within 5 ft, and the creature is moved there. After a critical hit, attack rolls against it have Advantage.

  The effects end at the start of the attacker's next turn. The GM can turn this off in the settings.
- **Retroactive Critical Hit**: A new button beside the total of an attack's damage card changes the damage to a critical hit, or back to a normal one. The dice already rolled stay, and only the extra dice are rolled. The button is highlighted when a changed attack roll no longer fits the damage. If the damage was already applied, the card shows the difference. A GM has to be connected.

## [14.168.0] - 2026-12-12
### Added
- **Duplicate Token Warning: Place Members**: The Place Members button of groups and encounters asks first when a player character or linked NPC among them already has a token on the scene: keep the new tokens, keep both, or cancel. Needs Nik's Foundry Tweaks 14.42.0 and follows its Duplicate Token Warning setting.

## [14.167.0] - 2026-12-12
### Added
- **Dice Rerolls**: Reroll dice after seeing the result. Right-click the chat card and choose one of your features:
  - **Any die of your latest roll**: Heroic Inspiration (2024 rules)
  - **Damage**: Piercer (one die, once per turn), Empowered Spell (dice up to your Charisma modifier, for 1 Sorcery Point)
  - **Failed saving throws**: Indomitable, Disciplined Survivor / Diamond Soul, Fanatical Focus, Living Legend, Boon of Fortune's Favor, with their costs and bonuses
  - **Initiative of 9 or lower**: Hypervigilance from Ravenloft's Survivor feat

  A dialog shows your dice with the best ones to reroll already selected. With Advantage or Disadvantage you choose which d20 to reroll. The GM's computer checks the limits, rolls the new dice and posts a chat message that players can't edit or delete, so a GM has to be connected. The GM also gets **Reroll Dice…** for any other case. Not offered on midi-qol cards.
- **Piercer's Extra Critical Die**: Critical hits that deal Piercing damage roll one more damage die if the attacker has the *Piercer* feat.

### Changed
- **Player Damage Prompt**: An open prompt now follows when the damage roll changes, such as after a reroll.
- **Initiative**: The combat tracker now follows when an initiative roll is changed afterwards, with Retroactive Advantage or a reroll.
- **Alert Initiative Swap**: The swap now stays possible until the first round has passed. The card marks who has already acted this round. If it is the turn of one of the two, the other takes over that turn.
- **Changed Saves**: When a failed save becomes a success afterwards, through a reroll or Retroactive Advantage, the Prone condition from Topple, the conditions from area spells and effects with repeated saves now end.

### Fixed
- **Initiative Recovery**: Swapping initiative with Alert no longer gives back uses a second time.
- **Retroactive Advantage**: Switching between Advantage, normal and Disadvantage now keeps minimums such as Reliable Talent, and no longer brings back a 1 that Halfling Luck had replaced.

## [14.166.2] - 2026-12-12
### Fixed
- **Dragging Items Between Actors**: Now works with Tidy 5e Sheets. Dropping an item from another actor onto a Tidy sheet, a group member or a Tidy container moves it and asks how many to move for stacks. Before, it always left a copy behind.

## [14.166.1] - 2026-12-12
### Fixed
- **Retroactive Advantage / Disadvantage**: Changing a saving throw after the damage was rolled now updates the damage tray. Before, a creature that first succeeded and then failed (for example on *Sacred Flame*) stayed crossed out with 0 damage, and one that first failed and then succeeded still took full damage. Also works with Carolingian UI's own retroactive advantage buttons. Damage that was already applied isn't changed.

## [14.166.0] - 2026-12-12
### Added
- **Encounter Difficulty**: The combat tracker now shows the GM how hard the encounter is (Low, Moderate, High or beyond), by the XP budget of the 2024 rules. It uses the levels of the characters in the fight and the XP of the hostile creatures, and updates as you add or remove them. Hover it for the budgets, the creatures and a warning when there are more than two creatures per character. Players don't see it.

## [14.165.0] - 2026-12-11
### Added
- **No-Target Warning**: Now also warns when healing, such as *Lay on Hands* or *Cure Wounds*, is aimed only at enemies, which usually happens when the enemy you just attacked is still targeted. The healing roll dialog shows the warning with you and your allies to check. Checking someone untargets the enemy, so the healing card names the right creature. The same goes for effects meant for allies or willing creatures. When the dialog is skipped, you get a notification, or the question if you chose *Ask before rolling*. The GM can switch this off with the new *Healing Aimed at Enemies* option. Enemies are tokens on the other side (Friendly against Hostile); neutral creatures never count.

## [14.164.4] - 2026-12-11
### Changed
- **Homebrew Flags** (docs): New section on the Conditions & Effects page that lists every flag that gives a feature's rules to homebrew creatures, items and effects, with the values each one takes and the feature it belongs to. It explains how to set them: creature flags from an Active Effect's Changes tab, effect and item flags with a short script. It also shows how to give a flag to every creature near the wearer with an aura of Nik's Aura Effects, using a *Holy Avenger* as the example. The feature descriptions link to it. Magic Resistance now mentions the value `magic`, and Mage Slayer its flag `mageSlayer`.

### Fixed
- **Healer Feat Automation**: When the Battle Medic use is refused (for example because a resource it consumes has run out), no healing is rolled any more. If none of the creatures you could tend has a Hit Point Die left, a short warning appears instead of a dialog in which nothing can be picked.
- **Projectile Targeting**: If you close the damage roll for one of *Magic Missile*'s targets, those darts are no longer lost: the card shows the spell as stopped and offers **Continue** for the darts that weren't rolled.
- **Area Spells**: Creatures already standing where a spell such as *Spirit Guardians* appears are now also triggered when the computer's clock is off by more than a few seconds.
- **Teleport Spell Damage**: Shift-clicking an item now leaves D&D 5e's own handling (and other modules that build on it) in place whenever D&D 5e would pick the first activity listed on the sheet anyway. It only steps in for items like *Dimension Door* whose stored order differs.

## [14.164.3] - 2026-12-11
### Fixed
- **No-Target Warning**: Spells and features aimed at allies, such as *Bless* or *Aid*, now record every creature you target while their spell slot / usage dialog is open, whether you tick them in the warning's ally list or target them on the canvas. Before, the chat card kept only what was targeted when you clicked the spell (often nothing), so its effect tray showed just your own token and couldn't be switched to the targets.

## [14.164.2] - 2026-12-11
### Fixed
- **Detailed Roll Breakdown Overlay**: Less work in the background. It now works out where a roll's bonuses come from only when you actually roll, instead of every time a creature's sheet data is recalculated (at world load and on every HP change). Worlds with many creatures load a little faster.
- **Chat Card Styling Improvements**: Loading the chat log is smoother with many advantage / disadvantage rolls in it, since positioning their roll results no longer makes the browser lay out the page once per card.
- **Suppress Bloodied Condition on Dead Tokens**: Now also applies right after the world loads, not only after the creature's next change.
- **Intelligence for Weapon Attacks (Bladesong & Battle Ready)**: Bladesingers' attacks are ready when the world loads, without recalculating every creature a second time.

## [14.164.1] - 2026-12-11
### Fixed
- **Auto-End Class Features**: When Boon of the Bright Sun's Daylight Presence ends, its 30-foot area is now removed from the scene too, not only the effect. This works both when Incapacitated ends it and when you switch it off yourself. It needs a GM to be connected, or the player who placed the area.

## [14.164.0] - 2026-12-10
### Changed
- **Area Spell Automation**: Casting *Spirit Guardians* now posts the save card for the creatures already inside the emanation, instead of waiting until they move or end their turn. This applies to every area spell that triggers when its area moves onto a creature and whose casting card doesn't already make the save. It follows your Trigger Mode (prompt or automatic) and counts as that creature's save for the turn. Spells such as *Moonbeam* or *Cloudkill* keep using their own casting card, and spells that only trigger at the start or end of a turn don't react to the cast.

## [14.163.1] - 2026-12-10
### Fixed
- **Legendary Action Placeholders**: Adding a hidden legendary creature to the combat no longer shows its placeholder turns to players. Placeholders where only hidden legendary creatures can act stay hidden and appear once you reveal those creatures in the combat tracker. Hiding a creature again hides them again. This only applies with **Show Placeholders to Players** on.

## [14.163.0] - 2026-12-10
### Changed
- **Auto-Rotate Prone / Unconscious / Dead Tokens**: Choose which way tokens tilt, separately for Prone & Unconscious and for Dead: 90° clockwise or 90° counter-clockwise. Both are clockwise by default, so Dead tokens now tilt the same way as Prone ones instead of the other way. Pick counter-clockwise for Dead to keep the old look.

## [14.162.1] - 2026-12-10
### Fixed
- **Fastest Movement Action**: With Boss Loot FX, a token that flew with *Fly* or *Gaseous Form* now walks again when the spell ends. Boss Loot FX switched the token to Fly for good and, when the spell ended, set it back to Fly. Tokens on Default now stay on Default and follow the creature's speeds. Tokens that already got stuck on Fly need **Default** picked once on the Token HUD or token sheet.
- **Duplicate Applied Effects**: Applying an effect from a chat card no longer stacks copies of the same effect when several unlinked tokens of the same creature use it on one target, such as three wolves knocking a character prone. The latest copy replaces the older ones. Effects from different creatures still stay side by side.
- **Teleport Spell Damage**: Casting *Dimension Door* no longer opens a damage roll. Its 4d6 Force damage only applies when you would arrive in an occupied space, so it is now rolled with the **Damage** button on the card when that happens. Shift-clicking an item with several activities now uses the first one listed on the sheet instead of whichever the system stored first: the teleport of *Dimension Door*, placing the curse of *Hex* or the mark of *Hunter's Mark* instead of their bonus damage, the damage of the 2024 smites instead of their follow-up save.

## [14.162.0] - 2026-12-10
### Changed
- **Projectile Targeting**: *Steel Wind Strike* now asks where you land once, after the last strike, instead of after every strike. You pick the spot with the teleport banner and preview, and only unoccupied spaces within 5 ft of a creature you attacked can be chosen. Esc stays where you are. With Boss Loot FX, its own Steel Wind Strike animation no longer runs after each strike. Needs Nik's Foundry Tweaks 14.37.0 with *Enhanced Teleport Targeting UI* on.

## [14.161.2] - 2026-12-09
### Fixed
- **Compendium Browser Required Level**: Features with an empty **Required Level**, such as features from your own module's compendiums, now show in the Compendium Browser that opens from a Choose Items advancement or an Ability Score Improvement feat choice. Before, only items with a required level filled in (or the system's own items) appeared there.

## [14.161.1] - 2026-12-09
### Fixed
- **Projectile Targeting**: The spell slot dialog no longer says "click the targets after casting" when the caster has no token on the scene you're viewing. Casting there works the usual D&D 5e way.

## [14.161.0] - 2026-12-09
### Added
- **Projectile Targeting**: Rays, beams, blasts and strikes can be fired without a target, for example at a creature the caster can't see. Use the banner's **No Target** button (or Backspace): the attack is rolled without a hit check, then the damage unless it's a natural 1, and you go on with the next one. The spell's chat card lists it as *No target*, and the No-Target Warning doesn't warn about these rolls. Needs Nik's Foundry Tweaks 14.36.0.

## [14.160.0] - 2026-12-08
### Changed
- **Projectile Targeting**: If you had exactly one creature targeted before casting, it takes the first ray, beam or dart: the first attack is rolled against it right away, or the first dart is placed on it, and you click for the rest. Needs Nik's Foundry Tweaks 14.35.0, which also animates the target arrows.

## [14.159.2] - 2026-12-08
### Changed
- **Projectile Targeting**: A spell with only one projectile (*Eldritch Blast* below level 5, *Spellfire Flare* at level 1) works as usual when you already have exactly one creature targeted: no clicking on the canvas, the attack goes against your target. With no target or several, you pick on the canvas as before.

## [14.159.1] - 2026-12-08
### Fixed
- **Private Roll Tags**: Attack and damage rolls made as private GM rolls, blind GM rolls or self rolls no longer give away their tags to players who can't see the roll. D&D 5e already hid the item and the result, but still showed the weapon mastery, the attack type and the damage tags, including **Critical**. Hidden saving throws no longer reveal their result either: the outcome of a death saving throw, the hit points regained on a natural 20, and the *Resisted* and *Concentration lost* notes are hidden too. The GM and the players the roll was whispered to see the full card as before.

## [14.159.0] - 2026-12-08
### Changed
- **Projectile Targeting**: It's now clearer that you're meant to pick targets. With Nik's Foundry Tweaks 14.34.0, the character sheet minimizes while you pick, enemies in range are marked with target arrows from the start, and a label at the cursor says what to click. Allies, neutral creatures and creatures at 0 HP aren't marked, but you can still click them. The label then says why they weren't marked (for example *Ally*).

## [14.158.0] - 2026-12-08
### Changed
- **Roll Mode Highlight**: Damage dialogs highlight their recommended button too: Critical after a critical hit, otherwise Normal. The highlight now covers every roll dialog that offers a choice of buttons, and follows Automated Conditions 5e's pick there as well.

## [14.157.2] - 2026-12-08
### Fixed
- **Projectile Targeting**: Automated Animations and Boss Loot FX animate each ray, beam and Magic Missile damage card toward the creature it was rolled against again. Since 14.157.1 rays played no animation and damage played on the caster. Your own targets still stay as they were.

### Changed
- **Projectile Targeting**: With Nik's Foundry Tweaks 14.33.1 the creature under the cursor gets target arrows instead of a ring.

## [14.157.1] - 2026-12-08
### Fixed
- **Projectile Targeting**: The creatures you click are no longer targeted along the way. Each ray's and dart's roll still goes against the creature you clicked, but your own targets stay as they were, so modules that show targets (such as Smart Target) no longer mark every creature you click.

## [14.157.0] - 2026-12-08
### Added
- **Projectile Targeting**: *Magic Missile*, *Scorching Ray*, *Eldritch Blast*, *Spellfire Flare* and *Steel Wind Strike* no longer need targets before casting. After casting, the canvas shows how many darts, rays or beams the spell level gives, and you click a creature for each one within range. Each ray's attack is rolled against the creature you click, followed by its damage on a hit. Magic Missile's darts are placed first and then strike together. Every creature gets its own damage card, so applying damage needs no unchecking. Esc stops, and the chat card's Continue button picks up the rest.
- **Projectile Targeting**: GM option *One Damage Roll per Target*: two Magic Missile darts on the same creature are rolled as 2d4 + 2 instead of two rolls of 1d4 + 1.

### Changed
- **Requires Nik's Foundry Tweaks 14.33.0** (its new token picking mode).

## [14.156.0] - 2026-12-08
### Added
- **Detailed Roll Breakdown**: Bonuses from Active Effects and from the character sheet's bonus fields are named exactly, one row per source (`+1d4 Bless`, `+1 Cloak of Protection`, `+2 Attack Bonus`), instead of one lump with a guessed name. Damage bonuses from effects and the sheet's damage bonuses are split the same way.
- **Detailed Roll Breakdown**: A note under d20 rolls says why they had Advantage or Disadvantage: the effects that grant it, a mode set on the sheet, and this module's automation (Pack Tactics, Reckless Attack, Prone, Long range, conditions, Combat Marks, Holy Aura, Vex and others). When both apply and cancel out, the note says so.
- **Detailed Roll Breakdown**: Notes for a roll's minimum or maximum and where it comes from (such as Reliable Talent), for Halfling Lucky when it rerolled a 1, and for Elven Accuracy's third die.
- **Detailed Roll Breakdown**: Initiative rolls label the Alert bonus and the Dexterity tiebreaker.

### Changed
- **Detailed Roll Breakdown**: Scale values (Sneak Attack, Rage Damage, Martial Arts…) are labelled with the name their class gives them.
- **Detailed Roll Breakdown**: The breakdown's own labels (PB, Situational, Half Cover, Exhaustion, ability abbreviations, Total) are shown in the language of whoever looks at it, older rolls included. German added.
- **Detailed Roll Breakdown**: Damage rolls are no longer cut into extra rolls per damage type before rolling; D&D 5e already sorts typed bonus damage into its own section.

## [14.155.1] - 2026-12-08
### Changed
- **Requests that need a GM** (Battle Medic, Brutal Strike, Weapon Masteries, Combat Marks, Guiding Bolt, Repeat Saves, Player Damage Prompt, Retroactive Advantage and others): A player's request now goes only to the GM or player who handles it. When no GM is connected, a notice says so instead of the request silently doing nothing.
- **Detailed Roll Breakdown**: Bless, Guidance, Bane and Rage are recognized by the spell or feature they come from, so they are labelled in every language, under the effect's own name. Effects that merely contain "rage" in their name (such as *Courage*) are no longer taken for Rage.
- **Death Ward, Armor of Agathys, Mage Slayer, Battle Medic's Healer's Kit, Pack Tactics, Magic Resistance, Undead Fortitude, Unholy Rune and Guided Precision's Faerie Fire check**: Recognized by their identifier first, the English name only as a fallback.

## [14.155.0] - 2026-12-08
### Added
- **No-Target Warning**: Spells and features that target someone without rolling an attack or damage (Bless, Aid, Hold Person) now warn in their spell slot dialog too, and targeting a token there puts it on the chat card. A new GM option switches this off.
- **No-Target Warning**: Healing rolls and spells aimed at friends list you, the other player characters and the players' companions with checkboxes, so you can pick the targets right in the dialog. Creatures out of range are marked.
- **No-Target Warning**: Works in theatre of the mind: on scenes without tokens the list shows your party, and the chat card targets the characters themselves. Effects and healing apply to them as usual, and players can apply effects to their own characters.
- **No-Target Warning**: *Ask before rolling* also asks for spells, and offers the same list to pick from.

## [14.154.0] - 2026-12-08
### Changed
- **Self Effect Application** (was *Self Effect Application Prompt*): Abilities that only affect their user (Rage, Shield, Mirror Image) now work through the effect tray of their own chat card instead of a second, whispered card. The tray applies their effects to the user even if an enemy is still targeted, marks each effect as *Applied* (with *Undo*) or already *Active*, and is shown to the player even when D&D 5e's *Allow Player Effect Application* is off. The effects are created by D&D 5e itself, so spells cast at a higher level now scale correctly.
- **Self Effect Application**: The *Auto-Apply Effects* list grew from 41 to about 145 effects from all official books (feats, class features, self-only spells, potions and magic items). Saved lists get the new entries; entries you removed stay removed.
- **Self Effect Application**: Potions and monsters' copies of spells such as Mirror Image are recognized when their effect is on the Auto-Apply list. *Always Prompt Features* is now called *Always Treat as Self*. The player setting now only turns off the automatic application.
- **Self Effect Application**: Whispered cards from older versions no longer apply effects.
- **Settings Dashboard lists** (Auto-Apply Effects, Template Exceptions, Area Spells, Hidden Statuses, Languages and the summon lists): Entries may now contain commas, such as *Giant Stature (Perfected, Large)*. Your saved lists are converted on their own. Needs Nik's Foundry Tweaks 14.32.0.

### Fixed
- **Self Effect Application**: Casting a spell like Bless on yourself and allies no longer collapses the effect tray you still need for the allies.
- **Self Effect Application**: Blink no longer makes you Ethereal as soon as you cast it (that needs an 11 or higher on the d20 at the end of your turn). Three other default entries that never matched anything were removed; Steps of the Fey's Disappearing Step now applies its Invisible effect.

## [14.153.0] - 2026-12-07
### Added
- **Dodging Ends on Your Turn**: Dodging now ends at the start of the dodging creature's next turn, also when it was turned on in the token HUD, where it used to last until removed, or applied by someone else's feature.

## [14.152.0] - 2026-12-07
### Added
- **Compendium Browser Thumbnails**: With Nik's Foundry Tweaks 14.31.0 and its *Image Thumbnails* on, the D&D 5e Compendium Browser shows small cached thumbnails instead of the full-size images, so the Monsters tab with its portraits opens and scrolls faster.

## [14.151.0] - 2026-12-07
### Added
- **Healer Feat Automation**: Using the Healer feat opens a Battle Medic dialog listing the player characters and player-owned creatures nearby, with their Hit Points, distance and Hit Point Dice. Pick the creature and, for multiclassed characters, which Hit Point Die to spend; the healing is then rolled and applied, and the die and a use of the Healer's Kit are spent automatically.
- **Initiative Recovery**: Persistent Rage and Uncanny Metabolism are now offered as a *Use* button on the whispered chat card instead of a pop-up, so the roll isn't interrupted. The button works until the creature's Initiative changes or the combat ends. The new sub-setting *Optional Recovery Features* brings back the pop-up.

### Changed
- **Hit Point Maximum Reduction**: The effect has a shorter name, e.g. "HP Max. -7 (Life Drain)".
- **Auto-Collapse Hostile Damage Trays for GM**: Only collapses a monster's damage tray when every creature it targets belongs to a player who is connected. With an allied NPC among the targets, or a player offline, the GM keeps the tray. With D&D 5e's *Allow Players to Apply Effects* on, a card's effect tray also collapses for the GM when all its targets belong to connected players, who apply the effects themselves.
- **Lifesteal and Retaliation Rolls**: In "roll and apply automatically" mode, the roll card's tray starts collapsed, since the roll has already been applied.
- **Auto-Target Tokens in Spell Templates**: Chat card trays are only switched to *Targeted* while the feature is on, and a player's healing aimed at enemies keeps starting on selected tokens.
- **Chat Card Styling**: Cards are styled once per render instead of twice, and the chat log is no longer styled a second time when the world loads.

### Fixed
- **Healer Feat Automation**: Battle Medic rolled with a target now uses the target's Hit Point Die and spends it when applied; the target wasn't recognized before. A healing activity picked from the sheet keeps its die when the target has that size left.
- **Auto-Collapse Unowned Damage Trays for Players**: Old healing cards aimed at enemies no longer pop open again after reloading; they follow D&D 5e's *Auto-collapse chat trays* setting like any other card, and still start on selected tokens.
- **Auto-Collapse Damage Trays**: Turning D&D 5e's *Allow Players to Apply Damage* on or off now updates existing cards.

## [14.150.0] - 2026-12-06
### Changed
- **Hit Point Maximum Reduction**: The reduction is now an effect on the creature, named after its source (e.g. "Life Drain: Hit Point Maximum −7"). It ends on a Long Rest, and deleting it ends the reduction early, e.g. for Greater Restoration.

## [14.149.1] - 2026-12-06
### Changed
- **Documentation**: The feature descriptions moved from the README to a documentation site, [nschoenwald.github.io/tweaks](https://nschoenwald.github.io/tweaks/), with search and one page per tab of the settings dashboard. *Read the docs* in the dashboard opens it.

## [14.149.0] - 2026-12-06
### Changed
- **Retroactive Advantage/Disadvantage**: Now shows a small up arrow left of the roll total and a down arrow right of it, in the style of Carolingian UI's retroactive advantage buttons. Click the highlighted arrow again to go back to a normal roll. The new *Button Style* option brings back the bar below the roll.
- **Retroactive Advantage/Disadvantage**: Steps aside while Carolingian UI shows its own retroactive advantage buttons, so chat cards never get two sets of buttons. The settings dashboard shows it as handled by Carolingian UI.

## [14.148.0] - 2026-12-06
### Changed
- **Requirements**: Needs Nik's Foundry Tweaks 14.30.0 or newer.
- **Settings Dashboard**: Every feature is tagged as Interface, Workflow, Rules or Fix, for the dashboard's new kind filters and presets.
- **Settings Dashboard**: Retroactive Advantage/Disadvantage moved to *Rolls & Damage → Attack & Damage Rolls*. Companion Level Sync, Level Change Resources and Summon at Full HP moved to the new *Combat Flow → Summons, Companions & Leveling* section. Fix Pact Magic Formula Scaling and Suppress Bloodied Condition on Dead Tokens moved to *Utilities & Debug → Fixes*. *Spells & Magic* is now called *Class Features & Spells*.
- **Dragging Items Between Actors**: *Always Copy (D&D 5e Default)* now shows as turned off in the dashboard.

## [14.147.1] - 2026-12-06
### Changed
- **French translation**: 240 more strings reviewed by Kameleau, including Brutal Strike, the new class feature damage bonuses and the Spellcasting Builder. Thank you!

## [14.147.0] - 2026-12-06
### Changed
- **Requirements**: Needs Nik's Foundry Tweaks 14.29.0 or newer (Foundry VTT 14.371 and D&D 5e 6.1.2 as before).
- **Who rolls for a character**: Concentration saves, death save and repeated save prompts, initiative, weapon mastery and Brutal Strike choices, and area spell prompts all pick the same player: the player whose character it is, otherwise another connected owner, otherwise the GM.
- **Auto-Roll Initiative**: Initiative is rolled by the character's player when they're connected, and only once even with several GMs or owners online.
- **Summon Placement HUD**: The "In Range" and "Out of Range" labels are translated.
- **Healer Feat**: Opening the healing dialog no longer slows down in long chat logs.

### Fixed
- **Guiding Bolt**: Players can no longer remove the Guiding Bolt mark from creatures they didn't attack.
- **World Migration**: If a migration step fails, the GM gets an error message and it is tried again at the next start.

## [14.146.0] - 2026-12-05
### Added
- **Hit Point Maximum Reduction**: Life Drain, the Vampire's Bite, the Clay Golem's Slam, Harm and the other attacks and spells that lower the target's Hit Point maximum by the damage taken now lower it when the damage is applied. A Long Rest restores it.
- **Lifesteal**: Vampiric Touch, the Vampire's Bite, Enervation and the other attacks and spells that heal their user by the damage dealt now give the attacker a healing roll when the damage is applied (Temporary Hit Points where the rules say so), to apply from the card.
- **Retaliation Damage**: When a melee attack hits a creature protected by Armor of Agathys or Fire Shield, the spell's Cold or Fire damage is rolled against the attacker, to apply from the card. A setting chooses whether the Lifesteal and retaliation rolls are prompted with a Roll button (default), rolled automatically, or rolled and applied automatically.
- **Effects That End on Damage**: Sleep, Hypnotic Pattern, Catnap, Friends and similar effects end when the creature takes damage. Drow Poison, Oil of Taggit and other knock-out poisons wake the creature up.

### Changed
- **Repeat Saves at End of Turn**: Creatures under Dominate Person, Dominate Beast, Dominate Monster or a similar ability repeat the save each time they take damage.

## [14.145.1] - 2026-12-05
### Fixed
- **Thrown Weapon Removal Choice**: The *Remove Thrown Weapon* label in the attack roll dialog no longer breaks onto two lines.

## [14.145.0] - 2026-12-05
### Added
- **Combat Marks**: Effects in the official books that only mark a creature now apply their Advantage and Disadvantage. Faerie Fire gives Advantage on attacks against outlined creatures and cancels Invisible, Vicious Mockery gives Disadvantage on the next attack, Goading Attack and Compelled Duel give Disadvantage on attacks against anyone else, and Blur and Protection from Evil and Good give Disadvantage on attacks against the protected creature. Also covers Vow of Enmity, Distracting Strike, Feinting Attack, Protection, Eldritch Strike, Elder Champion, Crusher, Clairvoyant Combatant, Staff of Withering, the Fool card and more from the other official books. Marks that last for one roll are removed by it.
- **Pack Tactics**: Wolves, kobolds and every other creature with Pack Tactics get Advantage on their attack when one of their allies stands next to the target.
- **Condition Save Advantage**: Brave, Fey Ancestry, Dwarven Resilience, Psychic Defenses and the other traits, items and spells that give Advantage on saves against being Charmed, Frightened, Poisoned and other conditions now apply it, including Antitoxin, Protection from Poison and Aura of Purity.
- **Target-Aware Activity Choice**: Toll the Dead no longer asks which version to cast: it deals d12 damage to a wounded target and d8 to an unhurt one.
- **Initiative Recovery**: Superior Inspiration, Perfect Focus, Ever-Ready Shot and Soul Shatter give back their uses when you roll Initiative. Persistent Rage and Uncanny Metabolism ask whether you want to use them.
- **Last Charge Roll**: When a wand, staff or rod spends its last charge, the d20 is rolled and the result posted to chat. The Staff of Power and Staff of the Magi regain charges on a 20.
- **Ammunition Recovery**: At the end of a combat, each player character who shot arrows, bolts or other ammunition gets a card to recover half of it.
- **Thrown Weapon Removal Choice**: Throwing a dagger, javelin or other thrown weapon no longer takes it out of your inventory. The attack roll dialog has a *Remove Thrown Weapon* checkbox for when you do want it gone.

## [14.144.0] - 2026-12-03
### Added
- **Conditional Damage Bonuses**: Vorpal weapons (*Vorpal Sword*, and the SRD's *Vorpal Longsword*, *Greatsword* and *Scimitar*) ignore Resistance to Slashing damage. The damage tray and **Apply Damage** take it into account automatically. Not with midi-qol, where the weapon's *Ignore Traits* setting does it.

### Fixed
- **Legendary Action Placeholders**: Creatures added to a combat after it started now get placeholders too. A legendary creature joining a running combat gets placeholders after the other creatures' turns, and any newcomer gets one after its own turn once it rolls initiative. Placeholders for turns already taken this round are added when the next round begins.
- **Detailed Roll Breakdown Overlay**: Rolls with many dice (e.g. *Meteor Swarm*) wrap onto several lines instead of running out of the popover, and the die label stays visible.
- **Remove Areas When Concentration Ends**: No more "Region … does not exist" error when concentration ends on a spell whose area another module (such as midi-qol) had linked to the concentration.

## [14.143.1] - 2026-12-02
### Fixed
- **Healer Feat Automation**: Turning off **Healing Rerolls for Spells** now really stops healing spells from rerolling 1s. Characters with the 2014 *Healer* feat, which has no such reroll, no longer get it.
- **Conditional Damage Bonuses**: Characters with the 2014 *Tavern Brawler* feat no longer reroll 1s on their Unarmed Strike damage; that reroll is only part of the 2024 feat. Their Unarmed Strike still deals `1d4`.

## [14.143.0] - 2026-12-02
### Added
- **Conditional Damage Bonuses**: *Cunning Strike* for 2024 Rogues. A dropdown under the Sneak Attack toggle in the damage roll dialog lists the character's Cunning Strike options with their cost and save, starting at *None*. A picked option takes its dice off Sneak Attack, and after the roll its card is posted with the save button (or a reminder for options without a save). *Improved Cunning Strike* adds a second dropdown. Covers *Devious Strikes*, *Supreme Sneak*, *Envenom Weapons* and the options from Heroes of Faerûn and World of Warcraft.

## [14.142.0] - 2026-12-02
### Added
- **Remove Areas When Concentration Ends**: When a creature stops concentrating on a spell, the spell's placed areas (*Fog Cloud*, *Darkness*, *Silence*, *Moonbeam*…) are removed from every scene too. A card whispered to the caster's owners and the GM has a **Restore** button that brings back the areas, the concentration and the effects that ended with it, in case concentration was ended by accident.

## [14.141.0] - 2026-12-02
### Added
- **Repeat Saves at End of Turn**: At the end of a creature's turn, effects it repeats a save against, such as *Hold Person*, *Slow*, *Confusion* or *Blindness/Deafness*, and monster abilities worded the same way, get a save prompt with the right ability and DC. The roll dialog opens for the creature's player (or the GM), and a success or a Legendary Resistance ends the effect. A creature under *Tasha's Hideous Laughter* also repeats the save with Advantage each time it takes damage. Also covers magic items and creature abilities from the other official books worded the same way. The GM can switch to the prompt card only or to rolling automatically.

## [14.140.0] - 2026-12-02
### Added
- **Guiding Bolt Automation**: The next attack roll against a creature hit by *Guiding Bolt* has Advantage and uses up the effect, until the end of the caster's next turn. The creature gets the spell's effect when the damage is applied, if nothing else applies it.

## [14.139.0] - 2026-12-02
### Added
- **Arcane Ward Automation**: The Abjurer's *Arcane Ward* is created by the first Abjuration spell cast with a spell slot after a Long Rest and regains 2 × the slot's level Hit Points from later ones. It absorbs the wizard's damage after resistances and before temporary Hit Points, with a short whispered note. *Projected Ward*: when a creature within 30 feet that the wizard can see takes damage, a whispered card offers to absorb it with the ward, using the wizard's Reaction until their next turn.
- **Magic Resistance Automation**: Creatures with the Abjurer's *Spell Resistance* also resist the damage of spells, in the damage tray and when damage is applied. Can be turned off with the new **Spell Resistance Damage** sub-setting.

## [14.138.0] - 2026-12-02
### Added
- **Conditional Damage Bonuses**: *Disciple of Life* (Life Domain) adds 2 + the slot's level to healing spells cast with a spell slot, without enchanting each spell. With the 2024 feature, healing on later turns from the same casting is offered unticked.
- **Life Domain Automation**: *Supreme Healing* makes the healing dice of spells cast with a spell slot roll their highest number. *Blessed Healer* heals the cleric by 2 + the slot's level right after a slot-cast healing spell on another creature.

## [14.137.0] - 2026-12-02
### Added
- **Healer Feat Automation**: The 2024 *Healer* feat's Battle Medic is a single entry that heals with the target's largest remaining Hit Point Die. Applying the healing spends that Hit Point Die and a use of the Healer's Kit, and the card shows what was spent. A warning shows when there is no Healer's Kit with uses left. Healing spells cast by a creature with the feat also reroll 1s (*Healing Rerolls*).

## [14.136.0] - 2026-12-02
### Added
- **Alert Initiative Swap**: After a creature with the 2024 *Alert* feat rolls initiative, a card whispered to its owners lets it swap initiative with an ally in the same combat, until the next turn starts. Allies who roll later are added to the card, and neither creature may be Incapacitated. The swap is also in the combat tracker's right-click menu.

## [14.135.0] - 2026-12-02
### Added
- **Auto-Target Tokens in Spell Templates**: Supports the Evoker's *Sculpt Spells*. When a wizard with the feature casts an Evocation spell with a saving throw, such as *Fireball*, up to 1 + the spell's level of their allies in the area are not targeted, player characters first. A notification names them. Can be turned off with the new **Sculpt Spells** sub-setting.

## [14.134.1] - 2026-12-02
### Fixed
- **Armor Class on Hover**: The settings dashboard (Configure Settings → Nik's Tweaks) failed to open since 14.133.0 because of how the *Armor Class Label Position* and *Who Sees Other Creatures' AC* options were described. It opens again.

## [14.134.0] - 2026-12-02
### Added
- **Long Range Disadvantage**: Attacks with a ranged weapon, or a thrown weapon in the *Thrown* attack mode, have Disadvantage when the target is beyond the weapon's normal range but within its long range. Sharpshooter lifts it. Switched off while Automated Conditions 5e or midi-qol's range check are active.
- **Thrown Attack Mode**: Weapons with the Thrown property, such as a *Javelin* or *Dagger*, start in the *Thrown* attack mode when the target is out of melee reach, and back in the melee mode when it is within reach. You can still change it in the roll dialog.

## [14.133.0] - 2026-12-02
### Added
- **Armor Class on Hover**: Hovering a token shows its Armor Class in a label above it, in the style of the ruler's distance labels. The GM always sees it, and players see the AC of their own tokens; whether they see other creatures' AC follows D&D 5e's *Attack Roll Visibility* by default. Each player can move the label below or onto the token, or turn it off. With Simple Cover 5e, its cover icon appears in the AC label right after the number, and its distance label sits next to the AC label when both are on the same side.

## [14.132.0] - 2026-12-01
### Changed
- **Apply Attack Effects with Damage**: Now follows the conditions written in the attacks. A *Wolf* only knocks down Medium or smaller targets, the *Phase Spider* only paralyzes targets its bite drops to 0 Hit Points, critical-hit effects need a Critical Hit, and the same goes for creature types ("isn't an Undead") and required conditions. Targets that don't qualify are listed on the notification card with the reason. The *Slaads*' chaos attacks roll their d4 effect, attacks with several effects that all apply now apply all of them, and attacks where the creature picks the effect or must charge first (*Boar*, *Elephant*, *Warhorse*) leave it to the effect tray.

### Fixed
- **Apply Attack Effects with Damage**: The *Darkmantle*'s own "Self" effect is no longer put on its target, and a missed attack that still deals damage (*Melf's Acid Arrow*) no longer applies its effect.

## [14.131.0] - 2026-12-01
### Added
- **Apply Attack Effects with Damage**: A chat card whispered to the GM and the target's owners now shows which effects were applied, with an **Undo** button. After undoing, **Don't Apply Again** stops that effect from that kind of creature's attack being applied to the target again (the GM can choose every target), and **Allow Again** takes it back. The card can be turned off with the new **Notification Card** sub-setting.

## [14.130.0] - 2026-12-01
### Added
- **Weapon Mastery Automation**, **Cleave**, **Graze**: Work for NPCs too when the new module [Nik's NPC Weapon Masteries](https://github.com/nschoenwald/niks-npc-weapon-masteries) gives them weapon masteries, for example only to NPCs of a minimum Challenge Rating. Without it, NPCs still don't use masteries.

## [14.129.0] - 2026-12-01
### Added
- **Apply Attack Effects with Damage**: Applying the damage of an attack now also applies the attack's effect, such as the *Giant Centipede*'s Poisoned or the *Wolf*'s Prone, to the same creatures. The effect tray of these attacks starts collapsed. Turned off while midi-qol is active.

## [14.128.0] - 2026-12-01
### Added
- **Multi-Token Status: Exhaustion & Concentration**: With Nik's Foundry Tweaks 14.27.0's new *Multi-Token Status & Movement*, exhaustion picked in the Token HUD goes up or down one level on every selected token. Concentrating only changes the token whose HUD you used.

### Changed
- **Weapon Mastery Automation**, **Intelligence for Weapon Attacks (Bladesong & Battle Ready)**, **Players Roll Their Own Saves**, **Self-Targeted Activities Target Self**, **Pact Magic Formula Scaling Fix**: Players no longer have a personal switch for these. They change rules or fix mistakes, so the GM's setting now applies to the whole table. Players who had turned one off get it back.
- **Item Sheet Attunement Tag**: The personal choices for where the tag goes and whether it shows in tooltips are gone; the GM's choices apply. The personal on/off for the tag itself stays.

## [14.127.0] - 2026-12-01
### Changed
- **Area Spell Automation**: When a creature starts its turn inside *Web*, *Sleet Storm*, *Stinking Cloud* or another area with a start-of-turn save, the save card now goes straight to chat instead of waiting for the prompt card. When a group of creatures in the combat tracker starts its turn, all members inside the area share one save card, and they aren't asked again on their own turns.

## [14.126.0] - 2026-12-01
### Added
- **Remove Instantaneous Templates on Turn Change**: Spells that last but whose area only picks the targets when cast, such as *Faerie Fire*, *Slow*, *Hypnotic Pattern* and *Fear*, can now have their templates removed too. Template Exceptions has a new **Next turn change** time for them, and the list includes 21 such spells from the Player's Handbook, Arcana Unleashed and World of Warcraft by default. Removing the template doesn't end Concentration or the spell's effects. Worlds that already saved the list get the new entries added once. Thanks to skittasaurus for the suggestion!

## [14.125.1] - 2026-11-30
### Changed
- **Area Spell Automation**: A failed save against *Sleet Storm* no longer ends the creature's Concentration on its own. If the creature is concentrating, its save card shows an **End Concentration** button instead.

## [14.125.0] - 2026-11-30
### Added
- **Area Spell Automation**: Creatures inside *Jallarzi's Storm of Radiance* are now Blinded and Deafened, and creatures inside *Hunger of Hadar* are Blinded, as the spells say. The conditions come off when the creature leaves the area or the spell ends.

## [14.124.0] - 2026-11-30
### Changed
- **Area Spell Automation**: A failed save against *Grease*, *Sleet Storm* or *Yolande's Regal Presence* now makes the creature Prone, as the spells say. This works for the cast and for creatures entering the area or starting or ending their turn there. Prone stays after the spell ends. A failed save against *Sleet Storm* also ends the creature's Concentration.

## [14.123.1] - 2026-11-30
### Fixed
- **Area Spell Automation**: *Web* no longer opens a damage roll when it is cast or when a creature enters it or starts its turn there. Its Fire damage only applies when the webs burn, so roll it from the card's Damage button in that case. A failed Dexterity save now makes the creature Restrained until the caster stops concentrating.

## [14.123.0] - 2026-11-30
### Added
- **Hidden Column Indicator**: When a sheet is too narrow and D&D 5e hides item list columns (Weight, Price, Range, Uses…), the section header now shows a badge with the number of hidden columns. Hover it to see which, click it to widen the sheet just enough to show them. Hovering an item's name also lists its hidden values in the tooltip. Players can turn it on or off for themselves.

## [14.122.0] - 2026-11-30
### Added
- **Hide NPC Token Ring Flash**: With Nik's Foundry Tweaks 14.26.0's new *Hide NPC Damage & Healing Numbers* on, players also don't see the damage, healing and temporary hit point flash of dynamic token rings on tokens no player owns. The targeting flash is not affected.

## [14.121.2] - 2026-11-30
### Changed
- **French translation**: One more string reviewed by Kameleau. 5 texts whose English changed recently show in English until their updated French has been reviewed.

## [14.121.1] - 2026-11-29
### Fixed
- **Player Damage Prompt**: Clicking Apply twice quickly no longer applies the damage twice, and clicking Undo twice no longer gives the hit points back twice.
- **Player Damage Prompt**: The Half button now rounds like D&D 5e's own damage tray: the damage types are added up first and the total is halved once. Before, each damage type was halved and rounded down separately, so a hit with several damage types could lose a point or two.
- **Combat Experience Tracker**: Clicking Distribute XP twice quickly no longer awards the XP twice.
- **Cursor Keyboard Hints**: Choosing **On** in your personal setting now shows the hints even when the GM left the feature off.
- **Self Effect Application Prompt**: When several effects were applied from one card, undoing one of them no longer shows it as applied again after the card refreshes.
- **Weapon Mastery Automation**: Using a Legendary Resistance against a failed Topple save now reliably removes Prone, even when the failed save reached the GM a moment later.
- **Detailed Roll Breakdown Overlay**: The breakdown updates when another module rerolls the damage of a card.
- Messages that were only in English (Prone stand-up warnings, Self-Targeted Activities Target Self, Template Placement Controls, missing Compendium Browser, damage prompt and initiative errors) are now translated.

## [14.121.0] - 2026-11-28
### Changed
- **Conditional Damage Bonuses**: A bonus whose conditions aren't met is no longer hidden. It's offered unticked with an info icon, and hovering it says why: not your turn, already used this turn, no uses left, not raging or Reckless, no natural 20, not enough movement for Charger, or a target that doesn't qualify. Tick it anyway to fix a misclick, or when Foundry can't see the condition. Bonuses your character doesn't have, or that don't fit the attack at all (a weapon bonus on a spell), stay hidden.
- **Reckless Attack Automation**: The Reckless Attack checkbox stays in the attack dialog after the first attack of the turn and off your turn, unticked, with a hint saying why. If you forgot to tick it on your first attack, you can still choose it on the next one. Attacks that don't use Strength get the checkbox with a hint too, instead of greying it out.
- **Brutal Strike Automation**: The Brutal Strike checkbox is no longer greyed out or missing. Off your turn, once used this turn, without Strength or Reckless Attack, with Disadvantage or several targets, it stays unticked and its hint says why, but you can tick it. With Disadvantage, Brutal Strike is now used and the roll keeps its Disadvantage.
- **Reckless Attack Automation**, **Brutal Strike Automation**: A combat running on another scene now counts for turns, like the other features.

### Fixed
- **Divine Fury** (Conditional Damage Bonuses): Only offered on weapon and Unarmed Strike attacks, no longer on spell attacks.

## [14.120.2] - 2026-11-28
### Fixed
- **Prompt / Auto-Roll Attack Damage**: Damage rolled automatically or from the prompt now belongs to the spell's or weapon's card, like damage rolled with the card's Damage button. With D&D 5e's *Chat Card Summary* setting it is now folded into that card instead of showing as a separate card, and the card's effects tray opens for the targets.
- **Player Damage Prompt**: A damage roll that isn't linked to an attack (rolled from the character sheet, for example) no longer takes the attack total, critical hit or Graze from an earlier attack with the same weapon.

## [14.120.1] - 2026-11-28
### Changed
- **Settings**: Behind the scenes, every setting is now defined in one place instead of two. Nothing should change for you: your settings keep their values and work as before. If a setting looks reset or stops reacting right away when you change it, please report it.

## [14.120.0] - 2026-11-28
### Changed
- **Area Spell Automation** (formerly Damage Emanation Automation): Renamed, since it also handles areas that aren't emanations (*Moonbeam*, *Web*, walls) and spells that deal no damage (*Grease*, *Stinking Cloud*). The spell list is now called **Area Spells** and the region behavior **Area Spell Trigger**. Your settings and areas already on the map keep working.
- **Area Spell Automation**: *Remember Damage Type* now also works when the GM is looking at another scene than the one with the area.
- **Area Spell Automation**: Drifting areas (*Cloudkill* and similar) also move when the caster takes over the current turn because a combatant was removed or the order changed.

### Fixed
- **Area Spell Automation**: Jumping ahead in the combat tracker no longer makes the creatures whose turns were passed over save against areas they're standing in, as if they had ended their turn there.
- **Area Spell Automation**: An area now uses the combat running on its own scene, not one running somewhere else.
- **Area Spell Automation**: A player's client only rolls an area's damage when the request comes from whoever posted that save card.

## [14.119.0] - 2026-11-28
### Changed
- **Combo Strikes** (Conditional Damage Bonuses): A melee attack now counts as a hit once its damage is rolled, instead of comparing the attack with the target's AC. An attack that hits although Foundry counts it as a miss (cover set wrong, a forgotten bonus) now counts too.
- **Holy Aura Automation**: The Fiend or Undead's save is now rolled when the damage of its melee attack is rolled, instead of comparing the attack with the target's AC. An attack that hits although Foundry counts it as a miss now triggers the save as well.

## [14.118.1] - 2026-11-27
### Fixed
- **Damage Emanation Automation**: When the GM triggers an emanation, the damage roll opens for the caster's player again. Since 14.92.0 the request never reached the player, so damage-only spells rolled no damage at all and spells with a save didn't open the damage dialog (the card's Damage button still worked).
- **Combat Experience Tracker** and **Legendary Action Placeholders**: Now also work when a second or assistant GM starts the combat. Before, nothing was tracked and no placeholders were created unless the main GM pressed Begin Combat.
- **Prompt for Death Saves**: A character shared by several players opens the death save dialog for only one of them (the player whose character it is), not for everyone.
- **Weapon Masteries**, **Brutal Strike**, **Holy Aura**, **Damage Emanation Automation**, **Player Damage Prompt**, **Self Effect Application**, **Mage Slayer** and **Retroactive Advantage**: Requests that players send to the GM's client are now checked: the GM only applies effects, saves and card changes for players who own the creatures involved, and builds the Weapon Mastery and Brutal Strike effects itself.
- **Detailed Roll Breakdown Overlay**: A damage roll with nothing to break down is no longer rendered again on every mouse-over.
- **Chat Card Styling**: A card from an item in a compendium no longer stops the card styling with an error.
- **Weapon Masteries**: Looking up the attack roll of a damage roll only searches the most recent chat messages, not the whole log.

## [14.118.0] - 2026-11-27
### Changed
- **Brutal Strike**: No longer checks whether the attack hit. Whenever damage is rolled for a Brutal Strike attack, the extra damage and the effect choice are there, so an attack that hits although Foundry counts it as a miss (cover set wrong, a forgotten bonus) still gets Brutal Strike. Just don't roll damage on a real miss.

## [14.117.0] - 2026-11-27
### Changed
- **Auto-Target Tokens in Spell Templates**: Works together with Nik's Aura Effects. When the area of Circle of Power or another spell that puts an aura on its caster is placed, only the caster is targeted, since the aura already reaches everyone in range. Needs Nik's Aura Effects 14.8.1 or later.

## [14.116.1] - 2026-11-27
### Fixed
- **Heroes of Faerûn Bladesong**: Turning Bladesong on or off no longer makes the game stutter. Heroes of Faerûn enchants every weapon of the Bladesinger with *Bladework* one at a time, and the character sheet redrew after each one. All weapons are now enchanted (and freed again) in one go.

## [14.116.0] - 2026-11-27
### Changed
- **Requirements**: Now needs Foundry VTT 14.371 and D&D 5e 6.1.2 or later. Support for D&D 5e 6.0 and 6.1.0 / 6.1.1 was dropped, along with fixes that only those versions needed.
- **Rich Tooltip Race**: Removed. D&D 5e fixed this itself in 6.1.1.

### Fixed
- **Template Placement Controls HUD**: A self emanation (such as *Spirit Guardians*) cast by a hidden token no longer stays hidden after the GM reveals the token.
- **Damage Emanation Automation**: Revealing a hidden caster no longer triggers their emanation on the creatures already standing in it.

## [14.115.6] - 2026-11-26
### Changed
- **Region Effects on Deleted Tokens**: The fix for Foundry's own region effect moved to Nik's Foundry Tweaks 14.21.0, so it works in every game system. This module keeps the fix for D&D 5e's version of the effect (such as *Spirit Guardians*). Update Nik's Foundry Tweaks to keep both.

## [14.115.5] - 2026-11-26
### Fixed
- **Brutal Strike**: *Staggered* no longer disappears as soon as the target makes its saving throw. The Disadvantage still applies only to that first save, but the effect now stays until the start of the Barbarian's next turn, since the target can't make Opportunity Attacks until then.

## [14.115.4] - 2026-11-26
### Fixed
- **Region Effects on Deleted Tokens**: Deleting an unlinked token (such as a slain enemy) that stands in an area applying an effect, like the halved speed of *Spirit Guardians*, no longer shows the error "undefined id [...] does not exist in the EmbeddedCollection collection".

## [14.115.3] - 2026-11-26
### Fixed
- **Damage Emanation Automation**: With **Exclude Allies** on, the halved speed of *Spirit Guardians* no longer hits the caster's allies. Effects and difficult terrain that D&D 5e itself attaches to the area of a spell where the caster chooses who is affected now skip creatures with the caster's token disposition, like the saves and damage already did. Areas placed before the update keep their old behavior until cast again.

## [14.115.2] - 2026-11-26
### Fixed
- **Chat Card Styling Improvements**: Save buttons on chat cards show their DC again, e.g. **DC 15 DEX Save**. The DC follows D&D 5e's *Challenge Visibility* setting: GMs and the player who made the card always see it, everyone else only when the setting allows. Otherwise the button reads **DEX Save**.

## [14.115.1] - 2026-11-26
### Changed
- **Settings Dashboard**: The README now describes the redesigned dashboard of Nik's Foundry Tweaks 14.19.0: one row per feature, with each player's own choices inside the feature under "On your screen".

## [14.115.0] - 2026-11-26
### Added
- **No-Target Warning**: Attack, damage and healing roll dialogs show a warning while nothing is targeted. Target a token while the dialog is open and the warning goes away: the roll then uses that target for the hit check and the chat card, also when you switch targets with the dialog open. When the dialog is skipped, a notification appears instead, or, by personal choice, a "Roll Anyway / Cancel" question. Activities that affect Self never warn. By default it only warns in scenes with tokens. On by default.

## [14.114.1] - 2026-11-26
### Fixed
- **Reckless Attack** / **Brutal Strike Automation**: Ending a combat no longer shows errors that an effect "does not exist". Both features tried to remove their effects at combat end while D&D 5e was already removing the same effects.
- **Reckless Attack**, **Brutal Strike Automation**, **Conditional Damage Bonuses**, **Self Effect Application**, **Auto-End Class Features**: Removing an effect that was already removed elsewhere no longer fails, and no longer stops the new Reckless or Brutal Strike effect from being applied.

## [14.114.0] - 2026-11-26
### Changed
- **Roll Mode Highlight**: The Normal button is now highlighted too when Normal is the recommended mode, just like Advantage and Disadvantage. The "Highlight Normal Mode Too" option is gone.

- **Brutal Strike Automation**: Ticking Brutal Strike in the attack dialog now also ticks Reckless Attack, which it needs, so the Barbarian becomes Reckless with it. Unticking Reckless Attack unticks Brutal Strike.

### Fixed
- **Brutal Strike Automation**: When the damage is rolled straight from the attack card, e.g. with Prompt / Auto-Roll Attack Damage, the extra damage is now added and the effect picker opens.
- **Brutal Strike Automation**: Changing the damage type of the Brutal Strike line in the damage dialog no longer changes the type the weapon's own damage line uses for damage bonuses from effects.

## [14.113.0] - 2026-11-26
### Added
- **Brutal Strike Automation**: Barbarians now choose Brutal Strike at the attack roll, next to Reckless Attack: a checkbox in the attack dialog, or an extra answer in the Reckless prompt when the dialog is skipped. The attack gives up Advantage as the rules require. A hit adds the extra damage (2d10 from level 17), then the player picks the effect. The GM picks when the player is offline. Hamstring, Staggering and Sundering Blow are applied to the target, and two different effects can be picked from level 17. Forceful Blow posts a reminder, and tokens are moved by hand. Works with midi-qol. On by default.

### Changed
- **Conditional Damage Bonuses**: The Brutal Strike toggle in the damage dialog only appears when Brutal Strike Automation is off.

## [14.112.0] - 2026-11-24
### Added
- **Fastest Movement Action**: Tokens left on the Default movement action now fly when the creature flies faster than it walks, or swim, climb or burrow if it has no walking speed. They switch when the creature gains or loses a speed, e.g. when the Fly spell ends, and walk again while Grappled, Restrained or Prone. An action you pick on the Token HUD is kept. On by default.

## [14.111.1] - 2026-11-23
### Fixed
- **Auto-Roll / Prompt Concentration Saves**: A creature reduced to 0 HP is no longer asked for a concentration save. This also applies with midi-qol.
- **Auto-End Class Features**: Bladesong now ends when the Bladesinger gains Unconscious or another Incapacitating condition. Heroes of Faerûn's Bladework weapon enchantments end with it.
- **Auto-End Class Features**: Now also ends Cloak of Shadows, Superior Defense, Unbreakable Majesty, Elemental Attunement, Draconic Flight, Divine Sense, Animated Shield, Form of Dread, Wrath of the Wild, Eerie Token's Remote Viewing, Boon of the Bright Sun, Shadowform.
- **Auto-End Class Features**: Rage and Wrath of the Sea's Stormborn no longer stay active when they were turned on through Auto-Apply Effects. A 2014 Rage now only ends on Unconscious or Dead, as its rules say.

## [14.111.0] - 2026-11-23
### Added
- **Shared Companion Turns**: Companions that act during your turn, such as a Beast Master's Primal Companion or an Artificer's Steel Defender, now share your turn instead of getting their own. One Next Turn moves past both, both tokens show the turn marker, and the companion's start and end of turn effects happen with yours. If the summoner is defeated, the companion gets its own turn again. Works with the Carolingian UI combat tracker. On by default.

### Fixed
- **Summon Initiative**: A summon no longer gets grouped with a matching creature elsewhere in the tracker, which could pull it away from its summoner. Carolingian UI's carousel now shows a centered link icon on summons waiting for their summoner's initiative, and Roll NPCs explains why nothing rolled when only those summons are left.

## [14.110.0] - 2026-11-23
### Added
- **Summon Initiative**: Summons and companions that act with their summoner, such as the Summon spells, Animate Objects, Find Steed, Primal Companion and Steel Defender, now use their summoner's initiative and take their turn right after them. This works for creatures summoned during combat and those already on the scene. They no longer roll their own initiative, including through Roll All. GMs can add homebrew summons to the list, or type a different number in the tracker to release a creature. On by default.

## [14.109.0] - 2026-11-23
### Added
- **Level Change Resources**: Leveling up now follows the rules. New spell slots are ready to use instead of starting expended, new casters no longer need a Long Rest before their first spell, and HP gained from Constitution or Tough is added to current HP. Losing a level removes spent slots, Hit Dice and uses first, keeps damage taken, and no longer knocks a conscious character to 0 HP. On by default.

## [14.108.1] - 2026-11-23
### Fixed
- **Circle of Power Automation**: With midi-qol, creatures in the aura wrongly took half damage on a failed save. They now take full damage, and still take none on a success. Creatures already in an aura get the fix when they re-enter it or the spell is cast again.

## [14.108.0] - 2026-11-23
### Added
- **Evasion Automation**: Rogues, Monks, monsters and anyone else with Evasion now take no damage on a successful Dexterity save against damage that a save halves, and half damage on a failed one. It works in the damage tray, the Player Damage Prompt and with midi-qol, stops while the creature is Incapacitated, and a multiplier you pick by hand always wins.

## [14.107.0] - 2026-11-22
### Added
- **Self Effect Application Prompt**: New *Automatically Apply Effects* sub-setting, on by default. Turn it off to get a normal Apply button for every self effect, without losing your Auto-Apply Effects list.

## [14.106.3] - 2026-11-22
### Changed
- **French translation**: 15 more strings reviewed by Kameleau, including Reckless Attack, Genie's Wrath and the Sneak Attack reasons. Four Damage Emanation texts show in English until their updated French has been reviewed.

## [14.106.2] - 2026-11-21
### Changed
- **Faster loading**: The module now ships as one compact script file instead of 87 separate ones, so the game loads a little faster, most noticeably for players connecting over the internet.

## [14.106.1] - 2026-11-21
### Changed
- **Performance**: A few small speed-ups.
  - Characters and NPCs update a little faster with *Intelligence for Weapon Attacks* or *Auto-Roll Concentration* enabled.
  - *Weapon Mastery Automation* finds the attack behind a damage roll faster.
  - The template and summon placement bars over the map are less work for the graphics card while you place a template or summon, as are the pulsing glows on the recommended roll button and the emanation status badge. They look almost the same.

## [14.106.0] - 2026-11-21
### Added
- **Ranged Attacks in Close Combat**: A ranged attack roll, with a weapon, a thrown weapon or a spell, has Disadvantage while an enemy within 5 feet can see the attacker and isn't Incapacitated. Enemies behind a wall, Blinded or hidden by the GM don't count. *Crossbow Expert*, *Sharpshooter* and *Spell Sniper* (2024) and *Gunner* lift it where they apply. Works with midi-qol; switched off while Automated Conditions 5e or midi-qol's *Nearby Foe* rule are active.

## [14.105.0] - 2026-11-20
### Added
- **Circle of Power Automation**: Inside a *Circle of Power* aura, the caster and their allies roll saves against spells and magical effects with Advantage. On a successful save against damage that a save halves, they take no damage instead of half. Works with the 2024 Player's Handbook spell and with homebrew versions, and with midi-qol.
- **Holy Aura Automation**: Creatures protected by *Holy Aura* have Advantage on all saves while inside the aura, and attacks against them have Disadvantage. When a Fiend or Undead hits one of them in melee, the spell's Constitution save against Blinded is rolled for the attacker automatically. Works with midi-qol.

### Fixed
- **Magic Resistance Automation**: Features are no longer recognized by their German name (*Magieresistenz*, *Zauberresistenz*). Features with an identifier keep working in every language.

## [14.104.0] - 2026-11-19
### Added
- **Conditional Damage Bonuses**: Features and spells from World of Warcraft get toggles in the damage dialog: *Fury of the Small* (against larger creatures) and *Touch of the Grave*, which spend their uses; *Death and Decay* (against creatures it cursed); *Touch of the Void* from *Entropic Embrace* (damage or healing); *Havoc* from *Metamorphosis*; *Rain of Fire* (spell attacks against creatures in it); and *Combo Strikes* from Fists of Fury, which counts your earlier melee hits on the creature this turn.
- **Conditional Damage Bonuses**: More dice rules work automatically. *Tavern Brawler* gives your Unarmed Strike a d4 and rerolls its 1s, including a Monk's Martial Arts die. *Healer* rerolls 1s on the healing dice of spells. From World of Warcraft, *Clean Hits* (Fists of Fury) treats 1s as 2s for Unarmed Strikes and Light weapons, and *Devourer* (Metamorphosis) treats 1s and 2s as 3s for force damage.
- **Conditional Damage Bonuses**: *Unholy Rune*'s extra damage now only applies to the first creature you hit with the weapon each turn, as written.
- **Damage Emanation Automation**: World of Warcraft's *Consecration*, *Hand of Gul'dan*, *Rain of Fire* and *Starfall* work out of the box. Worlds that have already edited the *Emanation Spells* list keep their own version: add them there by hand.
- **Remove Instantaneous Templates on Turn Change**: World of Warcraft's *Eruption* and *Upheaval* keep their area until the end of the caster's next turn, when their Difficult Terrain ends. Worlds that have already edited the *Template Exceptions* list keep their own version.

### Changed
- **All Features**: Items and effects are now recognized only by their identifier (the same in every language) or their English name, never by a translated name or description. A few German names were recognized before (Rage as *Kampfrausch*, Mage Slayer as *Magietöter*, translated "Concentrating" effects, German teleport descriptions); translated items with an identifier keep working as before.
- **Elemental Adept**: The chosen damage type in the feat's name must be written in English, e.g. *Elemental Adept (Fire)*.

## [14.103.0] - 2026-11-18
### Added
- **Summoning Permission Notice**: When a player uses a summoning spell or feature but isn't allowed to summon, a whispered chat message tells them and the GM exactly what's missing: the D&D 5e setting *Allow Summoning*, the core permissions *Create Tokens* or *Create Actors*, or ownership of the creature. Shown at most once a day per player.

## [14.102.0] - 2026-11-18
### Added
- **Indomitable Might Automation**: A Barbarian with Indomitable Might now uses their Strength score instead of a lower total on Strength checks (Athletics included) and Strength saving throws. The chat card shows *(Indomitable Might)* when it kicks in. Works with midi-qol.

### Changed
- **Legendary Action Placeholders**: Creatures that act together now get one placeholder after the whole group instead of one after each creature. A group is a combatant group in the tracker, or creatures next to each other with the same initiative count and disposition, like an adult dragon with three young dragons. Applies to combats started from now on.

### Fixed
- **Reckless Attack Automation**: Attacking recklessly again removes the expired Reckless effects of earlier turns instead of piling them up on the Barbarian.

## [14.101.0] - 2026-11-17
### Added
- **Teleport Targeting**: The teleport banner and ghost token preview of Nik's Foundry Tweaks now work with D&D 5e's Teleport activity: click **Teleport** on the chat card, then click a spot within range instead of dragging your token. Boss Loot FX (BLFX) teleports now respect the spell's range, taken from its Teleport activity or, for older copies of a spell, from "teleport up to 30 feet" in its description. Needs Nik's Foundry Tweaks 14.9.0.

## [14.100.0] - 2026-11-17
### Changed
- **World Language Filter**: The languages are now picked from a list of your world's languages, grouped into Standard and Rare, with dialects under Primordial. Check a whole group at once with *All Standard Languages* or *All Rare Languages*. Entries you typed in 14.99.0 carry over. Needs Nik's Foundry Tweaks 14.7.0; with an older version the list is still typed by hand.

## [14.99.0] - 2026-11-17
### Added
- **World Language Filter**: Choose which languages exist in your world. Hide the languages you don't use, or list the only ones players may pick. The actor's Languages dialog and species, background and class advancements ("choose one Standard language") then offer only those. Characters keep the languages they already know, and monsters keep the languages in their statblocks. Disabled by default.

### Changed
- **Enhanced Summoning Placement HUD & Range Preview**: The range outline around the caster now follows the scene's grid rules: a square on square grids where diagonals count as 5 ft., the matching shape for other diagonal rules, a hexagon on hex grids and a circle on gridless scenes. It wraps the outer edge of the furthest square still in range.

## [14.98.0] - 2026-11-17
### Added
- **NPC Spellcasting Builder**: A builder for the 2024 *Spellcasting* monster feature, opened from the header menu of an NPC sheet (or of an existing Spellcasting feature to edit it). Drop spells into *At Will*, *3/Day Each*, *2/Day Each* and *1/Day Each*, or add them from the Compendium Browser, set an upcast level or a note per spell, pick the spellcasting ability and the components the creature doesn't need, and watch the description update live. Saving creates the feature the way the Monster Manual does: one Cast activity per spell with its own uses per day, the spells in the NPC's spellbook, and the matching statblock text with the save DC kept up to date.

## [14.97.0] - 2026-11-16
### Changed
- **Damage Emanation Automation**: *Hunger of Hadar* cast with a higher slot now increases only the Cold *or* the Acid damage, as the rules say, not both. The casting dialog asks which one once a slot above 3rd is picked. If the dialog is skipped, the Cold damage gets the extra dice. Versions of the spell whose damage doesn't grow with the slot (2014 rules) don't ask.

## [14.96.1] - 2026-11-16
### Changed
- **Rich Tooltip Race**: D&D 5e 6.1.1 fixes this itself, so the module's fix now only runs on older D&D 5e versions.

## [14.96.0] - 2026-11-16
### Changed
- **Intelligence for Weapon Attacks (Bladesong & Battle Ready)**: Heroes of Faerûn enchants every weapon with *Bladework* while Bladesong is active, which always uses Intelligence. Those weapons, and weapons enchanted with Battle Ready's *Arcane Empowerment*, now use Strength or Dexterity instead when it's higher. The attack dialog still offers Intelligence.

## [14.95.0] - 2026-11-16
### Added
- **Intelligence for Weapon Attacks (Bladesong & Battle Ready)**: Battle Smith Artificers now use Intelligence for attacks with magic weapons whenever it's higher than Strength or Dexterity, for both the attack and the damage roll (Battle Ready's Arcane Empowerment). No need to enchant each weapon by hand. The feature, previously *Bladesong: Intelligence for Weapon Attacks*, covers both now.

## [14.94.0] - 2026-11-16
### Added
- **Bladesong: Intelligence for Weapon Attacks**: While a Bladesinger's Bladesong is active, attacks with a weapon they're proficient with use Intelligence instead of Strength or Dexterity whenever it's higher, for both the attack and the damage roll. The sheet shows the matching numbers, and the attack dialog offers Intelligence as a choice. Follows the 2024 rules (Heroes of Faerûn); the 2014 Bladesong isn't affected. Players can turn it off for themselves.

## [14.93.0] - 2026-11-16
### Added
- **Players Roll Their Own Saves**: When a spell like *Fireball* hits allies and enemies, the GM's click on the card's Save button no longer opens a roll for every player character. Characters whose player is online are skipped and marked with a person icon in the card's target list: their players roll with the same button. The same applies to ability check buttons. To roll for someone anyway, switch the card's target list to *Selected* and select their tokens. Players' characters whose player is offline are still rolled by the GM (sub-setting).
- **Players Roll Their Own Saves**: A player whose tokens aren't targets of the card no longer rolls for their selected token by accident. A notice explains how to roll for selected tokens on purpose.

## [14.92.1] - 2026-11-15
### Changed
- **Self Effect Application Prompt**: Whenever the self-effect message is posted, the effect tray on the ability's chat card now starts collapsed. Before, this only happened for effects on the Auto-Apply list. You can still open the tray yourself.

## [14.92.0] - 2026-11-15
### Changed
- **Conditional Damage Bonuses**: Features that cost uses are now offered even when their item has no uses set up, such as homebrew items. They're labeled *uses not tracked* and nothing is spent. Before, they never appeared.
- **Conditional Damage Bonuses**: Once-per-turn toggles that start off because they were already used this turn now say so when you hover them.
- **Conditional Damage Bonuses**: Characters missing a scale value get the right Martial Arts die, Psionic Energy Die and Rage Damage for their class level. Before, a fixed die was assumed.
- **Conditional Damage Bonuses**: If Elemental Adept's name doesn't say the chosen damage type, the owner is told once, the first time it would have applied.
- **Damage Emanation Automation**: When the GM triggers an emanation, the damage roll now opens for the caster's player instead of the GM. The save card works as before. If the player isn't online, the GM rolls as before.
- **Damage Emanation Automation**: Save cards are now always posted publicly. Before, a GM using a private or blind chat mode hid them from the players, who then couldn't roll their saves.
- **Damage Emanation Automation**: A spell on the list without a save or damage activity now gives the caster a notice, instead of placing an area that silently does nothing.
- **Damage Emanation Automation**: An area whose spell was removed and added back, or replaced by another version, finds the caster's spell again and keeps working. If it can't, or a hand-drawn area has no spell set, the GM gets a notice the first time a creature triggers it.

## [14.91.0] - 2026-11-15
### Added
- **Effects Only on Failed Saves**: The effect tray of a spell or feature that calls for a saving throw now skips creatures that succeeded. *Faerie Fire*, for example, only outlines the creatures that failed their Dexterity save. Effects marked **Always Apply** in the activity still go to every target. A notification tells you who was skipped. Roll the saves before you click Apply: targets that haven't rolled yet still get the effect.

## [14.90.0] - 2026-11-15
### Added
- **Remove Instantaneous Templates on Turn Change**: New *Template Exceptions* list for instantaneous spells whose area lasts. For each spell you pick when its template is removed: kept until you delete it, at the start or end of the caster's next turn, or when combat ends. By default *Ice Storm* is removed at the end of the caster's next turn, when its Difficult Terrain ends, and *Plant Growth* and *Heroes' Feast* are kept. Add your own spells or abilities by identifier or name. The dropdown needs Nik's Foundry Tweaks 14.4.0.

## [14.89.0] - 2026-11-15
### Added
- **Damage Emanation Automation**: Five more spells work out of the box: *Lightning Ring* and *Grave Ground* (Arcana Unleashed), *Spellfire Storm* (Heroes of Faerûn), and *Hunger of Hadar* and *Cordon of Arrows* (Player's Handbook). Worlds that have already edited the *Emanation Spells* list keep their own version: add the new spells there by hand.
- **Damage Emanation Automation**: *Hunger of Hadar* deals its Cold damage when a creature starts its turn in the area and asks for the Acid save when it ends its turn there.
- **Damage Emanation Automation**: *Cordon of Arrows* counts its pieces of ammunition (4, plus 2 per slot level above 2nd) and removes its area when the last one is used. It never targets the caster.
- **Damage Emanation Automation**: Spells that only affect enemies, such as *Grave Ground*, skip creatures on the caster's side.

## [14.88.0] - 2026-11-15
### Added
- **Conditional Damage Bonuses**: Features from Forge of the Artificer, Heroes of Faerûn, Ravenloft and Arcana Unleashed get toggles in the damage dialog: *Pull of Death* (starts on when the target is missing hit points), *Polar Strikes*, *Power from Pain* (while Bloodied), *Ominous Strikes* (starts on against a Frightened target), *Lightning Launcher*, *Guided Precision* (Cartographer spells, or targets outlined by your Faerie Fire) and *Dreaded Necrosis* (in Form of Dread).
- **Conditional Damage Bonuses**: Spell bonuses for *Arcane Firearm*, *Alchemical Savant*, *Arcane Conduit* and *Power from Beyond*. Alchemical Savant and Power from Beyond also appear when you roll a spell's healing.
- **Conditional Damage Bonuses**: *Arcane Jolt* and *Power Surge* spend their uses when ticked.
- **Conditional Damage Bonuses**: *Perfect Poisoner* makes the poison damage dice of an attack, spell or feature roll their highest number, once per turn.

## [14.87.1] - 2026-11-14
### Fixed
- **Damage Emanation Automation**: Players can cast *Spirit Guardians* and the other emanation spells again. Placing the area failed with "lacks permission to create Region", even with the Region permission, because only a GM may create an area that already contains automation. The GM's client now adds the automation right after the player places the area. If no GM is online, the area is placed without it and the player gets a notice.

## [14.87.0] - 2026-11-14
### Added
- **Companion Level Sync**: Companions summoned by class features, such as a Beast Master's Primal Companion, now keep up with their summoner. When the character levels up or an ability score changes, the companion's AC, hit points, Hit Dice, proficiency and attack and damage bonuses update straight away. You no longer need to summon it again. Damage it has taken stays: a companion at 12 / 20 HP becomes 17 / 25.
- **Summon at Full HP**: Companions such as a Primal Companion or a Find Steed mount now arrive at full hit points every time they're summoned. Before, a Primal Companion's first summon showed 5 / 20 HP, and a companion summoned again kept the damage from last time. Dead and Unconscious are cleared as well.

## [14.86.1] - 2026-11-14
### Fixed
- **Compendium Browser Columns**: Choosing a feat from a filtered list during advancement (e.g. a Fighter's Fighting Style) no longer fails with "Cannot use 'in' operator to search for 'value' in 1" and an empty browser.

## [14.86.0] - 2026-11-14
### Added
- **Weapon Mastery Automation**: Vex is automated. When you hit a creature with a Vex weapon and deal damage, you get Advantage on your next attack roll against it before the end of your next turn. A **Vex** effect on your character shows which creature, and it's used up by that attack. The effect's icon can be changed in the settings.

### Changed
- **Weapon Mastery Automation**: Characters set up with midi-qol's own Weapon Mastery automation no longer get Sap, Slow, Topple or Vex twice. The module steps aside for them, and midi-qol applies those masteries.

## [14.85.0] - 2026-11-14
### Added
- **Conditional Damage Bonuses**: Many more Player's Handbook features get a toggle in the damage roll dialog, offered only when their conditions are met: *Colossus Slayer* (starts on when the target is missing hit points), *Divine Strike* (starts on Radiant), *Primal Strike*, *Divine Fury* (while raging), *Frenzy* (while raging and attacking recklessly), *Dreadful Strikes*, *Elemental Epitome*, *Lunar Form* (only in Wild Shape), *Celestial Revelation* (only while transformed) and *Lifedrinker* (only with your Pact Weapon). Once-per-turn features start off after you've used them that turn.
- **Conditional Damage Bonuses**: Features that cost something start off and show what's left: *Dread Ambusher*, *Fire's Burn*, *Frost's Chill*, *Psionic Strike*, *Hand of Harm* (a Focus Point) and *Eldritch Smite* (a Pact Magic slot, only with your Pact Weapon). Ticking one spends the use when you roll.
- **Conditional Damage Bonuses**: *Empowered Evocation* and *Radiant Soul* add their bonus to spell damage, including spells with a saving throw such as *Fireball*.
- **Conditional Damage Bonuses**: *Elemental Adept* works automatically: spell damage of your chosen type treats 1s on the damage dice as 2s. Put the type in the feat's name, e.g. *Elemental Adept (Fire)*.
- **Conditional Damage Bonuses**: Assassins add their Rogue level to Sneak Attack in the first round of combat, and Rangers with *Foe Slayer* roll a d10 for Hunter's Mark.

## [14.84.0] - 2026-11-14
### Added
- **Compendium Browser Columns**: The Feats tab shows which ability scores a feat increases, such as *Cha* for Actor, *Str +1* for Great Weapon Master or *Any* for Resilient, and can be sorted by it.

## [14.83.1] - 2026-11-14
### Fixed
- **Rich Tooltip Race**: Sweeping the cursor quickly across items, for example in the Compendium Browser or a sheet's inventory, no longer leaves the tooltip lagging behind. It used to flip through the items you had passed over, kept changing after the cursor stopped, and could end up showing the wrong item. It now shows the item under the cursor.

## [14.83.0] - 2026-11-14
### Added
- **Compendium Browser Columns**: The Compendium Browser shows extra columns that fit the current tab: level, school and concentration/ritual for spells; rarity, price and weight for items; CR and type for monsters; category and level for feats; hit die, spellcasting and primary ability for classes; the class for subclasses; ability scores and feat for backgrounds; and the vehicle type for vehicles.
- **Compendium Browser Columns**: Click any column header to sort by it, including Results and Source. Click again to reverse the order. Prices sort by gold value, rarity from common to artifact, and entries without a value stay at the bottom.
- **Compendium Browser Columns**: Players can turn the columns on or off for themselves in their personal preferences.
- **Conditional Damage Bonuses**: Great Weapon Fighting now works automatically, under both rule sets. When a character with the fighting style attacks with a melee weapon held in two hands (a Two-Handed weapon, or a Versatile weapon used two-handed), the weapon's damage dice treat 1s and 2s as 3s (2024) or reroll them once (2014). Only the weapon's own dice count, not Sneak Attack, Hex or Divine Smite. Critical hits and Savage Attacker are included. There's no toggle, since there's never a reason not to use it.

## [14.82.0] - 2026-11-14
### Added
- **Damage Emanation Automation**: Fifteen more spells from the Player's Handbook work out of the box: *Blade Barrier*, *Cloud of Daggers*, *Control Water* (Whirlpool), *Evard's Black Tentacles*, *Forbiddance*, *Grease*, *Gust of Wind*, *Incendiary Cloud*, *Insect Plague*, *Jallarzi's Storm of Radiance*, *Sleet Storm*, *Stinking Cloud*, *Wall of Fire*, *Wall of Thorns* and *Web*. Worlds that have already edited the *Emanation Spells* list keep their own version: add the new spells there by hand.
- **Damage Emanation Automation**: Each spell triggers as written. *Web* and *Sleet Storm* trigger when a creature enters or starts its turn inside, *Stinking Cloud* at the start of a turn and *Gust of Wind* at the end of a turn.
- **Damage Emanation Automation**: Spells that deal damage without a save (*Cloud of Daggers*, *Wall of Fire*, *Forbiddance*) roll their damage against the triggered creatures, and spells with a save but no damage (*Grease*, *Web*, *Stinking Cloud*) show their save card. The prompt card offers **Roll Damage** for spells without a save.
- **Damage Emanation Automation**: Areas without a template, such as *Forbiddance*, can be drawn as a region by hand. Add the **Damage Emanation** behavior and drop the spell onto its new **Spell** field. The new **Creature Types** field limits the area to the creature types you choose, and **Triggers** changes what sets it off. Both are also available for every other emanation.
- **Damage Emanation Automation**: *Incendiary Cloud* moves 10 ft each turn with **Move Drifting Areas**, like *Cloudkill*.

## [14.81.1] - 2026-11-13
### Fixed
- **Auto-End Class Features**: Starry Form from the updated Player's Handbook content (3.0) now ends again when the druid becomes incapacitated, including its light and constellation benefits.

### Changed
- **Self Effect Application**: The default *Auto-Apply Effects* list now includes Dodging and Dashing, so Patient Defense and Step of the Wind from the updated Player's Handbook content apply their effects directly again. Worlds that have already edited the list keep their own version: add "Dodging" and "Dashing" there by hand.

## [14.81.0] - 2026-11-13
### Changed
- **Legendary Action Placeholders**: Placeholders now follow the rules for legendary actions: a legendary creature can act after any other creature's turn, ally or enemy. A placeholder now follows every creature's turn. With only one legendary creature in the fight, there's none after its own turn; with several, there's one after every turn, since another legendary creature can act then.
- **Legendary Action Placeholders**: *Auto-Skip When No Uses Left* now looks at each placeholder separately. It skips a placeholder when none of the legendary creatures that could act at that point has uses left, or when the creature before it is defeated. The turn markers during a placeholder turn only show on the legendary creatures that could act at that point.
- **Legendary Action Placeholders**: Placeholders after hidden creatures stay hidden from players, even with *Show Placeholders to Players* on.

### Added
- **Legendary Action Placeholders**: New **Placeholder Placement** option. *After Every Creature's Turn* (default) works as described above. *After Opposing Creatures' Turns Only* gives friendly legendary creatures placeholders only after hostile creatures, and hostile ones only after friendly creatures, by token disposition. Neutral and secret legendary creatures still get them after every creature. Both apply to combats started afterwards.

## [14.80.1] - 2026-11-13
### Changed
- **Weapon Mastery Automation**: Sap and Slow now use the system's own "until the start of the source's next turn" duration, which the effect shows. Out of combat they end as soon as game time moves on instead of staying until removed.
- **Reckless Attack Automation**: Attacking recklessly out of combat now also makes the creature Reckless. The effect uses the system's own "until the start of your next turn" duration, so out of combat it ends as soon as game time moves on.

### Fixed
- **Roll Dialogs Off-Screen**: Attack and other roll dialogs opened near the bottom of the screen no longer cut off their roll buttons. A dialog that grows after it opens moves back up so it stays fully visible.

## [14.80.0] - 2026-11-13
### Added
- **Condition Advantage & Disadvantage**: Conditions now affect attack rolls, as Prone already did. Blinded and Invisible creatures (with exceptions for Blindsight, Truesight and See Invisibility), Restrained, Paralyzed, Petrified, Stunned, Unconscious, Poisoned, Frightened, Grappled (2024 rules) and Dodging creatures give the attacker Advantage or Disadvantage, so the roll dialog opens with the right mode selected. Frightened creatures also have Disadvantage on ability checks. Hits against Paralyzed or Unconscious creatures from within 5 feet are critical hits, and Paralyzed, Petrified, Stunned and Unconscious creatures fail Strength and Dexterity saves automatically. Each rule can be turned off on its own. Off while Automated Conditions 5e or midi-qol's optional Condition Rules are active.

- **Reckless Attack Automation**: Barbarians decide on Reckless Attack right when they attack, without clicking the feature: a checkbox in the attack roll dialog, or a quick Yes / No prompt when the dialog is skipped (e.g. midi-qol fast-forward). It is offered on the first attack of their turn. Attacking recklessly gives Advantage, and attacks against them have Advantage until the start of their next turn. Follows the 2014 rules (melee Strength attacks, this turn only) or the 2024 rules (all Strength attacks until their next turn), depending on the feature. Players can turn the choice off in their personal settings.

### Changed
- **Prone Rules**: **Prone Attack Rolls** is also switched off while midi-qol's optional Condition Rules are on, as they handle Prone themselves.

## [14.79.1] - 2026-11-12
### Changed
- **Auto-Apply Status at 0 HP**: It also works the other way round: giving a dead creature Unconscious removes Dead. Other effects that make a creature unconscious, like *Sleep*, don't.

## [14.79.0] - 2026-11-12
### Changed
- **Auto-Apply Status at 0 HP**: A creature that becomes Dead loses Unconscious, also when you set Dead by hand from the token HUD or another module adds it. Before, only Dead applied by this feature did that.

## [14.78.0] - 2026-11-12
### Changed
- **Chat Card Styling Improvements**: **Apply Healing** buttons are now green and **Apply Temp HP** buttons blue, matching the healing and temp HP roll results. **Apply Damage** stays crimson.

### Fixed
- **Untyped Healing**: Healing from abilities whose heal activity has no healing type selected (common on imported or hand-made items) no longer gets applied as damage. It now rolls as Healing, and healing rolls already in chat apply as healing too.

## [14.77.1] - 2026-11-12
### Changed
- **Chat Card Styling Improvements**: Card buttons now use the same words as D&D 5e: **Attack** (was Atk), **Damage** (was Dmg), **Roll** (was Use, for formula rolls) and **Area** (was Template). On D&D 5e 6.1 these come from the system itself, so they appear in your Foundry language. Save buttons still show the ability, e.g. **DEX Save**.
- **Compatibility**: Verified with D&D 5e 6.1.0. 6.0.x is still supported.

### Fixed
- **Chat Card Styling Improvements**: Works with the final D&D 5e 6.1 release, which gives Attack, Damage, Save and other card buttons their own text labels. The buttons keep their colors and short labels (such as **DEX Save**) instead of falling back to the plain system look, and labels are no longer shown twice.
- **Auto-Roll Concentration Saves**: On D&D 5e 6.1, the system's own **Break** button is removed from concentration save cards again, so only the **End Concentration** button is shown.

## [14.77.0] - 2026-11-11
### Changed
- **Legendary Action Placeholders**: Player characters and other creatures can now have legendary actions too. A creature counts as legendary if it has a Legendary Actions count (as before) or a feature whose activation is set to **Legendary Action**, for example legendary actions you gave your players. Placeholders then appear even when no hostile legendary creature is in the fight. Turn markers on placeholder turns and *Auto-Skip When No Uses Left* also count these features' remaining uses. A feature without limited uses counts as always available.

## [14.76.0] - 2026-11-11
### Added
- **Conditional Damage Bonuses**: Genie warlocks get a *Genie's Wrath* toggle when they hit with an attack on their own turn, adding their proficiency bonus as extra damage once per turn. Pick your patron's damage type (bludgeoning, thunder, fire or cold) in the damage dialog once, and it's remembered for later rolls.

## [14.75.0] - 2026-11-11
### Changed
- **Conditional Damage Bonuses**: Sneak Attack now checks whether the attack qualifies. The toggle starts on when the attack had Advantage, or when an ally who isn't Incapacitated is within 5 ft of the target and the attack didn't have Disadvantage. Swashbucklers with *Rakish Audacity* also qualify when no other creature is near them. Otherwise it starts off, so quick damage rolls no longer add Sneak Attack to hits that don't qualify. Hover the toggle to see why. You can still turn it on yourself. Also works with midi-qol.

## [14.74.0] - 2026-11-11
### Added
- **Remove Instantaneous Templates on Turn Change**: In combat, templates of spells and abilities with an instantaneous duration, like *Fireball*, *Burning Hands* or breath weapons, are now deleted when the turn changes and when the combat ends. Templates of lasting spells and templates drawn by hand stay. On by default; the GM can turn it off in the settings dashboard under Templates & Placement.

## [14.73.0] - 2026-11-10
### Added
- **Self-Targeted Activities Target Self**: Abilities that only affect their user, like *Second Wind* or *Rage*, now target the user's own token on their chat cards, even if an enemy is still targeted from the last attack. The damage, healing and effect trays then apply to the right creature. Your own targets stay as they are. A short notification says when targets were replaced. On by default; players can turn it off for themselves. Disabled while midi-qol is active, which already does this.

## [14.72.3] - 2026-11-10
### Changed
- **Chat Card Styling Improvements**: The labels in front of roll results are spelled out: ATTACK (was ATK), DAMAGE (was DMG), CHECK (was CHK) and CHARGE (was RCH, for monster recharge rolls).

## [14.72.2] - 2026-11-09
### Changed
- **Detailed Roll Breakdown Overlay**: Attack bonuses are labelled ATK (was "Attack Bonus"), with and without midi-qol, also in older messages.

## [14.72.1] - 2026-11-09
### Fixed
- **Detailed Roll Breakdown Overlay**: With midi-qol, the roll formula on midi-qol's card now shows the short labels like without midi-qol (`3[STR] + 3[PB] + 1[MGC]` instead of `3[Strength] + 3[Proficiency] + 1[Magical Bonus]`). The breakdown also lists these bonuses as PB and MGC instead of "Proficiency" and "Magical Bonus".
- **Detailed Roll Breakdown Overlay**: Ammunition bonuses are labelled AMMO (was "Magic Ammo", or "Ammunition" with midi-qol), also in older messages.

## [14.72.0] - 2026-11-09
### Added
- **Spell Slots Expend Left to Right**: Spell slots on character and NPC sheets are now expended from the left. Clicking the 1st slot expends just that slot instead of all the others, clicking the 3rd expends slots 1 to 3, and clicking the right-most expended slot gives it back. On by default; players can turn it on or off for themselves. Temporary slots work as before.

## [14.71.4] - 2026-11-08
### Changed
- **Personal settings**: Eight features that only change what you see or how you work on your own screen can now also be turned on for yourself when the GM left them off: Chat Card Styling Improvements, Item Sheet Attunement Tag (and its item tooltip option), Item / Spell Add: Choice Dialog, Roll Mode Highlight, Cursor Keyboard Hints, Template Placement Controls HUD, Enhanced Summoning Placement HUD and Token HUD Condition Palette. Their personal setting now offers **Use World Setting** (the default, follows the GM), **On** and **Off**. Anyone who had turned one of them off keeps it off.
- Requires Nik's Foundry Tweaks 14.2.2 or later.

## [14.71.3] - 2026-11-08
### Fixed
- **Token HUD Condition Palette**: Works alongside Monk's Little Details. While the palette is on, Monk's "Alter Token HUD Status" changes (its own labels, colours, column layout and the Clear All button) are no longer applied on top of it, so the palette no longer looks broken. With the palette off (for the world or just for you), Monk's version shows as before.
- **Token HUD Condition Palette**: Conditions and other effects are now each sorted strictly A–Z by name, in your language. Dead and the Cover statuses no longer sit at the top of Other Effects, and statuses added by other modules no longer jump to the top.

## [14.71.2] - 2026-11-07
### Fixed
- **Rules-Accurate Cones on Square Grids**: Scrolling during placement reaches all 8 cone directions again. With some mice and scroll settings (for example Windows set to 3 lines per notch) a notch could skip a direction, so only 4 were reachable.
- **Template Placement Controls HUD**: Slow, notch-by-notch scrolling now rotates templates on every notch. With some mice (for example Windows set to 1 line per notch) several notches were needed before anything turned.

## [14.71.1] - 2026-11-07
### Fixed
- **Player Damage Prompt**: No more libWrapper warning that Nik's DnD5e Tweaks and Nik's Foundry Tweaks "modify the same FoundryVTT functionality" when chat messages are shown, for example after a damage roll or when the world loads. Damage prompts are shown and hidden exactly as before.
- **Healing Context Menu**, **Disable Active Effect Expiry** and **Fix Pact Magic Formula Scaling**: Work more smoothly alongside other modules that change the same parts of Foundry or D&D 5e, so libWrapper no longer warns about a possible conflict. Nothing changes in how these features behave.

## [14.71.0] - 2026-11-07
### Added
- **French translation**: The module is now available in French, reviewed by Kameleau. Thank you!

## [14.70.0] - 2026-11-06
### Changed
- **Now requires Nik's Foundry Tweaks**: The tweaks that don't depend on D&D 5e moved to the new module [Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks), so they work in any game system: Readable Text Size, Sheet Pop-out Button, Clean Sheet Window Titles, Context Menu Styling, Reliable Chat Log Auto-Scroll, Hide Private GM Rolls from Players, Actor Directory Disposition Dots, Sidebar Multi-line Names, Sync Browser Tab Title, Toolbar Limitation, Carolingian UI Theme Harmony, Clear Targets Token Control Button, Disable Underground Token Hiding, Enhanced Teleport Targeting UI, Auto-Add Tokens to Combat, Auto-Unpause When Logging In and Debug Mode. Foundry offers to install it with this update. Everything works as before, and your settings for these features are copied over automatically the first time the world loads.
- **Settings Dashboard**: Now shared with Nik's Foundry Tweaks and called **Nik's Tweaks**. Settings from this module carry a small **5e** badge. Open it from *Configure Settings → Nik's Foundry Tweaks → Configure Module*; Nik's DnD5e Tweaks no longer has its own section in Configure Settings. Exports made with earlier versions can still be imported there.

## [14.69.0] - 2026-11-06
### Changed
- **Settings Dashboard**: Rebuilt behind the scenes to prepare for Nik's Foundry Tweaks, an upcoming companion module for system-independent tweaks that will share this dashboard. Nothing changes in how the dashboard looks or works, and all settings stay as they are.
- **Settings Dashboard**: *Export JSON* saves files in a new layout. Files exported with earlier versions can still be imported.

## [14.68.0] - 2026-11-06
### Added
- **Grid-Based Templates**: Templates can follow the scene's grid instead of being drawn as round shapes. On a square grid with 5/5/5 diagonals a 20 ft sphere covers a square of squares, with 5/10/5 diagonals an octagon, and on hex grids round shapes follow the hexes. Choose which template types it applies to: cones, cubes, lines and emanations are on by default, circles, spheres and rings can be turned on too. Works for spell and item templates and for templates drawn with Foundry's template tools; templates already on the scene keep their shape. On by default; change it in the settings dashboard (Templates). Works with midi-qol.

## [14.67.7] - 2026-11-06
### Fixed
- **Readable Text Size**: With Carolingian UI active, attack, damage, check and save text in item tooltips is now as large as the rest of the description. It used to stay at the small default size.
- **Readable Text Size**: With Carolingian UI's chat styling active, chat card descriptions get the extra line spacing of the Chat Cards option everywhere, not only in paragraphs.

## [14.67.6] - 2026-11-05
### Fixed
- **Prone Rules**: Standing up from Prone costs half the creature's Speed again. While moving after standing up, the ruler charged the cost twice, so it looked as if the creature's whole Speed was gone after one step.

## [14.67.5] - 2026-11-05
### Changed
- **Rules-Accurate Cones on Square Grids**: Now turned on by default. Worlds where the GM has already switched it off keep it off.

### Fixed
- **Auto-Roll / Prompt Concentration Saves**: The End Concentration button on a concentration save card now changes to "Concentration Ended" for everyone at the table. Before, it only changed for the person who clicked it, so a GM still saw an active button after a player ended concentration (and the other way round). It also updates when concentration ends some other way, such as from the character sheet or a failed save.
- **Chat Card Styling Improvements**: Closed damage and effects trays are fully hidden again. A thin strip at the top of their Apply buttons used to show below the tray label.

## [14.67.4] - 2026-11-04
### Fixed
- **Auto-Roll / Prompt Concentration Saves**: The End Concentration button and the "Concentrating on" badge show up on concentration save cards and prompt cards again. They were missing, and the system's own Break button was hidden too, which left no way to end concentration from the card.

## [14.67.3] - 2026-11-04
### Fixed
- **Auto-End Class Features**: When several unlinked tokens of the same creature fall at once (for example from one Fireball), Rage, Wrath of the Sea and Starry Form now end for each of them, not just the last one.

## [14.67.2] - 2026-11-04
### Fixed
- **Auto-End Concentration**: The chat message now names the condition that actually ended concentration. A character dropping to 0 HP who becomes Unconscious and Prone now loses concentration "due to Unconscious" instead of "due to Prone".
- **Auto-End Class Features**: Same fix for the messages about Rage, Wrath of the Sea and Starry Form ending.

## [14.67.1] - 2026-11-04
### Fixed
- **Auto-Roll / Prompt Concentration Saves**: No longer rolls a concentration save when the system skips one, for example when a Wild Shape or Polymorph ends or when only a creature's maximum HP drops.
- **Auto-Roll / Prompt Concentration Saves**: The "Concentrating on" badge and the End Concentration button no longer appear on an unrelated earlier save card (such as a Dexterity save) after a concentration save.
- **Auto-End Concentration**: When several unlinked tokens of the same creature fall at once (for example from one Fireball), each of them now loses concentration, not just the last one.
- **Mage Slayer: Concentration Disadvantage**: Disadvantage no longer carries over to a later, unrelated concentration save rolled by the GM or another player. It now lapses after 2 minutes if no save is rolled.

## [14.67.0] - 2026-11-04
### Added
- **Rules-Accurate Cones on Square Grids**: Cone templates on square grids can follow the D&D grid rules. A cone starts at a grid intersection and has exactly 1, 2, 3, 4 … squares at 5, 10, 15, 20 … ft from it, so a 15 ft cone always covers 6 squares. Each cone fills the wedge between two neighbouring grid directions, and scrolling turns it to the next wedge, 45° at a time. Highlighting and auto-targeting use the same squares. Off by default; turn it on in the settings dashboard (Templates). Not available while midi-qol is active.

### Fixed
- **Death Ward Automation**: Fixed an error on startup ("Cannot access 'MODULE_ID' before initialization") that came with 14.66.0.

## [14.66.0] - 2026-11-04
### Added
- **Death Ward Automation**: The first time a creature under Death Ward would drop to 0 HP, it drops to 1 HP instead and the spell ends on its own. A chat message says so. Works with midi-qol too.

## [14.65.0] - 2026-11-04
### Added
- **Undead Fortitude Automation**: When damage would drop a creature with Undead Fortitude to 0 HP, it rolls its Constitution save (DC 5 + the damage taken) and stays at 1 HP on a success. Radiant damage and critical hits skip the save, and the GM gets a short note saying why. Works with midi-qol too.

## [14.64.0] - 2026-11-04
### Added
- **Settings Dashboard**: A new **Overview** tab shows every feature as a card with a short summary, whether it is on, a switch to turn it on or off, and a link to its documentation. Click a feature's name to see all its options.
- **Settings Dashboard**: Quick filters show only settings that are changed from their default, new, turned off, need a reload, or are handled by another module.
- **Settings Dashboard**: New settings are marked **New** until you've opened the dashboard once, the Overview lists them, and the dashboard button in Configure Settings shows how many there are.
- **Settings Dashboard**: World settings and the matching personal settings now point to each other. Your personal setting shows whether the world setting is on and is dimmed when it is off, since it has no effect then.
- **Settings Dashboard**: Settings changed from their default are marked and can be reset one by one. *Save Changes* shows how many changes are unsaved, and closing with unsaved changes asks first.
- **Settings Dashboard**: Every feature links to its section in the documentation.
- **Token HUD Condition Palette**: A gear at the bottom of the palette opens the Hidden Statuses setting (for users who can change settings).
- Macros and other modules can open the dashboard at a setting with `game.modules.get("niks-dnd5e-tweaks").api.openSettings("settingKey")`.

### Changed
- **Settings Dashboard**: Search finds settings by related terms too (e.g. *Topple*, *Misty Step*, *Sneak Attack*), words can be in any order, and matches are highlighted. Press Enter to jump to the first result. Switching tabs no longer clears the search.
- **Settings Dashboard**: Descriptions take one line by default. Click one to read it in full, or switch to full descriptions in the header.
- **Settings Dashboard**: The large Combat & Automation tab is split into **Combat Flow**, **Rolls & Damage** and **Conditions & Effects**. Canvas & Tokens is split into tokens and template placement, and the two Prone features now sit together.
- **Settings Dashboard**: Players see their Personal Preferences and an **Active in This World** list of the features the GM turned on, instead of every world setting greyed out.
- The README is grouped like the dashboard tabs, and the features that had no description there now have one.

## [14.63.2] - 2026-11-04
### Fixed
- **Token HUD Condition Palette**: A single long status name (such as midi-qol's "Invisible (until it attacks…)") no longer widens its column and stretches the whole palette. All columns now have the same width; long names are shortened and show in full when you hover over them.

## [14.63.1] - 2026-11-04
### Removed
- Removed the French, Spanish, Italian, Brazilian Portuguese, Japanese, Polish and Czech translations. They were machine-translated and never checked by a native speaker. Players who use Foundry in one of these languages now see this module in English. Translations by native speakers are welcome as an issue or pull request.

## [14.63.0] - 2026-11-04
### Added
- **Prone Rules**: Prone tokens now crawl. They switch to the Crawl movement action, and walking while Prone costs double movement, as crawling does.
- **Prone Rules**: Standing up on your own turn in combat costs half your Speed. The cost shows in the ruler on your first step after standing up and counts toward your movement for the turn. Players can't stand up without enough movement left.
- **Prone Rules**: Attacking while Prone has Disadvantage. Attacks against a Prone creature have Advantage from within 5 feet and Disadvantage from farther away. Works with midi-qol. This part is switched off while Automated Conditions 5e is active, which already handles it.
- **Token HUD Condition Palette**: The status palette in the Token HUD now lists every status with its name. Conditions and other effects are grouped, active ones are highlighted (with their level for Exhaustion and similar conditions, and a mark when shown as an overlay), and the palette button shows how many are active. Players can switch back to the icon grid in their personal settings.
- **Token HUD Condition Palette**: The GM can hide statuses from the palette in a small picker in the settings. Dehydration, Malnutrition and Suffocation are hidden by default. A hidden status still shows while a token has it, so it can be removed.

## [14.62.0] - 2026-11-03
### Changed
- **Auto-Target Tokens in Spell Templates**: Targeting now follows what the spell or feature says it affects. "Ally" areas only target the caster's allies, "Enemy" areas only its opponents, and "Self" areas only the caster. Areas that affect only creatures no longer target vehicles.
- **Auto-Target Tokens in Spell Templates**: Dead and defeated creatures, party and encounter tokens, and Item Piles are no longer targeted. Creatures that are only unconscious still are, so healing reaches them.
- **Auto-Target Tokens in Spell Templates**: Tokens with the Secret disposition are always targeted, whether the area hits allies or opponents, so area spells don't reveal what side they are on.
- **Auto-Target Tokens in Spell Templates**: Saving throw spells with **Choose Targets**, such as *Slow*, now only target the caster's opponents, like damaging spells already did.
- **Auto-Target Tokens in Spell Templates**: Areas placed by the GM no longer target tokens hidden from players, unless the caster is hidden as well.

### Fixed
- **Auto-Target Tokens in Spell Templates**: When the GM placed a cone or line without a caster token, tokens the GM happened to have selected were wrongly left out of the targets.

## [14.61.1] - 2026-11-03
### Fixed
- **Placeables Sidebar Recovery** (silent patch): When the Placeables sidebar failed to show its token list once, for example after deleting tokens whose actor had been deleted, the sidebar moved to the left and stayed broken until you reloaded the page. It now recovers on its own the next time the list updates.

## [14.61.0] - 2026-11-02
### Added
- The module is now available in German, French, Spanish, Italian, Brazilian Portuguese, Japanese, Polish and Czech.

## [14.60.2] - 2026-11-02
### Fixed
- **Self Effect Application Prompt**: Applying an effect the character already had from an earlier use (such as Rage) no longer drops its conditions. A bonus limited to, for example, Strength attacks stays limited to them instead of applying to everything.

## [14.60.1] - 2026-11-01
### Changed
- **Weapon Mastery Automation**: When a creature uses a Legendary Resistance to succeed on a failed Topple saving throw, it is no longer Prone, and the Topple card shows that the resistance was used.

## [14.60.0] - 2026-11-01
### Added
- **Weapon Mastery Automation**: Topple is now automated. When the damage of a Topple attack is applied, the creature makes a Constitution saving throw (DC 8 + the attack's ability modifier + the attacker's Proficiency Bonus) and is knocked Prone on a failure. By default its owners get a card with a save button that shows the outcome afterwards, and the roll dialog opens right away for the creature's player (or for the GM if no owner is online), just like concentration saves. A new setting switches to the card only, or rolls the save automatically instead. Works with midi-qol.

## [14.59.1] - 2026-10-31
### Fixed
- **Conditional Damage Bonuses**: *Brutal Strike* uses the damage set on the feature itself, as in the D&D 5e 6.1 compendium, including your own changes to it. Barbarians built from older content keep working as before.

## [14.59.0] - 2026-10-31
### Changed
- **D&D 5e 6.1 support**: The module now accepts D&D 5e 6.1 and keeps working on 6.0.

### Fixed
- **Player Damage Prompt**:
  - On D&D 5e 6.1, effects that let an attack ignore resistance, immunity or vulnerability, or turn immunity into resistance, are now respected when you click Apply, just like on the system's own damage card.
  - The damage breakdown now matches what is actually applied, for example when a magical weapon bypasses a resistance.
- **Dragging Items Between Actors**: On D&D 5e 6.1, moving a stack onto a group or encounter sheet asks how many to move again, instead of moving the whole stack.
- **Detailed Roll Breakdown Overlay**: On D&D 5e 6.1, right-clicking a damage card target whose actor no longer exists no longer causes an error.
- **Conditional Damage Bonuses** (*Charger*) and **Damage Emanation Automation** (drifting areas) no longer log deprecation warnings on D&D 5e 6.1 when converting distances.

## [14.58.1] - 2026-10-30
### Fixed
- **Auto-Open Damage Dialog for Saves**: When an area spell such as *Acid Splash* was cast while creatures from an earlier cast were still targeted, the damage card listed those old creatures instead of the ones caught in the new area. It now uses the creatures inside the new area.

## [14.58.0] - 2026-10-30
### Added
- **Damage Emanation Automation**:
  - *Moonbeam*, *Cloudkill* and *Doomtide* are now automated too. A creature makes the save when it enters the area, when the area moves into its space, or when it ends its turn inside, once per turn.
  - These placed areas affect every creature inside, including the caster and their allies, as written. **Exclude Allies** now only applies to emanations centered on the caster and to spells that let the caster choose who is affected.
  - *Cloudkill* and *Doomtide* move 10 feet away from the caster at the start of each of the caster's turns. Turn on the new **Move Drifting Areas** setting for this (off by default); otherwise move the area by hand.
  - To move *Moonbeam*, drag its area on the Regions layer. Creatures it lands on make their save.
  - Worlds with a customised **Emanation Spells** list get the three new spells added to it.

## [14.57.0] - 2026-10-30
### Changed
- **Auto-Clear Movement History** has been removed. Foundry V14 already clears every combatant's movement history at the start of each turn, so the feature only repeated that work. Movement trails behave the same as before.

### Fixed
- **Player Damage Prompt**: When a player's damage roll carried no targets, the prompt could be sent for whatever tokens the GM had targeted. It now only falls back to canvas targets for the GM's own rolls.
- **Sheet Pop-out Button**: Turning the button off now removes it reliably, even after the setting was switched on and off during the session.
- **Reliable Chat Log Auto-Scroll**: Turning the feature on mid-session now keeps working after the chat log redraws, and snaps to your own new messages, without needing a reload.
- **Template, Summon and Teleport placement banners** are now centred on the visible canvas between the scene controls and the sidebar, as intended.
- New worlds now start with **Prompt for Initiative** set to its intended default (**Players**) instead of **All**.
- Slightly less work on every render for **Actor Directory Disposition Dots**, **Force Compendium Browser**, **NPC Hit Point Scaling**, **Toolbar Limitation** and the **Item / Spell Add choice dialog**. Toolbar Limitation no longer watches the scene controls while it is turned off.

## [14.56.4] - 2026-10-30
### Fixed
- **Player Damage Prompt**: The damage prompt for an attack could fail to appear when the damage roll wasn't linked to the attack's usage card. It now shows up as expected.

## [14.56.3] - 2026-10-30
### Fixed
- The **Cast at Level** choice is back on activities like *Moonbeam*'s damage, where you need it to pick the level the spell was cast at. 14.55.2 had hidden it there by mistake. It stays hidden only on spells that are never cast with a spell slot, such as *Mystic Arcanum*.
- The misleading "You have no available spell slots" warning is no longer shown when the spell isn't using a slot. This fix turns itself off from D&D 5e 6.1.0, which fixes the warning itself.

## [14.56.2] - 2026-10-29
### Fixed
- **Detailed Roll Breakdown Overlay**: Damage bonuses that use a hyphenated scale value with a label, such as `+@scale.barbarian.rage-damage[Rage]`, no longer cause an error that stops the damage from being rolled.

## [14.56.1] - 2026-10-29
### Fixed
- **Readable Text Size**: Now also applies while you edit an item description, and to item types that show a single description. Journal and biography editors keep the larger text as well.
- **Dragging Items Between Actors**: Dropping an item from another actor into an open container window (e.g. the party's backpack) now moves it too, and asks how many to move for stacks. Before, it always left a copy behind.

## [14.56.0] - 2026-10-29
### Added
- **Readable Text Size**: Descriptions are now easier to read. Journal pages, item descriptions, biographies (including Ideals, Bonds, Flaws, Personality Traits, Appearance and the Alignment / Eyes / Height fields on character sheets), items expanded on your sheet and item tooltips use larger text with more space between lines, while the rest of the interface stays the same size. The GM chooses **Comfortable** (default), **Large** or **Off** for the world, and each player can override it under Personal Preferences (default: **Use World Setting**). A separate option also enlarges descriptions in chat cards.

### Fixed
- Removed the deprecation warnings Foundry showed in the browser console for the settings dashboard (import, export, file picker), template Shift-snapping, template and summon placement, Retroactive Advantage and the Item / Spell Add choice dialog. These features keep working the same and are ready for Foundry V15, which removes the old names.

## [14.55.3] - 2026-10-29
### Fixed
- **Chat Card Styling Improvements**: Target names and damage numbers in damage trays no longer break onto two lines when Foundry's **Font Size** is set above the default or the chat is in a narrow popout. The **Targeted** / **Selected** button gets narrower when space is tight, and names that still don't fit end in "…" (click the target to see the full name).

## [14.55.2] - 2026-10-29
### Fixed
- Spells you cast without a spell slot no longer show the **Cast at Level** choice or the "You have no available spell slots" warning when you use them. This covers spells cast with the item's or activity's own uses, such as *Mystic Arcanum*, feat spells and innate spells. They are cast at their own level, as intended. Spells that do use a slot, or whose activity allows its own scaling, are unchanged.

## [14.55.1] - 2026-10-28
### Changed
- **Detailed Roll Breakdown Overlay** with midi-qol: Clicking the attack or damage total on midi-qol's combined card now shows the detailed breakdown too, with every die and bonus and where it came from. Before, midi-qol showed its own plain list of dice there. midi-qol's notes on where advantage or a bonus came from are kept at the top. Rolls that midi-qol hides from players stay hidden.

### Fixed
- **Detailed Roll Breakdown Overlay**: A save or check shown inside midi-qol's combined card could show the card's damage breakdown when you clicked its total. It now shows its own roll.

## [14.55.0] - 2026-10-28
### Changed
- **Chat Card Styling Improvements** with midi-qol:
  - midi-qol's Attack, Damage and Apply Effects buttons are now color-coded like the other card buttons (violet, orange and gold).
  - When midi-qol's **Colored Border Messages** is on, the left edge of every card keeps the player's color. Roll and whisper colors still show in the card's background tint.

### Fixed
- **Chat Card Styling Improvements**: The number on the d20 next to a roll result is now centered in its hexagon, and a single die is the same size as the dice shown for advantage and disadvantage.
- **Chat Card Styling Improvements**: The d20 number is now always easy to read. It turns white on dark dice (dark themes and fumbles) and stays black on light ones (light themes and critical hits).
- **Chat Card Styling Improvements**: With midi-qol, save results shown inside its card could show the dice of the card's attack roll. They now show no dice, as in D&D 5e.
- **Chat Card Styling Improvements**: Rolls that midi-qol hides from players as "??" no longer reveal the d20 result through the advantage / disadvantage dice display.

## [14.54.0] - 2026-10-28
### Added
- **Damage Emanation Automation**:
  - *Spirit Guardians*, *Conjure Woodland Beings*, *Cacophonic Shield*, *Dirge* and *Yolande's Regal Presence* now trigger their saving throw and damage on their own when a creature enters the emanation, the emanation moves into a creature's space as the caster moves, or a creature ends its turn inside it.
  - Each creature saves only once per turn. Creatures already inside when the spell is cast are left to the cast itself. Turning the emanation off and on, revealing it, or placing or summoning a token inside it doesn't count as entering. Creatures triggered at the same moment share one save card, and creatures triggered later in the same turn are added to that turn's card until someone rolls or skips it. This also covers a group of monsters with the same initiative ending their turns in the emanation one after another.
  - The usual save card is used at the level the spell was cast, without spending a spell slot, so Deafened, Prone and other effects are applied as normal. They end when the caster stops concentrating.
  - By default, the caster's player and the GM get a card listing the triggered creatures, with **Roll Saves** and **Skip** buttons. If the player and the GM both click, only the first click counts. The new **Trigger Mode** setting can send it to the GM only, or roll automatically.
  - The emanation is removed from the scene when the caster stops concentrating.
  - Casting one of these spells always offers to place its emanation, even when the spell's casting activity has template placement turned off (*Yolande's Regal Presence*). Pushing a creature away with *Yolande's Regal Presence* is still done by hand.
  - New settings: **Emanation Spells** (add more spells by identifier), **Only During Combat**, **Exclude Allies**, **Respect "Creature You Can See"** (*Conjure Woodland Beings*, *Yolande's Regal Presence*) and **Remember Damage Type** (*Spirit Guardians*' Radiant or Necrotic choice).
  - Spell authors can also add **Damage Emanation** in an activity's **Behaviors** tab.

### Changed
- **Chat Card Styling Improvements**: The **Apply** buttons in damage and effects trays are now taller, bolder and color-coded (crimson for damage and healing, gold for effects), so they are easier to spot. They also say what they do: **Apply Damage**, **Apply Healing**, **Apply Temp HP** or **Apply Effect**. When every target would get exactly the same amount, the button shows it, e.g. **Apply 17 Damage** or **Apply 6 Temp HP**. It updates as you change targets, multipliers or resistance toggles. Cards only grow by a few pixels, because the empty space at the bottom of the tray is used for it.
- **Settings Dashboard**: Settings that have no effect because midi-qol or Automated Masteries 5e handles the job are now greyed out and locked, with a badge naming that module. This covers template auto-targeting, template grid snapping, attack damage prompts and auto-rolls, auto-open damage for saves (midi-qol) and Weapon Mastery Automation (Automated Masteries 5e). Your previous choice is kept for when that module is turned off.

## [14.53.0] - 2026-10-27
### Added
- **Dragging Items Between Actors**: Dragging an inventory item from one actor to another, such as from a character to the party group, now moves it instead of copying it. A new setting lets you choose **Always Move** (default), **Move, but Copy from NPCs** or **Always Copy** (the D&D 5e default). Shift still forces a move and Ctrl a copy. When you aren't allowed to remove the item from the original actor, it is copied instead. Spells, features and classes are always copied.
- **Move Part of a Stack**: Moving a stack of more than one item to another actor now asks how many to move, so you can hand over 5 of your 20 arrows in one drag. The rest stays where it was. Containers always move whole.

## [14.52.0] - 2026-10-27
### Fixed
- **Animated HP Bars**: Token HP bars now animate smoothly when a creature takes damage or is healed, like Foundry V14's other token bars. Before, the D&D 5e HP bar jumped straight to its new value. Temporary HP, temporary max HP and the bar colour animate too.

## [14.51.0] - 2026-10-27
### Changed
- **midi-qol Compatibility**:
  - **Weapon Mastery Automation**: Sap and Slow now work with midi-qol. Before, they never triggered while midi-qol was active.
  - **Magic Resistance Automation**: No longer turns off with midi-qol. Saves requested by midi-qol now get Advantage too, including from Spell Resistance, Gnome Cunning and the Mantle of Spell Resistance, which midi-qol doesn't recognise.
  - **Auto-Roll Concentration Saves**: Only steps aside when midi-qol actually rolls concentration saves itself (*Chat Message + Auto Roll* or *Roll Concentration Item*). With *Chat Message Only*, saves are auto-rolled again. midi-qol's own concentration request is no longer replaced by this module's player prompt, and concentration is no longer ended twice on a failed save.
  - **Auto-Apply Status at 0 HP**: When midi-qol's *Add Dead/Unconscious* is on, midi-qol decides the 0 HP status and the defeated mark, so the two modules no longer swap a token between Dead and Unconscious. Dead after three failed death saves, clean-up on healing and removing tokens from combat still work.
  - **Snap Templates to Grid Intersections**: Turns off while midi-qol is active. It could move a template after midi-qol had already chosen its targets. Use midi-qol's *Template Grid Snapping* instead.
  - **Prompt / Auto-Roll Attack Damage**: Turns off while midi-qol is active, whatever its damage settings. Use midi-qol's *Auto Roll Damage* instead.
  - **Player Damage Prompt**: No longer prompts for damage rolled inside a midi-qol workflow.
  - **Retroactive Advantage**: No longer offered on midi-qol cards, because midi-qol wouldn't update its hit and save results.
- **Automated Conditions 5e Compatibility**:
  - **Roll Mode Highlight** now highlights the button Automated Conditions 5e recommends, so both modules agree.
- **Automated Masteries 5e Compatibility**:
  - **Weapon Mastery Automation** turns off while Automated Masteries 5e is active, so creatures aren't sapped or slowed twice.
  - The **Graze** damage prompt is skipped, since Automated Masteries 5e rolls Graze damage itself.
  - The **Cleave** toggle no longer appears in damage dialogs, since Automated Masteries 5e already rolls the Cleave attack without your ability modifier.

## [14.50.0] - 2026-10-26
### Added
- **Magic Resistance Automation**:
  - Creatures with Magic Resistance now automatically make saving throws against spells and magical effects with Advantage. The roll dialog opens with Advantage already selected, and Disadvantage still cancels it out.
  - Also covers Gnome Cunning (2014, Intelligence, Wisdom and Charisma saves only), Spell Resistance (School of Abjuration) and an equipped, attuned Mantle of Spell Resistance. As written, Spell Resistance and the Mantle only work against spells, not other magical effects.
  - Magic items, potions, scrolls, wands and rods count as magical. Monster features count when they have the **Magical** property ticked. You can change this with the new **What Counts as Magical** setting.
  - Concentration saves are not affected. The feature turns itself off while midi-qol is active.

## [14.49.1] - 2026-10-23
### Added
- **Self Effect Application: Auto-Apply Effects**:
  - New setting: a comma-separated list of effect names. By default it covers self-only features and spells from the Player's Handbook, such as Rage, Bladesong, Innate Sorcery, Patient Defense, Divine Favor and *Shield*'s Imperceptible Barrier. When one of these effects would normally need the self-effect message's Apply button, it is applied to your token straight away. The message is still posted, showing the effect as applied with an **Undo** button.
  - The **Apply Effects** tray on the activity's chat card is collapsed when this happens, and also when the effect is already active and you use the feature again (no new self-effect message is posted in that case).
  - Effects not on the list still get the usual Apply button in the same message.

### Changed
- **Settings Dashboard: List Editor**:
  - Name lists (**Always Prompt Features** and **Auto-Apply Effects**) now have an **Edit List** button instead of a long text field. It opens a small window where you can search the list, add entries (press Enter, or paste several separated by commas), remove them one by one, or reset to the defaults. Press **Apply**, then **Save Changes** in the dashboard.
  - Lists are always sorted alphabetically, and duplicates or empty entries are removed. This also applies to imported settings backups.

## [14.49.0] - 2026-10-23
### Changed
- **Performance Improvements**:
  - The module now remembers its settings instead of looking them up again every time. This noticeably reduces the module's overhead when the world loads and whenever actors or their effects update, especially in worlds with many modules or effects.
  - Bloodied suppression, Disable Active Effect Expiry and Fix Pact Magic Formula Scaling do much less work on effects and spells they don't affect.
  - **Roll Breakdown Details**: Scrolling back through old chat messages no longer builds every breakdown up front. Older breakdowns are built when you hover or open them.
  - **Retroactive Advantage**: Buttons only update when the chat theme actually changes, not on every chat card change.
  - **Chat Card Styling**: Resizing the sidebar re-positions advantage/disadvantage roll results more efficiently.
- **Code Cleanup**:
  - Removed unused code, styles and translation strings left over from earlier versions. Nothing changes in how the module looks or behaves.

### Fixed
- **Toolbar Limitation**: Fixed a hidden or re-rendered scene controls toolbar continuously re-checking its layout in the background. Resizing the window also no longer recalculates toolbars on every frame.

## [14.48.4] - 2026-10-23
### Changed
- **Auto-Target Tokens in Spell Templates: Healing Targets Allies Only**:
  - Templates placed for healing now only target the caster's allies. Player characters target other PCs and friendly tokens, and hostile NPCs only target other hostile tokens.
- **Auto-Target Tokens in Spell Templates: Choose Targets Hits Opponents Only**:
  - Damaging spells and features with **Choose Targets** enabled now only target the caster's opponents. Player characters and friendly NPCs target hostile tokens, and hostile NPCs target PCs and friendly tokens.
- **Snap Templates to Grid Intersections: Rings & Hex Grids**:
  - Ring templates now snap to grid intersections just like circles.
  - On hex grids, circle and ring templates now snap to the center of a hex instead of a hex corner, and square templates are no longer forced onto hex corners.

### Fixed
- **Roll Breakdown Details: Wrong Feature Labels on Healing**:
  - Fixed healing spell modifiers (e.g. your Wisdom modifier on *Cure Wounds*) being labeled with an unrelated damage feature such as *Potent Spellcasting*. Bonus rules are now only credited on rolls they actually apply to.

## [14.48.3] - 2026-10-23
### Changed
- **Weapon Mastery Automation: Sap & Slow Applied on Damage Roll**:
  - Sap and Slow are now applied to your targets when you roll weapon damage, instead of when the attack roll hits.

## [14.48.2] - 2026-10-22
### Changed
- **Auto-End Class Features: Effects Disabled Instead of Deleted**:
  - When Rage, Wrath of the Sea, or Starry Form ends due to an incapacitating condition, its active effect is now disabled rather than deleted, so it stays on the actor and can be re-enabled.

## [14.48.1] - 2026-10-22
### Fixed
- **Token Resource Bars: First HP Change Not Shown**:
  - Fixed token HP bars not updating visually after the first HP change of an unlinked token in a session (e.g. when editing HP through the Token HUD), an upstream Foundry VTT V14 core issue.
- **Roll Breakdown Details: Scale Values as Dice Count**:
  - Fixed rolls erroring when a hyphenated scale value was used as a dice count (e.g. `(@scale.barbarian.rage-damage)d6`), caused by the flavor tag being inserted mid-key.

## [14.48.0] - 2026-10-20
### Added
- **Legendary Action Placeholders: Turn Marker Highlight**:
  - Native combat turn markers now highlight creatures with remaining legendary actions during placeholder turns, updating dynamically as actions are spent or conditions change.

### Fixed
- **Damage Application Trays: Grouping & Render Stability**:
  - Resolved an upstream D&D 5e error when grouping targets in damage trays and ensured unlinked placeable tokens group correctly.
- **Player Damage Prompts: Delivery & Reliability**:
  - Fixed prompts not whispering to players who own unlinked tokens or assigned characters without explicit actor sheet ownership.
  - Hardened chat message rendering and tray collapse to ensure prompt cards always display reliably.
- **Legendary Action Placeholders: Hidden & Multi-Scene Encounters**:
  - Hidden creatures no longer reveal turn markers to players, and markers immediately update when defeating or reviving creatures across scenes.

## [14.47.0] - 2026-10-20
### Fixed
- **Detailed Roll Breakdown: Typed Bonus Damage**:
  - Typed damage bonuses from active effects (e.g. Paladin *Radiant Strikes*, *Divine Favor*) are now recognized and displayed with their own damage type and icon instead of being grouped under the weapon's base damage type.
  - Chat card breakdown overlays and configuration dialogs accurately display separate subtotals, icons, and effect labels for each damage type, including multi-tag formulas (e.g. `1d8[mgc][radiant]`).
- **Compatibility: Universal libWrapper Integration**:
  - Resolved conflict warnings and notifications when used alongside other modules that wrap Foundry VTT or D&D 5e methods (such as Monk's Combat Details).
  - Upgraded internal method patching to cooperatively integrate with `libWrapper` across combat automation, rolls, template placement, and UI enhancements.

### Changed
- **Manifest Compatibility**:
  - Added maximum compatibility version limit (`14`) for Foundry VTT.

## [14.46.7] - 2026-10-19
### Fixed
- **Detailed Roll Breakdown: AC5e Bonus Damage & Cross-Roll Attribution**:
  - Fixed an issue where bonus damage rolls added by Automated Conditions 5e (AC5e) or active effects (e.g. *Divine Favor*, radiant riders) could be mislabeled with existing weapon bonuses (such as *Dueling*) instead of their actual effect name.
  - Accurately respects AC5e opt-in selections so unchecked bonuses are not attributed to other modifiers.
  - Prevents weapon attack damage bonuses from duplicating across secondary rolls in both the roll configuration dialog and chat breakdown popovers.
  - Resolved a breakdown rendering issue when evaluating modifier chunks.

## [14.46.6] - 2026-10-18
### Added
- **Legendary Action Placeholders: Auto-Skip When No Uses Left**:
  - Automatically skips legendary action placeholder turns in the combat tracker when all legendary creatures in the encounter have spent their legendary actions or have no uses remaining (including defeated or dead creatures).
  - Added a new sub-setting ("↳ Auto-Skip When No Uses Left", enabled by default) allowing GMs to toggle this automatic skipping behavior.
  - Highly performance-optimized with cached legendary creature detection, short-circuit lookups, and zero overhead on regular turn transitions.

### Changed
- **Template Auto-Targeting: Source Token Exclusion for Emanations**:
  - In accordance with D&D 5e / 2024 rules (where an emanation's origin is not included in its area of effect unless its creator decides otherwise), auto-targeting excludes a token for an emanation template if and only if that token is both the source (caster/creator) and the attached token for the region. Emanations attached to other creatures or unattached ground areas do not exclude the attached target or the caster.
- **Conditional Damage: Untyped Base Weapon Handling**:
  - Generic conditional damage bonuses (Sneak Attack, Great Weapon Master, Brutal Strike, Charger, and Boon of Irresistible Offense) now remain untyped when rolled with an attack or weapon whose base damage does not specify a damage type, rather than falling back to piercing damage.
- **Damage Roll Dialog & Breakdown: "Pure" Label & Icon for Untyped Damage**:
  - Untyped damage roll parts in the damage roll configuration dialog are now cleanly labeled as **Pure** alongside the damage icon instead of the generic system label "Formula".
  - Detailed Roll Breakdown popovers and chat card breakdown headers display **Pure** with its corresponding damage icon for untyped damage rolls.
- **Manifest Compatibility**:
  - Added a maximum compatibility version limit (`6.0.99`) for the DnD5e system.

### Fixed
- **Detailed Roll Breakdown: Non-Damage Roll Tooltips**:
  - Fixed an issue where d20 attack rolls, skill checks, saving throws, and initiative rolls erroneously displayed a "Pure" damage header in their breakdown tooltips.

## [14.46.5] - 2026-10-17
### Fixed
- **Roll Breakdown Formula Parsing for Exploding & Irregular Dice Modifiers**:
  - Fixed a syntax error (`SyntaxError: Expected [*/], [+-], or end of input but "=" found`) that occurred when opening the damage roll dialog for spells or attacks using dice formulas with internal modifiers or attributes, such as *Sorcerous Burst* (`1d8x@mod=8`).
  - Proactive formula tagging now strictly checks that attribute references (`@mod`, `@prof`, `@abilities.<abl>.mod`, `@scale.<key>`) are standalone terms or arithmetic operands before applying flavor labels, ensuring attributes that define dice mechanics (such as explosion limits, keep/drop amounts, or reroll thresholds) remain intact without syntax corruption.

## [14.46.4] - 2026-10-17
### Added
- **Auto-Collapse Healing & Temporary HP Trays**:
  - Auto-collapse now fully recognizes and supports healing and temporary HP application trays alongside standard damage rolls.
  - **Smart Mistarget Recovery for Players**: When a player rolls healing or temporary HP while still targeting an enemy NPC (an assumed mistarget from earlier combat actions), the application tray stays open instead of auto-collapsing and automatically switches targeting mode to **Selected** tokens. Players can immediately select themselves or an ally on the canvas to apply healing without needing to reopen or reconfigure the tray.
  - GMs continue to have hostile damage and healing abilities targeting player characters collapsed automatically, delegating resolution to players.
  - Hardened tray synchronization and performance across popout chat windows and notification cards.

## [14.46.3] - 2026-10-17
### Added
- **Chat Card Styling: Enlarged Targeted / Selected Button & Stacked Targets**:
  - Replaced the tiny 24px icon button in activity/usage cards and damage/effects application trays with an enlarged, full-height button displaying both the mode icon and a clear, dynamic text label (**Targeted** or **Selected**).
  - The toggle button automatically stretches vertically to match the height of the targets list beside it.
  - Reorganized target pills into clean, vertically stacked full-width rows with token names on the left and status pips or damage/healing calculations neatly right-aligned.
  - Fully compatible with all Foundry V14 and DnD5e theme combinations (light parchment, dark mode, Core Interface, and Core Apps).

## [14.46.2] - 2026-10-16
### Fixed
- **Detailed Roll Breakdown Sidebar Alignment & Viewport Cutoff**:
  - Fixed an issue where the detailed roll breakdown popover did not adapt cleanly to the sidebar width, cutting off dice formulas, modifier badges, and totals at the right screen edge on high-resolution displays (such as 1440p) or when classic scrollbars reduced the available chat log width.
  - Aligned popover anchoring to the trigger button's end edge with inward expansion and automatic inline/block flip fallbacks (`flip-inline`, `flip-block`), guaranteeing the breakdown and its parchment/dark background box always remain 100% visible on screen without spilling over sidebar borders.
  - Fixed a race condition where opening an un-cached historical roll popover replaced its inner DOM mid-open before anchor layout finished.
  - Automatically pre-caches recent historical roll cards on world ready and chat log renders, ensuring instantaneous, flicker-free, and correctly sized popovers on first click.
- **Template Auto-Targeting & Canvas Teardown**:
  - Fixed a `ReferenceError: lastChatActionMessageId is not defined` occurring during `canvasTearDown` when switching or viewing scenes.

## [14.46.1] - 2026-10-16
### Fixed
- **Self Effect Application & Concentration**:
  - Fixed an issue where applying self-effects from concentration spells via the whispered "Apply Effect" prompt card merged with and overwrote the caster's existing "Concentrating: [Spell]" effect.
  - The concentration effect and buff effects are now kept strictly separate, ensuring both are active concurrently as intended.
  - Applied effects now correctly link to concentration (`flags.dnd5e.dependentOn`), properly terminating when concentration is broken or ended.
  - Non-concentration spells and features are guarded against accidental concentration linking.
  - Fixed an edge case on "Undo" where undoing an already-deleted or expired temporary effect could fall back to and disable the source effect template inside the Item document.
- **Automated Conditions 5e (AC5e) Integration**:
  - Fixed an issue where effect changes configured in `system.changes` (including AC5e flags like advantage/disadvantage) were omitted when applying or re-enabling self-effects.
  - Ensured `system.changes` evaluations via `ActiveEffect.implementation.forApplication` are preserved across both fresh creations and re-enabling existing effects without dot-key collision in Foundry V14 data models.

## [14.46.0] - 2026-10-16
### Fixed
- **Pact Magic Formula Scaling**:
  - Fixed an issue where the character sheet Formula column and activity rows displayed unscaled base damage/healing formulas (e.g. 2d10 instead of 4d10) for leveled Pact Magic spells.
  - Formulas now accurately scale to the caster's pact slot level in both the main spell row and expanded activity details, automatically adapting when leveling up or when pact slots are overridden.
  - Added configurable world and personal preference settings in the Settings Dashboard under Sheets & Toolbars.
- **DnD5e 6.0.6 Shims Compatibility**:
  - Guarded against an upstream DnD5e 6.0.6 `TypeError: Cannot redefine property: walk` in `MovementField._shim` and `SensesField._shim` when actor data preparation runs multiple times.

## [14.45.8] - 2026-10-15
### Fixed
- **Detailed Roll Breakdown**:
  - Rolls with multiplication or division (e.g. Expertise `@prof * 2`, half proficiency, multiplied damage dice `1d8 * 2`, or manual arithmetic) now correctly evaluate their totals, display formula badges, and preserve multi-die expressions without breaking into separate additive terms.
  - Active effect bonuses and penalties (such as *Bless*, *Guidance*, and *Bane*) are now accurately matched by polarity and source, preventing duplicate or misattributed tags.
  - Fixed active effect damage bonuses (such as *Hex*) erroneously appearing in the Roll Initiative dialog and formula breakdown.
  - Fixed saving throw bonuses (such as Paladin *Aura of Protection*) being misclassified during initiative checks and omitted from breakdowns.
- **Situational & Extra Bonuses**:
  - Fixed a syntax error when manually entering a situational or extra bonus containing flavor tags (such as `1d6[necrotic]`) on damage rolls, ability checks, or rolls with active conditional damage.
### Improved
- **Compatibility**: Verified compatibility with DnD5e 6.0.6.

## [14.45.7] - 2026-10-15
### Fixed
- **Detailed Roll Breakdown**:
  - Fixed an issue where regular dice rolls (rolls made without an attack, check, or save) had their breakdown displayed immediately inside the chat card instead of remaining collapsed until clicking the roll total.
  - Added proper accordion collapse structure (`.dice-tooltip-collapser` and `.dice-tooltip`) to roll breakdown templates, restoring smooth click-to-expand behavior in standard chat cards while preserving popover overlays on activity cards.
  - Suppressed redundant total row in standard chat card roll breakdowns where the roll total button is already displayed immediately below the breakdown.

## [14.45.6] - 2026-10-15
### Fixed
- **Conditional Damage (Boon of Irresistible Offense)**:
  - Fixed an issue where natural 20 attack checks could fail to inspect the originating attack card when rolled from chat, preventing false positives from prior cached rolls.
  - Fixed an issue where multiple attacks from the same item card (e.g. Extra Attack) could allow a prior natural 20 to leak onto a subsequent non-critical attack roll's damage.
  - Fixed an issue where standalone root attack messages could be skipped during origin inspection due to identical message references.
  - Prevented damage messages with d20 dice from being falsely inspected as attack rolls.
  - Prevented out-of-combat attack rolls from leaking across the encounter boundary into started combat encounters.
  - Made direct attack rolls authoritative so non-critical attacks do not fall through to cached critical hit states.
- **Detailed Roll Breakdown**:
  - Fixed candidate dice rolling maximum or minimum values under Savage Attacker being falsely flagged as critical hits or fumbles, while ensuring duplicated critical hit pool dice receive proper critical hit styling without erroneously forcing max-roll styling on low critical dice.
  - Fixed discarded candidate dice in Savage Attacker pools missing the `.discarded` class in their roll data model.
  - Fixed base weapon damage dice displaying `(Crit)` alongside duplicated critical hit dice under Savage Attacker, ensuring only the critical bonus dice carry the critical hit label.
  - Fixed secondary damage popovers on multi-damage messages failing to populate when opened or hovered.
  - Fixed hover pre-caching to reliably trigger when moving the cursor across chat cards and rows via bubbling pointer events.
### Improved
- **Conditional Damage (Charger & Brutal Strike)**:
  - Both Charger and Brutal Strike now strictly enforce their once-per-turn rules during combat, preventing multiple uses on the same turn when attacking multiple times with Extra Attack.
  - Brutal Strike is now offered exclusively on the Barbarian's own turn in combat, matching 2024 RAW.
- **Conditional Damage (Boon of Irresistible Offense & Memory)**:
  - Natural 20 attack roll detection now links to combat turns and features an extended 3-minute grace period outside combat, ensuring slow-paced scenes or reaction adjudications do not cause missed bonuses.
  - Replaced full Roll instance caching with lightweight primitive flags and added automatic cleanup on attack rolls, turn changes, and combat deletion.
- **Conditional Damage (Reliability & Timing)**:
  - Fixed an issue where toggling Savage Attacker and Cleave together could produce inconsistent formulas depending on toggle order.
  - Fast-forward rolls (holding Shift or configuring rolls to skip prompts) now reliably track once-per-turn bonus usage and attack Nat 20 states.
  - Flat conditional damage bonuses (Great Weapon Master and Boon of Irresistible Offense) now explicitly prevent numeric multiplication when critical hit numeric modifiers are configured.
- **Detailed Roll Breakdown**:
  - Fixed an issue where unflavored base weapon dice could erroneously inherit flavor labels from subsequent modifier terms (e.g. displaying STR next to a base damage die).
  - Unlabeled base weapon dice now clearly display the weapon's name (e.g. Longsword, Dagger, or Unarmed Strike) by correctly querying associated items on chat messages.
  - Single-die pool rolls like Savage Attacker now cleanly display both rolled dice with the discarded die struck through (e.g. `[7] [~~3~~]`), matching standard advantage display.
  - Hovering over roll cards and rendering new chat messages during gameplay now pre-caches breakdown popovers for instantaneous, zero-delay rendering with no popover layout jumps, while deferring historical messages on startup to keep world loading fast.

## [14.45.5] - 2026-10-15
### Fixed
- **Detailed Roll Breakdown**: Fixed the breakdown popover being hard to read in dark mode. Text, borders and dice chips now match the popover background for every combination of Interface, App and Chat light/dark settings.

## [14.45.4] - 2026-10-14
### Added
- **Conditional Damage: Savage Attacker (2024 Rules)**:
  - Characters with the Savage Attacker feat now get an optional toggle on weapon attacks to roll the weapon's damage dice twice and use the higher result.
  - Enabled by default on your first eligible weapon attack each turn, and automatically turns off for subsequent attacks that turn once used.
- **Conditional Damage: Charger (2024 Rules)**:
  - Characters with the Charger feat gain an opt-in toggle for +1d8 bonus damage on melee attacks (weapons and unarmed strikes), matching the attack's damage type.
  - In combat, automatically verifies that you have moved at least 10 feet on your turn before offering the bonus. Always available outside combat.
  - Defaults to off on each roll so you can choose when to apply your once-per-turn charge.
- **Conditional Damage: Boon of Irresistible Offense (2024 Rules)**:
  - Characters with this Epic Boon automatically receive extra damage equal to their boosted ability score whenever rolling a natural 20 on an attack roll.
  - Always enabled by default whenever offered on a natural 20, matching the attack's damage type.
- **Detailed Roll Breakdown: Dice Pool Support**:
  - The detailed roll breakdown popover now cleanly displays dice rolled with Savage Attacker and other dice pools, showing the kept dice and proper labels.
### Improved
- **Conditional Damage**:
  - Sneak Attack is now once per turn in combat: it defaults to on until used, then defaults to off for the rest of that turn.
  - Brutal Strike is no longer offered on finesse weapons when your Dexterity modifier is higher than Strength.
  - Cleave is only offered to player characters for weapons whose Cleave mastery they have actually unlocked (never for NPCs).
  - Hex and Hunter's Mark no longer trigger from similarly named effects (e.g. Hexblade's Curse); Boon of Irresistible Offense only applies to attack rolls.
  - Savage Attacker keeps weapon die modifiers and is hidden for flat-damage weapons.

## [14.45.3] - 2026-10-14
### Improved
- **Conditional Damage: Great Weapon Master (Turn-Based Combat Validation)**:
  - Great Weapon Master now checks whether it is the attacker's turn whenever an active combat encounter is underway.
  - If it is not the attacker's turn in an active combat (such as during an opportunity attack, reaction strike, or Commander's Strike on an ally's turn), the Great Weapon Master damage bonus is not offered. This directly reflects the 2024 rules where Heavy Weapon Mastery only applies to attacks made as part of the Attack action on your turn.
  - Outside of active combat (e.g. exploration mode or before combat starts), the bonus remains available as normal.

## [14.45.2] - 2026-10-14
### Added
- **Conditional Damage: Brutal Strike**:
  - Automatically available for characters possessing the Brutal Strike feature (`brutal-strike`) when attacking with a melee weapon, thrown weapon, or unarmed strike using Strength.
  - Adds an opt-in toggle in the damage configuration dialog to deal extra damage (`1d10`, increasing to `2d10` at 17th level).
  - Matches the damage type and properties (magical, silvered, etc.) of the weapon or unarmed strike.
  - Defaults to disabled on every roll and does not save state across attacks, automatically resetting to disabled for subsequent rolls.

## [14.45.1] - 2026-10-14
### Added
- **Conditional Damage: Great Weapon Master (2024 Rules)**:
  - Automatically available under 2024 (modern) rules for characters possessing the Great Weapon Master feat (`great-weapon-master`) when attacking with a Heavy weapon.
  - Adds a toggle in the damage configuration dialog to add bonus damage equal to your Proficiency Bonus (+PB), flavored as `GWM` and matching the weapon's damage type.
  - Automatically resets back to enabled after being toggled off for a single roll (such as a bonus action, reaction, or Cleave secondary attack), saving players the effort of manually re-enabling it on subsequent turns.
- **Conditional Damage: Cleave Weapon Mastery (Damage Malus)**:
  - Automatically available under 2024 (modern) rules when attacking with a weapon featuring the Cleave mastery (e.g. Greataxe, Halberd).
  - Provides a toggle for the secondary attack that removes your ability score modifier from the damage formula (unless negative).
  - Disabled by default and strictly one-off (never remembered for subsequent rolls), ensuring normal attacks always include your full ability score modifier without accidental carry-over.

### Improved
- **Conditional Damage Dialog: Zero-Layout-Shift Formula Display**:
  - Eliminated dialog height jumping and layout shifts when toggling conditional damage bonuses (Sneak Attack, Great Weapon Master, Cleave, Hex, Hunter's Mark).
  - All eligible conditional bonus formula rows remain stably rendered in the dialog from the start; when a bonus is toggled off, its formula row is cleanly greyed out with a strike-through and disabled inputs rather than being abruptly removed from the DOM.
  - The dice preview at the top dynamically reflects only active rolls, providing an instant, rock-solid, and responsive rolling experience.
- **Conditional Damage Dialog: Smart Label Formatting & Full-Width Wrapping**:
  - Removed unnecessary hardcoded line breaks between bonus names and bonus numbers (e.g. `Hex (+1d6 Necrotic)`, `Cleave (-6)`).
  - Fixed an issue where DnD5e's default standard-form flex ratio (40% label / 60% form-fields) artificially restricted the label width, causing longer names like `Great Weapon Master (+6)` to wrap despite ample available space. Checkbox labels now occupy the full available width of the row.
  - When width is genuinely constrained, labels wrap cleanly between the bonus name and the bonus number rather than breaking mid-phrase or mid-bonus.
- **Roll Breakdown Overlay: Active Effect Damage Bonus Detection (e.g. Rage)**:
  - Fixed an issue where the Barbarian Rage damage bonus (and other damage bonuses originating from active effects) displayed as generic "Modifier" in the Detailed Roll Breakdown Overlay.
  - Active effect damage bonuses now resolve and display the exact name of their originating active effect (e.g. `Rage` or localized equivalent `Kampfrausch`) alongside the bonus value.

## [14.45.0] - 2026-10-13
### Added
- **Conditional Damage Bonuses (Sneak Attack, Hex & Hunter's Mark)**:
  - **Sneak Attack**: Automatically available for characters with Rogue class levels as well as NPCs/monsters with Sneak Attack features (e.g. Assassin, Spy) when attacking with a finesse or ranged weapon. Resolves the Rogue's native scale value formula (e.g. `1d6`, `2d6`, etc.) and seamlessly inherits the weapon's damage type and magical properties.
  - Automatically detects active concentration effects for **Hex** and **Hunter's Mark** on the rolling actor across all system languages.
  - Adds intuitive toggle checkboxes in the damage roll configuration dialog to add **+1d6 Necrotic** (Hex), **+1d6 Force** (Hunter's Mark), or **Sneak Attack** damage.
  - **Remembers Last Choice**: Remembers whether each bonus was enabled or disabled per actor, keeping it on while attacking your designated quarry and easily toggled off when targeting someone else or after expending Sneak Attack.
  - **Live Reactive Preview & Dynamic Sync**: Toggling bonuses or changing weapon damage types in the dialog updates the formula, dice breakdown, and Sneak Attack damage type in real time.
  - **Full Critical Hit Support**: Automatically doubles bonus dice on critical hits according to 5e rules while properly safeguarding weapon-specific bonus dice (like Savage Attacks or Brutal Critical) from leaking into conditional damage.
  - **Roll Breakdown Overlay Labels**: Passes distinct `Sneak Attack`, `Hex`, and `Hunter's Mark` labels and damage type icons directly to the Detailed Roll Breakdown Overlay.
  - Configurable under **Combat Automation** and in **Personal Preferences**.

## [14.44.0] - 2026-10-13
### Changed
- **Performance & Responsiveness Optimizations**:
  - **Template Placement & Auto-Targeting**: Added frame-synced coalescing (`requestAnimationFrame`), origin combatant caching, and spatial bounding-box pre-filtering, drastically reducing CPU usage and eliminating cursor lag when aiming area-of-effect spells on scenes with many tokens.
  - **Roll Breakdown Details**: Chat card breakdowns now render lazily on-demand when opening popovers and parse structured term flavors directly without expensive retroactive chat scans or live actor effect introspection, drastically speeding up popover opening and chat rendering.
  - **Summon Placement HUD**: Coalesced preview updates and cached grid coordinates during summon positioning to eliminate redundant distance path measurements when hovering within the same grid square.
  - **Batch Prone & Dead Token Rotation**: Batch-synchronized token rotation updates during scene load into a single database transaction rather than issuing sequential updates per token.
  - **Auto-Collapse Damage Trays**: Added memoized tray collapse evaluations to prevent redundant actor/token lookups across card rendering hooks.
  - **Rich Item Tooltips & Attunement Tags**: Optimized tooltip enhancement by switching from full document parsing to lightweight HTML templates, caching localized term lookups, and streamlining tooltip observers for silky-smooth inventory hovering.
  - **Context Menu Styling**: Cached CSS color variables and deduplicated luminance calculations down to a single check per right-click, eliminating forced layout reflows.
  - **Chat Card Sizing**: Restricted dice button resize observers strictly to multi-d20 rolls, freeing system resources across large chat logs.

## [14.43.0] - 2026-10-13
### Added
- **Detailed Roll Breakdown Overlay**:
  - Replaces the unlabeled numbers in the roll total popover on chat cards with a comprehensive breakdown showing dice rolls and where every bonus or penalty comes from (e.g. `+3 STR`, `+2 PB`, `+1 MGC`, `+1d4 Bless`, `-2 Exhaustion 1`).
  - **Full d20 & Damage Card Support**: Works across all attack rolls, ability checks, saving throws, and damage cards.
  - **Clean Sorting Order**: All die rolls appear at the top (starting with base weapon damage or d20), followed by ability modifiers (`STR`–`CHA`), and other modifiers sorted alphabetically.
  - **Consolidated Damage Sections**: Combines multiple damage rolls of the same type into a single section with vibrant, colored damage type icons matching Nik's Action HUD.
  - **Right-Oriented Dice Formulas**: Displays dice results to the right with formulas for multi-dice pools (e.g. `2D6` → `1 + 1 = 2`) and preserves custom die flavors (like `2D6 Vicious`).
  - **Configurable**: Toggleable under **UI & Visuals > Chat Log** or per-player in **Personal Preferences**.

## [14.42.0] - 2026-10-11
### Added
- **Weapon Mastery Automation (Slow & Sap)**:
  - Automates Slow and Sap masteries upon successful attack hits by player characters possessing the required mastery trait.
  - **Sapped**: Imposes Disadvantage on the target's next attack roll before the start of the attacker's next turn (expires upon making an attack or at the start of the attacker's next turn).
  - **Slowed**: Reduces the target's movement speed across all modes by 10 ft until the start of the attacker's next turn. Multiple hits maintain the 10 ft reduction without stacking.
  - **Customizable Icons**: Fully configurable active effect icons for Sap and Slow in the Settings Dashboard.
  - Restricted strictly to player character attacks to avoid unwanted automation on monsters.

### Fixed
- **Settings Dashboard Permissions**: Users with core "Modify Configuration Settings" permissions now see the full GM tab layout and configuration controls.
- **Settings JSON Import**: Prompts for a world reload when importing settings that require one.
- **Combat Recovery**: Fixed an upstream DnD5e error when the combat tracker contains placeholder combatants without an actor.

## [14.41.1] - 2026-10-11
### Changed
- **Clear Targets Button Order**: Reordered the **Clear Targets** token control button directly next to core **Select Targets** in the toolbar for faster and more intuitive access during play.

## [14.41.0] - 2026-10-10
### Added
- **Aggregate Short Rest Hit Dice Rolls**:
  - Automatically consolidates multiple hit dice rolls made during a short rest into a single, clean chat card showing total healing and dice spent, eliminating chat log clutter while preserving detailed breakdowns in the dice tooltip.
  - **Local 3D Dice**: 3D dice animate locally per click strictly for the rolling player, keeping tactile feedback without cluttering others' screens.
  - **Changelog Integration**: Posts consolidated HP recovery and hit dice spent messages when used alongside *Nik's Tiny Changelogs*.
  - **Anti-Cheat Protection**: Committed hit dice and HP gains are posted even if the rest dialog is closed without resting, preventing re-roll abuse.
  - Configurable under **UI & Visuals > Chat Log** and in **Personal Preferences**.

## [14.40.2] - 2026-10-09
### Changed
- **Settings Dashboard Navigation Order**: Moved the **Personal Preferences** tab to the bottom of the dashboard sidebar for GMs, keeping world configuration front-and-center while retaining Personal Preferences at the top for players.

## [14.40.1] - 2026-10-08
### Fixed
- **Saving Throw Ability Shorthands**: Fixed saving throw action button labels (e.g. `CON Save`, `DEX Save`) overriding to generic "Save" when using Carolingian UI.

### Changed
- **Streamlined Settings**: Saving throw ability shorthands are now permanently enabled as part of Chat Card Styling Improvements, removing redundant sub-settings.

## [14.40.0] - 2026-10-05
### Added
- **Prevent Rolling as Group Actors**:
  - Prevents non-GM players from making rolls from party exploration tokens or group inventory sheets.
  - Automatically redirects roll speaker and character attributes (`@mod`, `@prof`) to the player's assigned character, fixing formulas evaluating to 0. GMs remain exempt.
  - Configurable under **Combat & Automation > Phase 2: Actions, Rolls & Damage Prompts**.

### Improved
- **Mage Slayer Concentration Automation**:
  - Improved reliability for unlinked tokens on the canvas and extended pending disadvantage duration to 5 minutes so tactical discussions do not expire the penalty.
  - Canceling or closing a roll dialog no longer clears pending disadvantage prematurely.
  - Added support for German localization (`"Magietöter"`).

## [14.39.0] - 2026-10-04
### Added
- **Clear Targets Token Control Button**:
  - Adds a dedicated **Clear Targets** button to the Token Controls toolbar.
  - Players clear their own targets; GMs clear targets across the entire table for all connected players.
  - Configurable under **Canvas & Tokens > Token & Template Behaviors** and in **Personal Preferences**.

### Fixed
- **Touchpad Template Placement Rotation**: Dampened trackpad scroll sensitivity during template placement to prevent wild spinning.
- **Template Auto-Targeting & Chat Sync**:
  - Originating caster token is automatically excluded from cone and line template target selection.
  - Target selections now synchronize with spell and damage chat cards in real time upon template confirmation.

## [14.38.1] - 2026-10-04
### Improved
- **Important NPCs Roll Death Saves at 0 HP**:
  - NPCs marked as "Important" or possessing class levels no longer die automatically at 0 HP; they are marked Unconscious and roll death saving throws until accumulating 3 failures.
  - Important NPCs are protected from automatic removal or defeat markings in the combat tracker when dropping to 0 HP.

## [14.38.0] - 2026-10-03
### Added
- **Auto-Collapse Unowned Damage Trays for Players**: Automatically collapses damage application trays on chat cards for players when they don't own any of the targeted tokens, reducing chat clutter. Trays targeting the player's character remain expanded.

### Fixed
- **Template Placement Controls & Zoom**:
  - Non-directional templates (circles, spheres, cubes) now use standard scrolling and Shift+scrolling for canvas zoom, keeping rotation controls strictly for directional cones and lines.
  - Fixed canvas zoom compatibility when using mouse wheel zoom modules like *Nik's Zoom / Pan Options*.
- **Auto-Rotate Prone Tokens**:
  - Dead tokens now tilt left (270°) while Prone and Unconscious tokens tilt right (90°).
  - Tokens correctly return to upright (0°) upon standing up or reviving.
  - Improved condition handling on unlinked tokens and newly created tokens.

## [14.37.0] - 2026-10-02
### Added
- **Carolingian UI Theme Harmony**:
  - Full aesthetic compatibility and color palette harmonization with Carolingian UI (`crlngn-ui`).
  - Automatically offsets floating canvas HUD banners below Carolingian UI's top scene navigation bar.
  - Preserves Nik's color-coded action buttons and ability shorthands while adopting Carolingian UI styling and typography.
  - Renders legendary action placeholders in Carolingian's horizontal Combat Carousel with custom dashed borders and theme-reactive emblems.
- **Emanation Token Guidance & Auto-Attach**:
  - Adds live token attachment guidance to the Template Placement HUD for emanation spells (*Spirit Guardians*, *Aura of Protection*), displaying target feedback when hovering over a creature.
  - **Auto-Attach Self Emanations**: Automatically binds self-targeted emanations directly to the caster's token without requiring manual canvas placement. Configurable under **Canvas & Templates** and **Personal Preferences**.

## [14.36.0] - 2026-10-02
### Added
- **Summoning Placement HUD & Range Preview**:
  - Floating HUD banner during creature summoning (*Summon Beast*, *Find Familiar*, *Conjure Animals*).
  - Use Shift + Scroll to adjust the summoned token's facing direction before placing.
  - Live distance readout and canvas range boundary circle showing allowed spell reach.
  - Multi-creature progress indicator (e.g. *Summon 1 of 4*).
  - Evaluates wildcard token patterns so preview tokens display authentic creature artwork instead of default mystery man placeholders.
  - Configurable under **Canvas & Tokens** and **Personal Preferences**.

## [14.35.0] - 2026-10-02
### Added
- **Template Placement Controls HUD**:
  - Floating HUD banner for spell and item templates with single-handed scroll wheel rotation in 5° steps and Shift + Scroll canvas zoom.
  - Real-time rotation angle readout and on-screen shortcuts for free snapping and cancellation.
  - Live preview target highlighting for DnD5e 6.x region-based templates.
  - Added global target clearing socket support for GMs.

### Changed
- **Chat Card Action Button Alignment**: Aligned system play icon to the first row of action buttons in compact chat cards.

## [14.34.1] - 2026-10-02
### Fixed
- **Concentration Prompt Pill Display**: Concentration prompt and request cards now display the "Concentrating on: [Item Name]" pill above the DC roll button.
- **Chat Card Cleanliness**: Removed duplicate native "Break" buttons in favor of the full-width "End Concentration" button.

## [14.34.0] - 2026-10-01
### Added
- **Context Menu Styling**: Color-codes right-click options across actor sheets, sidebars, folders, and chat cards (red Delete, green Duplicate, purple Visibility) with dynamic luminance detection for high contrast in hybrid themes.
- **Concentration Item Badge**: Displays an interactive "Concentrating on: [Item Name]" pill on concentration saving throw cards with a click shortcut to open the item's sheet.
- **Saving Throw Ability Shorthands**: Displays specific ability shorthands (e.g. `DEX SAVE`, `CON SAVE`) on action buttons and roll cards.

### Fixed
- **Action Buttons Multi-Line Wrapping**: Allowed compact chat card action buttons to wrap cleanly across multiple lines, preventing clipping on narrow sidebars.

### Removed
- **Token Resizer Tool**: Removed legacy Token Resizer tool.

## [14.33.3] - 2026-09-29
### Changed
- **Feature Code Organization**: Structured all feature modules into category folders matching Settings Dashboard tabs (`ui-visuals/`, `canvas-tokens/`, `combat-automation/`, `utilities/`, `patches/`).

## [14.33.2] - 2026-09-29
### Changed
- **Chat Card Cleanliness**: Removed default system dice icons to the left of roll results in chat cards when Chat Card Styling is active.

## [14.33.1] - 2026-09-29
### Changed
- **Chat Card Cleanliness**: Removed default system horizontal line whiskers flanking roll results in chat cards.

## [14.33.0] - 2026-09-29
### Added
- **Item Sheet Attunement Badges**:
  - Adds clear "Attunement Required" / "No Attunement Required" tags on item sheets and rich item tooltips.
  - Interactive quick-attune toggle directly from item headers.
  - Automatically respects unidentified item concealment for players.
  - Configurable under **Sheets & Toolbars** and in **Personal Preferences**.

## [14.32.7] - 2026-09-29
### Fixed
- **Hybrid Theme Contrast**: Fixed dark theme styling incorrectly applying to light parchment chat cards when global interface is dark. Added live theme switching for retroactive advantage buttons without requiring a reload.

## [14.32.6] - 2026-09-28
### Fixed
- **Dark Mode Styling & Specificity**: Fixed dark theme contrast bugs on chat card buttons and retroactive advantage controls across all Foundry V14 dark mode configurations.

## [14.32.5] - 2026-09-28
### Added
- **Chat Card Action Buttons Styling**: Extended custom color themes and uppercase labels to Transform, Summon, Teleport, Use, Template, and Break Concentration action buttons in both light and dark themes.

## [14.32.4] - 2026-09-28
### Fixed
- **Attack Damage Prompt & Auto-Roll**: Fixed client setting scope evaluation so GM damage prompts for NPCs function properly regardless of player settings. Improved weapon damage and ammunition eligibility checks.

## [14.32.3] - 2026-09-27
### Added
- **Temporary HP Card Styling**: Added dedicated protective azure styling, `TEMP` micro-label, and "Temp HP Roll" subtitle for Temporary HP rolls in chat cards.
- **Auto-Roll Flat / Static Damage**: Automatically skips roll dialogs and rolls immediately for flat or deterministic damage/healing formulas without dice (e.g. Unarmed Strikes, flat bonuses).

## [14.32.2] - 2026-09-26
### Improved
- **D20 Multi-Die Collision Avoidance**: Dynamically adjusts roll result positioning to ensure Advantage, Disadvantage, and Elven Accuracy badges never overlap centered roll totals.

## [14.32.1] - 2026-09-25
### Fixed
- **Suppress Bloodied on Dead Tokens**: Fixed errors when tokens die without having been bloodied first, and resolved recursion issues during status evaluation.

## [14.32.0] - 2026-09-25
### Added
- **Enhanced Teleport Targeting UI (Autoanimations)**:
  - Floating HUD banner and ghost token preview with live distance readout, range indicators, and obstacle warnings for Automated Animations teleport spells (*Misty Step*, *Dimension Door*).
  - Dynamic Token Ring support renders authentic metallic frames and burst artwork during teleport previews.
  - Press Escape or click Cancel to cleanly abort teleportation.
  - Configurable under **Canvas & Tokens** and in **Personal Preferences**.

## [14.31.1] - 2026-09-25
### Fixed
- **Damage Prompt Whisper Visibility**: Fixed whispers strictly respecting "Player Only" visibility and unlinked token ownership permissions.

## [14.31.0] - 2026-09-25
### Added
- **Auto-Collapse Hostile Damage Trays for GM**: Automatically collapses damage application trays on hostile NPC rolls targeting players when players have damage application enabled, reducing GM chat clutter.
- **Suppress Bloodied on Dead Tokens**: Automatically suppresses and clears the bloodied condition when a token dies, and restores it if revived.
- **Multi-Die Roll Order**: Multi-die roll indicators on d20 buttons preserve natural chronological roll order while highlighting kept vs discarded dice.

## [14.30.0] - 2026-09-24
### Added
- **Hide Private GM Rolls from Players**: Completely hides whispered, private, and blind rolls authored by the GM from non-recipient players in the chat log, removing the empty `???` card placeholder.

## [14.29.3] - 2026-09-24
### Added
- **Unified Chat Badges & Styling**:
  - Extended whisper, blind roll, private roll, and emote badges and color borders to all chat messages and rolls.
  - **Private Rolls**: Non-blind rolls whispered to GMs or self display a **"🔒 PRIVATE"** badge with indigo accents.
  - **Whispers**: Text whispers and whispered cards display a **"🔒 WHISPER"** badge with indigo accents.
  - **Blind Rolls**: Blind rolls display an **"👁 BLIND"** badge with magenta accents.
  - **Emotes**: Emotes display a **"✦ EMOTE"** badge with amber accents.
- **Smite Exclusions for Self Effect Prompts**: Automatically excludes Smite spells and features (Divine Smite, Thunderous Smite, etc.) from triggering self-effect application prompt cards.

## [14.29.2] - 2026-09-23
### Fixed
- **Prone Token Rotation — Lock Rotation Edge Case & State Restoration**: Fixed an edge case where tokens with "Lock Rotation" enabled in their token configuration failed to visually rotate when knocked Prone if their document already had `rotation: 90` stored in the database. The rotation check now accounts for `lockRotation` state instead of early-exiting on stored rotation angles alone, ensuring locked tokens are unlocked and visibly tilt to 90° on canvas. Additionally, tokens that originally had "Lock Rotation" enabled now automatically have their rotation re-locked upon standing up from Prone, preserving top-down pog orientation.

## [14.29.1] - 2026-09-23
### Changed
- **Retroactive Advantage — Dice So Nice (DSN) New-Dice Only Trigger**: 3D dice animations now only trigger when newly evaluated dice are rolled (such as transitioning from Normal to Advantage/Disadvantage, or adding a third die for Elven Accuracy). When switching between modes using previously rolled and cached dice (e.g. toggling from Advantage to Disadvantage or returning to Normal), 3D dice animations are skipped entirely to avoid redundant or disruptive rolling animations.

## [14.29.0] - 2026-09-23
### Added
- **Retroactive Advantage / Disadvantage**: Added retroactive roll mode adjustments directly from chat cards with full native support for DnD5e v6 and Foundry V13 & V14.
  - **Segmented Roll Mode Buttons**: Injects `[ ADV ] [ NORMAL ] [ DISADV ]` segmented action buttons with full tooltips directly below the dice roll on d20 check, save, and attack roll chat cards, matching DnD5e's roll dialog button order (Advantage on the left, Normal in the middle, Disadvantage on the right), highlighting and disabling the currently active mode with authentic DnD5e ribbon gradients.
  - **Light & Dark Mode Theme Support**: Full native compatibility with Foundry V13+ and DnD5e v6 light and dark modes. Non-selected buttons feature crisp, high-contrast dark charcoal text and borders in Light Mode (`#191813` on parchment) and subtle silver text and borders in Dark Mode (`#f0f4f8` on denim), while preserving the highlighted crimson ribbon gradient for the active mode across all themes.
  - **Hover-Only Visibility**: The buttons remain completely collapsed and invisible to minimize chat clutter, smoothly expanding into view only when hovering over the chat card or when navigating via keyboard focus without causing layout shift for the roll above. A configurable setting (`Show Only on Hover`, enabled by default) allows users to keep buttons always visible if preferred.
  - **Anti-Exploit Die Value Preservation**: Original rolled die results are cached directly on the roll instance (`nd5tOriginalResults`) so toggling back and forth between Normal, Advantage, and Disadvantage never rolls new random dice for already-rolled slots, completely preventing re-roll abuse. Full support for Elven Accuracy (3 dice) and Halfling Lucky.
  - **Dynamic Attack Target Hit/Miss Recalculation**: Updating the roll dynamically refreshes attack target evaluation (`evaluatedTargets`), automatically recalculating target hit/miss pills, critical hits, and fumble highlights across all connected clients.
  - **Player Authorization & GM Socket Dispatch**: Players can modify their own rolls even if they lack database update permissions for `ChatMessage` documents in core Foundry. If `message.canUserModify` is false, the request is dispatched via socket to the active GM, who verifies author/actor ownership and applies the roll update securely. Unauthorized users cannot modify other players' rolls.
  - **Dice So Nice (DSN) Integration**: Automatically triggers 3D dice rolls via `game.dice3d` when new dice are evaluated.
  - **Personal Preferences Integration**: Added a personal client setting (`clientEnableRetroactiveAdvantage`) under Personal Preferences, allowing individual players to toggle the retroactive advantage buttons on or off for their own screen.

## [14.28.5] - 2026-09-22
### Added
- **Personal Preferences & Client-Side Feature Toggles**: Added a dedicated **Personal Preferences** section in the settings dashboard for players and GMs, allowing individual users to toggle features on or off for their own browser session (`scope: "client"`) without modifying world settings or affecting other players.
  - **Unrestricted Dashboard Access**: The settings dashboard (`NiksTweaksSettingsApp`) is now accessible to all players (`restricted: false`), automatically opening to the Personal Preferences tab when launched by non-GM players while keeping GM-only world settings disabled for security.
  - **Covered Features**:
    - *Workflow & Action Prompts*: Item/Spell Add Choice Dialog, Prompt for Attack Damage, Auto-Roll Attack Damage, Auto-Open Damage for Saves, Prompt for Initiative, Auto-Roll Initiative, Self Effect Application Prompt, Prompt for Death Saves, and Suppress Incoming Damage Prompts.
    - *Interface & Visual Enhancements*: Cursor Keyboard Hints, Roll Mode Highlight, Chat Card Styling Improvements, Sync Browser Tab Title, Sheet Pop-out Button, and Toolbar Limitation & Button Limit.
    - *Canvas & Templates*: Auto-Target Tokens in Spell Templates and Snap Templates to Grid Intersections.
  - **Client-Side Reset Defaults**: Non-GM players can now use the "Reset Defaults" action in the dashboard footer to safely restore their own personal client preferences to defaults without touching any world configuration.

### Changed
- **Sheet Plus Button — Subclass Spell List Filtering (Eldritch Knight, Arcane Trickster, Warrior of the Mystic Arts)**: When opening the Compendium Browser from an actor sheet's Spells tab, the spell list filter now automatically resolves and filters the appropriate class spell lists for casting subclasses whose parent classes do not have native spell lists. Characters with `eldritch-knight` or `arcane-trickster` subclasses are now automatically filtered to the **Wizard** spell list, and `warrior-of-the-mystic-arts` is filtered to the **Sorcerer** spell list. Non-spellcasting parent classes (Fighter, Rogue, Monk) without native spell lists are omitted from the filter query to ensure clean results.

## [14.28.4] - 2026-09-22
### Changed
- **Self Effect Application Prompt**: Prompts now strictly trigger when the used activity actually has Active Effects assigned to it.
- **Auto-Roll Concentration Saves**: Concentration prompts now route exclusively to the actor's connected player owner when online, falling back to the GM only when unattended.
- **Mage Slayer Concentration**: Added cross-client socket synchronization so connected players immediately receive concentration disadvantage when damaged by a Mage Slayer.
- **Template Grid Snap**: Fixed template grid intersection snapping in Foundry V14 and DnD5e 6.x for circle and square templates, with live preview snapping and intersection coordinates preserved on placement.

## [14.28.3] - 2026-09-22
### Fixed
- **Chat Card Styling — Single-Die d20 Badge Alignment**: Fixed an issue on Windows Chrome and high-DPI displays where single-die d20 hexagon badges could become misaligned vertically.

## [14.28.2] - 2026-09-20
### Added
- **Chat Card Styling — Show All d20 Dice for Advantage / Disadvantage / Elven Accuracy**: The d20 indicator badge on roll cards now shows every individual die rolled, not just the final kept result:
  - **Advantage**: Both d20 results are shown side by side — the kept die is bold and full-brightness, the discarded die is dimmed (e.g. **17** 9).
  - **Disadvantage**: Kept die prominently displayed, discarded die de-emphasized.
  - **Elven Accuracy** (3d20): All three dice are displayed, with the single kept die highlighted and discarded dice faded.
- **Chat Card Styling — Distinct Ability Check Palette (Warm Bronze)**: Shifted Ability Check color tokens to Warm Bronze / Ochre, providing clear visual distinction from Cobalt Blue Saving Throws.
- **Chat Card Styling — Saving Throw Label**: Updated prepended label on Saving Throw buttons from **"SAV "** to **"SAVE "** (e.g. **SAVE 14**).

## [14.28.1] - 2026-09-19
### Added
- **Chat Card Styling — Extended Roll Card Styling**: Extended themed styling to Saving Throws (Cobalt Blue, `SAVE`), Ability Checks (Warm Bronze, `CHK`), Healing Rolls (Forest Green, `HEAL`), Hit Dice (Sage Green, `HD`), and Monster Recharge (`RCH`), with dedicated sub-type labels for Death Saves (`DEATH`), Concentration Saves (`CONC`), and Initiative (`INIT`).

### Fixed
- **Chat Card Styling**: Fixed an issue where whisper, blind, and emote borders and tints could incorrectly apply to nested buttons or item elements.
- **Prone Rotation**: Fixed prone rotation on unlinked tokens (monsters and NPCs), improved condition toggle detection, and eliminated race conditions during rapid status changes.

## [14.28.0] - 2026-09-17
### Added
- **DnD5e Chat Card Styling Improvements**:
  - **Action Button Prominence**: Enlarges compact chat card action buttons with bold uppercase text and flexible icon scaling for **Atk**, **Dmg**, **Save**, **Check**, and **Heal**.
  - **Color-Coded Actions**: Distinct theme-tailored backgrounds, borders, and text colors for each action type in both Light and Dark themes.
  - **Distinct Attack & Damage Cards**: Attack cards feature a Royal Violet left border with gradient tint; Damage cards feature a Flame Orange border with warm gradient tint.
  - **Header Subtitle Badges**: Card header subtitles are styled into clean uppercase chip badges matching each card's theme.
  - **Prepended Labels**: Roll result buttons clearly identify what was rolled by prepending bold **"ATK "** (e.g. **ATK 17**) and **"DMG "** (e.g. **DMG 9**).
  - **Unified Whispers, Blind Rolls & Emotes**: Special message types feature distinctive accent borders and prominent chip badges (**🔒 WHISPER**, **👁 BLIND**, **✦ EMOTE**).
  - Configurable under **UI & Visuals > Chat Log**.

## [14.27.0] - 2026-09-17
### Added
- **Disable Active Effect Expiry (DnD5e)**: Added a new setting under *Phase 3: Concentration & Ongoing Effects* that prevents the system from automatically expiring or deleting active effects when their duration ends, on turn changes, or after combat. Effects remain active until manually toggled or removed by the GM or players. Disabled by default.

## [14.26.2] - 2026-09-16
### Fixed
- **Prone Rotation (DnD5e 6.0 Compatibility)**: Updated condition detection and immunity handling for DnD5e 6.0, ensuring creatures immune to Prone are not incorrectly rotated.

## [14.26.1] - 2026-09-16
### Added
- **Player Damage Prompt — Graze Prompts (Always On)**: Added an independent sub-setting allowing Graze damage prompts to be sent even when main player damage prompts are disabled.

### Fixed
- **Settings Dashboard — Child Setting Save**: Fixed disabled child settings inadvertently resetting to false when saving the form.

## [14.26.0] - 2026-09-13
### Added
- **Reliable Chat Log Auto-Scroll**: Ensures the chat log reliably scrolls completely to the bottom when new cards appear, collapsible trays expand, or roll messages update, while preserving your scroll position if you have manually scrolled up to read history.

## [14.25.0] - 2026-09-11
### Added
- **Roll Mode Highlight**: Persistently highlights the system-recommended roll mode button (Advantage or Disadvantage) in the roll configuration dialog:
  - Four selectable visual styles: **Glow**, **Border**, **Badge**, or **Fill**.
  - Fully customizable highlight colors.
  - Configurable under **UI & Visuals > Roll Dialogs**.

## [14.24.4] - 2026-09-11
### Fixed
- **Death Save Prompt (DnD5e 6.0 Compatibility)**: Updated death save roll triggers and GM fallback chat cards to be fully compatible with DnD5e 6.0.

## [14.24.3] - 2026-09-11
### Fixed
- **Auto-End Concentration (DnD5e 6.0 Conflict)**: Suppressed redundant native system prompts when Auto-End Concentration is active, ensuring only the module's chat notification appears.

## [14.24.2] - 2026-09-10
### Changed
- **Token Resizer Default**: Set the *Token Resizer Tool* setting to disabled by default.
- **Foundry V14 Scene Controls**: Updated Token Resizer scene controls registration for Foundry V14.
- **Settings Dashboard Modernization**: Cleaned up obsolete version badges and standardized ApplicationV2 window close handling.

### Fixed
- **DnD5e 6.0.0 Compatibility**: Updated chat cards, activity inspection, target resolution, and concentration handling for DnD5e 6.0.0.

## [14.24.1] - 2026-09-06
### Changed
- **Removed Residual V13 Code**: Cleaned up all remaining Foundry V13 compatibility code now that V14 is the minimum. Removed `renderChatMessage` dual-hook pattern (6 files), V13 `preCreateMeasuredTemplate` branch from template grid snap, V13 `game.release.generation < 14` guard from template targeting, and V13 references from comments and docstrings across 10 files.

## [14.24.0] - 2026-09-04
### Changed
- **Dropped Foundry V13 Support**: Module compatibility is now Foundry V14 minimum (`minimum: "14"`, `verified: "14"`). Removed legacy V13 code paths and guards.
- **Dropped DnD5e 5.x Support**: Updated manifest system compatibility to `minimum: "6.0.0"` and `verified: "6.0.0"`.
- **Removed Cast Activity Deletion Patch**: Removed `fix-cast-activity-deletion.js` as the issue is natively resolved in DnD5e 6.0.0.
- **Auto-Status at 0 HP**: Patched `Actor5e.prototype.updateDowned` so that when the module's *Auto-Apply Status at 0 HP* feature is enabled, it completely overrides the DnD5e 6.0.0 native Downed Status Automation (`autoApplyDowned`). This ensures the module's granular PC vs. NPC status choices and combat tracker actions take precedence without system conflicts. Also cleans up any lingering `dnd5e.autoDowned` effects on HP recovery, automatically escalates status to **Dead** if an actor at 0 HP accumulates 3 failed death saves, and set the feature's default state to disabled (`default: false`).
- **Self Effect Application**: Removed the module's synthetic fallback Active Effect for Mage Armor. Active Effects now only come directly from items or activities; the module itself no longer synthesizes effects.

## [14.23.2] - 2026-09-03
### Added
- **Auto-End Concentration — Boon of the Iron Mind Support**: For characters with the *Boon of the Iron Mind* feat, concentration now only automatically ends on **Unconscious**, **Dead**, or **Petrified** statuses, honoring the rule that *Unshakable Focus* protects concentration against standard incapacitating conditions like Stunned or Paralyzed.
### Fixed
- **Auto-Roll Concentration Saves — Boon of the Iron Mind Reliability**: Fixed an issue where manual roll configurations or button clicks could still trigger concentration saves for characters with the feat. Expanded identifier matching to the case-insensitive pattern `.*boon.*of.*the.*iron.*mind.*` (checking both `item.identifier` and `item.system.identifier`), and patched `Actor5e.prototype.rollConcentration` directly so all concentration roll paths reliably yield `null`.

## [14.23.1] - 2026-09-03
### Added
- **Auto-Roll Concentration Saves — Boon of the Iron Mind Support**: Characters with the *Boon of the Iron Mind* feat (matched by item identifier `boon-of-the-iron-mind` or case-insensitive name fallback `"Boon of the Iron Mind"`) are now exempted from concentration prompts and rolls upon taking damage. The dnd5e system's concentration challenge chat prompt card is suppressed and automated concentration save rolls are cancelled, fully honoring the feat's *Unshakable Focus* benefit.

## [14.23.0] - 2026-08-29
### Added
- **Auto-Unpause When Logging In** (`autoUnpauseOnLogin`, default: `"Never"`): When the GM logs into a paused world, optionally unpauses the game. Choices: **Always** (unpause regardless of how many players are connected), **When no players are connected** (only unpause if no non-GM players are already in the session), **Never** (disabled, default). This is a **per-user setting** (scope: `user`) — each GM account configures it independently.
### Fixed
- **Self Effect Application Prompt**: The prompt is now suppressed for activities that have an area-of-effect template (sphere, cone, cube, cylinder, line, radius, etc.), since those activities are never self-targeted. Previously, AoE spells with Active Effects (e.g. area buff abilities) could incorrectly trigger a self-application prompt.

## [14.22.0] - 2026-08-26
### Fixed
- **Skill Tooltip Overlap**: Fixed a DnD5e UI bug where skill (and tool) reference tooltips appeared directly over the character sheet skill list, covering adjacent rows and blocking click access to the roll link, proficiency-cycle, and config button. The patch wraps `_applyTooltips` on the `BaseActorSheet` prototype so that any `<li data-key>` element inside a `.skills > ul` or `.tools > ul` list receives `data-tooltip-direction="LEFT"` before the tooltip is set, causing the rule tooltip to render to the left of the row rather than overlapping the list. Gated to dnd5e versions below 6.0.0 (where an upstream fix is expected).

## [14.21.1] - 2026-08-23
### Changed
- **System Compatibility**: Updated `dnd5e` system relationship compatibility in the module manifest to verified `5.3.3` and maximum `5.99.99`.

## [14.21.0] - 2026-08-20
### Added
- **NPC Hit Point Scaling Buttons** (`enableNpcHpScaling`, default: `true`): Adds quick plus (`+`) and minus (`-`) scaling buttons directly into the NPC Hit Points configuration dialog (`HitPointsConfig`), allowing GMs to easily scale a creature's hit dice count up or down with one click.
  - **Dynamic Recalculation**: Automatically recalculates both the creature's average Maximum Hit Points and health formula using official 5e math: $\lfloor X \times \frac{Y + 1}{2} + X \times \text{CON mod} \rfloor$ where $Y$ is the hit die size based on creature size (Tiny: d4, Small: d6, Medium: d8, Large: d10, Huge: d12, Gargantuan: d20) or custom formula denomination.
  - **Delta Preservation**: Modifying max HP adjusts current HP by the same delta (keeping full health monsters at full HP), managed natively through ApplicationV2 form submission.
  - **Shift-Click Fast Scaling**: Hold **Shift** while clicking either button to scale by 5 hit dice at a time (e.g. for scaling formidable bosses or minions).
  - **Safe Minimum**: Automatically enforces a safe minimum of 1 hit die / 1 HP, disabling the minus button when at the minimum.
  - **Configurable**: Fully toggleable in the Settings Dashboard under *UI & Visuals -> Sheets & Toolbars*.

## [14.20.4] - 2026-08-20
### Fixed
- Fixed release.

## [14.20.3] - 2026-08-20
### Fixed
- **Auto-Status at 0 HP**: Fixed a bug where tokens with the unconscious (or dead) condition at positive HP (e.g. from spells or effects like *Sleep*) had their condition erroneously removed when taking damage above 0 HP (e.g. dropping from 9 HP to 1 HP). Status removal and combatant un-defeating are now strictly restricted to tokens that were actually at 0 HP before gaining HP (`wasZeroHP === true`), eliminating the incorrect fallback check on existing status flags.
- **Auto-Status at 0 HP**: Improved debounce handling across rapid multi-step HP updates (e.g. 0 HP → 1 HP → 5 HP) by preserving the initial pre-update `wasZeroHP` state across the debounce window.

## [14.20.2] - 2026-08-19
### Added
- **Damage Type Icons in Damage Prompts**: Added themed, color-coded FontAwesome 6 icons next to damage and healing types in both the classic text layout and structured table layout (e.g. 🔥 Fire, ❄️ Cold, ⚡ Lightning, ⚔️ Slashing, 💚 Healing).
- **Damage Prompt AC Handling**: Removed the redundant secondary AC threshold check on damage rolls (since rolling damage implies the attack hit, preventing false negatives from situational bonuses or GM rulings).

## [14.20.1] - 2026-08-19
### Fixed
- **Player Damage Prompt Card Reliability**: Fixed an issue where damage prompt cards were not reliably posted when damage was triggered via *Auto-Roll Attack Damage*, *Prompt for Attack Damage*, or *Auto-Roll Save Damage*. `activity.rollDamage` now passes `originatingMessage` and `targets` flags through `messageConfig`. Enhanced `_findAttackMessage` to fall back to matching recent attack rolls by speaker and activity context, improved target resolution from canvas when message flags are sparse, and fixed a reference error in the Graze weapon mastery handler.

## [14.20.0] - 2026-08-19
### Added
- **ApplicationV2 Settings Dashboard**: Replaced the native flat 40+ item module settings scroll list with a modern, categorized **Settings Dashboard** powered by Foundry's `ApplicationV2` and `HandlebarsApplicationMixin`.
  - **Categorized Tabs**: Organizes all module settings across 4 clean tabs — **UI & Visuals** (including sheet tweaks and Compendium Browser controls), **Canvas & Tokens**, **Combat & Automation** (with sub-headers for the 5 combat lifecycle phases), and **Utilities & Diagnostics**.
  - **Live Search & Filter**: Real-time search bar that filters settings, hints, and category titles as you type, with matching item counts and clear shortcuts.
  - **Reactive Parent–Child Dependencies**: Dependent sub-settings (such as layout options, format pickers, and specific combat prompts) automatically enable, dim, or disable reactively when their parent feature switch is toggled.
  - **JSON Configuration Backup (Export / Import)**: One-click export to download your complete tweaks configuration to a `.json` backup file, and one-click import to restore or migrate settings across worlds.
  - **Reset to Defaults**: Safely reset all module settings to their defaults with a confirmation dialog.
  - **Permission Support (`SETTINGS_MODIFY`)**: Fully compatible with Foundry's "Modify Configuration Settings" permission, allowing both GMs and authorized players with settings modification rights to configure module tweaks.
  - **Visual Feature Badges**: Contextual tags identifying `[World]`, `[Client]`, `[V14+]`, and `[Reload]` settings at a glance.

## [14.19.0] - 2026-08-18
### Added
- **Prompt for Attack Damage** (`promptForAttackDamage`, default: **"For All"**): When an attack roll hits a target's AC, automatically opens the damage roll configuration dialog for the attacker. Supports the standard four-way choice — **For All**, **For Players**, **For NPCs**, **For None**. The attacker's actor type (player character or NPC) determines whether the setting applies. Critical hits are treated as hits. Bypassed automatically when midi-qol is configured to auto-apply damage.
- **Auto-Roll Attack Damage** (`autoRollAttackDamage`, default: **"For None"**): When an attack roll hits a target's AC, automatically rolls damage immediately without showing a configuration dialog. Same four-way choice as above. Takes precedence over *Prompt for Attack Damage* for the same actor type. Bypassed automatically when midi-qol is configured to auto-apply damage.

## [14.18.0] - 2026-08-16
### Added
- **Auto-Target Tokens in Spell Templates** *(V14 only)*: When a spell or ability template is placed on the canvas, all tokens whose position falls inside the template area are automatically targeted by the placing user. Targets update **live while dragging** — token target rings appear and disappear in real time as the template is moved over tokens, before placement is confirmed. On final placement, targets are re-evaluated using Foundry V14's native `TokenDocument#testInsideRegion()` API for accuracy. Large/Huge/Gargantuan multi-square tokens are correctly handled by checking each occupied grid square. Targets are **replaced** (not merged) on every update, matching midi-qol behavior. The feature is automatically and completely disabled when **midi-qol** is installed and active (to prevent conflicts with its own template targeting). Enabled by default. Configurable under *Group 2: Canvas & Tokens* as **Auto-Target Tokens in Spell Templates**.

### Fixed
- **Cast Activity Deletion — Orphaned Cached Spells**: Fixed a Foundry V14 bug where deleting a Cast activity from an item left the actor's corresponding cached spell items permanently orphaned. In Foundry V14, activity deletion uses a `DataFieldOperator` value (`_del`) rather than the legacy `"-="` key prefix. The dnd5e `ActivitiesTemplate#preUpdateActivities` method only recognised the old prefix, so the cleanup step that removes cached spells was silently skipped, leaving the spell items on the actor with a stale `flags.dnd5e.cachedFor` reference. The patch normalises `_del` entries to the `"-="` form before the original handler runs, restoring correct cleanup behaviour. Gated to dnd5e versions below 6.0.0 (where the upstream fix is expected).

## [14.17.1] - 2026-08-13

### Changed
- **Prompt for Initiative**: Changed the default value of the **Prompt for Initiative** setting (`promptForInitiative`) from `"For All"` to `"For Players"`.

## [14.17.0] - 2026-08-13
### Added
- **Sheet Pop-out Button**: Adds a one-click pop-out button to Actor and Item sheet headers to detach the sheet into a separate browser window.
- **Independent Initiative Settings**: Added separate world settings for **Prompt for Initiative** and **Auto-Roll Initiative** with four-way actor selection (For All, For Players, For NPCs, For None).
- **Settings Migration**: Automatically migrates existing initiative preferences to the new settings format.

### Changed
- **Module Settings Reorganization**: Reorganized combat settings to follow the logical 5-phase combat lifecycle.
- **Sheet Choice Dialog Placement**: Moved **Item/Spell/Feature Add: Choice Dialog** into User Interface & Visuals.

### Fixed
- **Auto-Status at 0 HP**: Fixed a condition where multiple monsters taking damage simultaneously (such as from AoE spells) could cause status conditions to be missed, and restricted status processing to the active GM to prevent duplicate updates.
- **Prone Rotation**: Fixed rotation handling when players apply conditions to NPCs, and improved condition detection on unlinked tokens.

## [14.16.1] - 2026-08-06
### Fixed
- **Auto-Add Tokens to Combat**: Tokens created via a summon activity are no longer automatically added to active combat encounters.
- **Mage Slayer Concentration**: Fixed Mage Slayer concentration disadvantage for unlinked tokens, prompts, dialogs, and player damage prompt workflows.

## [14.16.0] - 2026-08-05
### Added
- **Auto-Add Tokens to Combat**: Added a world setting that automatically adds tokens created or dragged onto the canvas during active combat into the tracker and rolls initiative.

### Changed
- **Toolbar Limitation**: Converted toolbar limitation to client preferences so each player can customize max displayed buttons independently.
- **Auto-End Class Features**: Renamed and expanded setting to support Barbarian Rage, Wrath of the Sea, and Starry Form.
- **Socket Dispatcher**: Consolidated module communication into a central dispatcher for improved stability.

### Fixed
- **Self Effect Application**: Improved status effect application reliability when caster tokens are not placed on the active canvas scene.

## [14.15.1] - 2026-08-01
### Fixed
- **Toolbar Limitation**: Ensured toolbar limitation does not apply to the macro hotbar.

## [14.15.0] - 2026-08-01
### Added
- **Toolbar Limitation**: Added a setting to cap the visible number of buttons in toolbars (such as Scene Controls) and make overflowing bars scrollable.

### Fixed
- **Self Effect Application**: Improved name recognition for Mage Armor and configured features when cast without targets.

## [14.14.11] - 2026-07-31
### Added
- **Self Effect Application**: Added an **Always Prompt Features** setting to specify features/items that should always prompt for self-application even if not self-targeted.

### Fixed
- **Player Damage Prompt**: Fixed an issue where damage prompt messages could be broadcast publicly when no GM was online.
- **Canvas Crash Prevention**: Added safety checks to prevent crashes when deleting tokens with active status conditions or negative elevations.

## [14.14.10] - 2026-07-30
### Fixed
- **Player Damage Prompt**: Ensured GM-whispered damage prompt cards display true NPC names even when the `hide-npc-names` module is active.

## [14.14.9] - 2026-07-29
### Fixed
- **Combat Start State Reliability**: Fixed combat start timing race conditions and deferred document updates across combat modules to ensure reliable state tracking.

## [14.14.7] - 2026-07-29
### Removed
- **Player Damage Prompt**: Removed automatic cleanup of chat messages older than 10 minutes.

## [14.14.6] - 2026-07-29
### Changed
- **Auto-Roll Concentration Saves**: Changed the default value of the **Fast-Forward Concentration Rolls** setting (`autoRollConcentrationFastForward`) to **"NPCs Only"** (previously "All Actors").

### Fixed
- **Sheet Plus Compendium**: Fixed an issue where the choice dialog erroneously triggered on item quantity plus buttons (`+`) and other non-creation sheet buttons. Added strict button filtering (`_isExcludedButton` and targeted button matching) to ensure the dialog only triggers on actual item, spell, or feature creation buttons across DnD5e and Tidy 5e sheets.

## [14.14.5] - 2026-07-29
### Fixed
- **Self Effect Application**: Fixed a bug where applying an item effect configured with `transfer: true` (such as Barbarian **Rage**) created a duplicate active effect document directly on the actor while leaving the item's transferred effect inactive on the actor. Transferred item effects are now directly enabled and disabled on the source effect document, preventing duplicate active effect documents and leftover inactive copies on the actor. Also automatically cleans up any stale duplicate non-transfer effects created on actors by earlier module versions.

## [14.14.4] - 2026-07-27
### Improved
- **Item/Spell/Feature Add: Choice Dialog**:
  - **Tidy 5e Sheets Subcategory Add Buttons**: Expanded button resolution to catch all sub-category section header add buttons (`.tidy-table-button`, plus icons in table headers) and empty-state section add buttons across Tidy 5e Sheets (Classic & Quadrone) for Items, Spells, and Features tabs.

## [14.14.3] - 2026-07-27
### Improved
- **Item/Spell/Feature Add: Choice Dialog**:
  - **Tidy 5e Sheets Compatibility**: Added full support for Tidy 5e Sheets (both Classic and Quadrone layouts) via dedicated render hooks (`tidy5e-sheet.renderActorSheet`) and support for Tidy5e tab attributes (`data-tab-contents-for`, `data-tab-id`) and button selectors (`.item-create`).

## [14.14.2] - 2026-07-27
### Added
- **Item/Spell/Feature Add: Choice Dialog**: When clicking the '+' button on character sheets in the Items, Spells, or Features tab, prompts the user to select whether to create a new document directly or open the DnD5e Compendium Browser.
  - **Default Choice**: "Browse Compendium" is placed on the left as the default primary button in the dialog.
  - **Spells Compendium Filtering**: Selecting "Browse Compendium" for spells automatically pre-filters the Compendium Browser for the actor's class(es) (e.g. `class:wizard`, `class:cleric`) and the spell level of the section clicked (or the actor's castable spell level range).
  - **Items Compendium Filtering**: Selecting "Browse Compendium" for items opens the Compendium Browser on the physical items tab.
  - **Features Compendium Filtering**: Selecting "Browse Compendium" for features opens the Compendium Browser on the feats tab.
  - **Shift-Click Bypass**: Holding **Shift** while clicking the '+' button bypasses the prompt dialog and proceeds directly with standard item/spell/feature creation.
  - **Configurable Setting**: Gated by a new world setting (`enableSheetPlusCompendium`), enabled by default.


## [14.13.5] - 2026-07-27
### Improved
- **Self Effect Application**: Extended self-effect application from items that explicitly/naturally target "self" to also include items targeting other creatures (e.g., *Haste*, *Invisibility*, *Fly*, *Cure Wounds*, *Bless*, *Shield of Faith*, *Sanctuary*) when the user manually targets their own token on the canvas or in the activity usage chat card.
- **Self Effect Application**: Fixed a bug where un-applied item template effects (displayed under "Unavailable Effects" on the character sheet, such as *Mage Armor*) were incorrectly treated as already-active effects on the actor, preventing prompt cards from appearing.
- **Auto-Clear Movement History**: Simplified configuration by removing sub-settings. When enabled, token movement history trails are now always automatically cleared for all combatants on every turn change and when combat starts.

## [14.13.4] - 2026-07-26
### Improved
- **midi-qol Compatibility & Optimization**:
  - **Auto-Roll Concentration Saves**: Automatically detects if `midi-qol` is active and configured to process concentration checks (`doConcentrationCheck !== "none"`). When midi-qol handles concentration checks, `niks-dnd5e-tweaks` automatically yields to prevent duplicate concentration save rolls. Expanded chat card processing so the "End Concentration" button works on midi-qol concentration roll cards.
  - **Self Effect Application**: Automatically yields when `midi-qol` is configured to auto-apply item active effects (`autoItemEffects !== "off"`). Also filters out effects that are already active on the target actor to avoid redundant prompt cards.
  - **Player Damage Prompt**: Automatically yields when `midi-qol` is configured to auto-apply damage (`autoApplyDamage` mode is "yes*") to prevent duplicate damage prompt cards or double damage application.
  - **Mage Slayer Concentration**: Enhanced attacker actor resolution in `dnd5e.preApplyDamage` to check midi-qol workflow options (`options.workflow.actor`, `options.item.actor`, `options.midi.workflow.actor`), allowing Mage Slayer concentration disadvantage to function seamlessly when damage is applied via midi-qol.
  - **Documentation**: Updated `README.md` to detail the smart automatic compatibility handling for midi-qol settings.

## [14.13.3] - 2026-07-26
### Added
- **Auto-End Class Features**: Expanded auto-ending class feature effects (`scripts/features/auto-end-class-features.js`) when an actor gains an incapacitating status:
  - **Barbarian Rage**: Supports Level 15+ Barbarian **Persistent Rage** (Rage only ends early on `unconscious` or `dead` condition for level 15+ Barbarians).
  - **Sea Druid's Wrath of the Sea** (`wrath-of-the-sea`): Automatically ends when the token becomes incapacitated.
  - **Star Druid's Starry Form** (`starry-form`): Automatically ends when the token becomes incapacitated.
- **Refactoring**: Split class feature auto-end logic out of `auto-end-concentration.js` into its own dedicated module (`scripts/features/auto-end-class-features.js`).

## [14.13.2] - 2026-07-26
### Fixed
- **Self Effect Application Prompt**: Fixed self-effect application prompt cards not appearing for self-targeted spells (e.g. *Shield*, *Mirror Image*, *Divine Favor*, *Armor of Agathys*, *Absorb Elements*). In DnD5e v5.2+, spell activities do not duplicate target data on the activity object unless overridden (`activity.target.override = false`), so target criteria now check the parent item (`item.system.target.affects.type`, `item.system.range.units`), and effect retrieval falls back to non-transfer ActiveEffects on the parent item when `activity.applicableEffects` is empty.

## [14.13.1] - 2026-07-26
### Fixed
- **Self Effect Application Prompt**: Fixed a bug where self-targeted activity prompt chat cards failed to pop up for player clients. Removed an erroneous primary GM guard in `_onPostUseActivity` (`dnd5e.postUseActivity` fires on the client executing the activity), and explicitly added `game.user.id` to whisper targets so the triggering player always receives the prompt card.

## [14.13.0] - 2026-07-25
### Added
- **Self Effect Application Prompt**: When an actor uses an activity with Active Effects that target "Self" (e.g. Rage, Divine Favor, Mirror Image), whispers a chat card to the actor's owning player and the GM. The card lists each self-targeted effect with an icon and a one-click **Apply** button. After applying an effect, the button transitions to "Effect Applied ✓" and an **Undo** button appears to delete the effect from the actor. Button state syncs across all clients via flag updates and the module socket, matching the same apply/undo pattern as the Player Damage Prompt. Enabled by default.

### Fixed
- **Auto Status at 0 HP**: Fixed a fatal guard condition in `_processHPChange` (`(!actor.parent && !actor.isToken)`) which evaluated to `true` for all linked world actors (including Player Characters), silently aborting status application and removal before it could execute.
- **Auto Status at 0 HP**: Fixed player character classification in `_ownershipType` to ensure DnD5e character actors (`actor.type === "character"`) and actors with player owners are correctly identified as `"player"`, preventing player characters at 0 HP from being misclassified as NPCs and incorrectly receiving NPC statuses (`dead`) and combat actions (`defeated`).
- **Auto Status at 0 HP**: Fixed a bug where a boolean `false` value in `options.autoStatusWasZeroHP` blocked fallback status checking (`false ?? fallback`), causing status overlay removal and un-defeating to be skipped when HP was restored above 0.
- **Auto Status at 0 HP**: Added automatic removal of opposing 0-HP statuses (e.g. removing `dead` when applying `unconscious`, and vice versa) when 0-HP status conditions are applied.

## [14.12.2] - 2026-07-24
### Changed
- **Settings**: Reordered the Automation & QOL settings panel for better logical grouping. The Healing Roll Context Menu setting now sits directly after the Player Damage Prompt block. The concentration-related settings now form a cohesive sequence: Auto-Roll Concentration Saves → ↳ Fast-Forward → ↳ Auto-End on Failure → Mage Slayer: Concentration Disadvantage → Auto-End Concentration → Auto-End Rage.

## [14.12.1] - 2026-07-24
### Added
- **Mage Slayer: Concentration Breaker**: When an attacker with the Mage Slayer feat deals damage to a concentrating creature, the concentration saving throw is automatically rolled with Disadvantage. If the defender has intrinsic Advantage on concentration saves (e.g. War Caster, Eldritch Mind), the two cancel to a normal roll per 2024 PHB rules. Attacker detection uses a 3-tier check: official `mage-slayer` item identifier, legacy `dnd5e.mageSlayer` actor flag, or item name match for homebrew.

## [14.12.0] - 2026-07-23
### Added
- **Auto-Roll Concentration Saves**: Automatically rolls a concentration saving throw for concentration when a concentrating token takes damage, matching official DnD5e 5.2+ rules (DC 10 or half damage taken, whichever is higher) and accounting for intrinsic concentration advantage/disadvantage traits (e.g. War Caster, Eldritch Mind). The roll card appears in chat after the system's own "click to roll" concentration prompt.
- **Interactive "End Concentration" Chat Card Button**: Appends an "End Concentration" button to concentration roll chat cards. The button appears on all concentration saves — including auto-rolled ones and manually triggered ones (from the system's DC prompt card or the character sheet) — allowing GMs and owning players to break concentration with a single click.
- **Auto-Roll Concentration Settings**: Added module settings for the new feature:
  - **Auto-Roll Concentration Saves** — master toggle (enabled by default).
  - **Fast-Forward Concentration Rolls** — four-way choice controlling which actor types skip the roll dialog: *All Actors* (default), *NPCs Only*, *Players Only*, or *Never* (always show the pre-configured dialog).
  - **Auto-End Concentration on Save Failure** — when enabled, concentration is ended automatically on a failed save. Disabled by default; the "End Concentration" button on the chat card handles manual removal.

### Fixed
- **Auto-Roll Concentration Saves**: Fixed module flags not being persisted on the created ChatMessage. Flags were passed at the top level of the message config (`message.flags`) but `buildPost` only writes `message.data` into the document — flags must be nested under `data.flags`. This caused the "End Concentration" button to never appear.
- **Auto-Roll Concentration Saves**: Fixed the auto-rolled save card appearing *above* the system's "DC X Concentration" prompt in the chat log. `challengeConcentration()` is not awaited in `onUpdateHP`, so both messages raced to the server. Increased the pre-roll defer from 0 ms to 200 ms to reliably ensure the system's message receives a lower server timestamp.

### Changed
- **Prompt for Death Saves**: Instead of posting a whispered chat card for the player to click, the Death Saving Throw roll dialog now opens automatically and directly on the owning player's client when their character's turn starts at 0 HP. The pre-configured dialog pops up immediately without requiring a manual click. The GM fallback whispered chat card (with a clickable button) is still sent when no owner of the actor is connected, so unattended characters are still covered.
- **Auto Status at 0 HP**: Improved resilience of the heal-recovery path. `wasZeroHP` now falls back to checking the actor's current statuses (`dead`/`unconscious`) when `preUpdateActor` was bypassed by another module or system path, preventing statuses from silently persisting after a heal.

## [14.11.23] - 2026-07-23
### Fixed
- **Player Damage Prompt**: Fixed NPC names in damage prompt chat cards being hidden for GMs when the `hide-npc-names` module is active. The prompt now builds chat cards using the target's unhidden token/actor name, allowing GMs to see the real name while `hide-npc-names` dynamically hides it for non-GM players when rendering the card in chat.

### Changed
- **Player Damage Prompt**: Removed redundant target name repetition and attack roll totals from the card body text in both Structured and Classic layouts, producing a cleaner chat card design.

## [14.11.22] - 2026-07-21
### Added
- **Legendary Action Placeholders**: Added a sub-setting ("↳ Placeholder Icon") with a file picker to configure a custom icon for legendary action initiative placeholders (defaults to `icons/svg/combat.svg`). Includes automatic validation via image preloading to fall back to the default icon for any load failure (404, 403, CORS, network errors, or corrupt/invalid image files).

## [14.11.21] - 2026-07-20
### Added
- **Combat Experience Tracker**: Localized all hard-coded English text in the UI to support community translations.
- **Force Compendium Browser**: Added a new setting "Allow Shift-Click to Bypass" (enabled by default) that allows players to hold Shift while clicking the Compendium tab to access the standard Foundry compendium sidebar instead of the forced browser.

### Fixed
- **Combat Experience Tracker**: Fixed a bug where multiple logged-in GMs would process the XP summary simultaneously, resulting in duplicate chat messages and potential flag data corruption.
- **Combat Experience Tracker**: Fixed a data corruption issue when saving Player Characters (caused by UUID dots expanding as nested object paths via Foundry's `setFlag`). PCs are now safely tracked by combatant ID.
- **Combat Experience Tracker**: Fixed race conditions during concurrent combatant additions (e.g. dragging a group of enemies to the tracker) by upgrading flag tracking to use atomic deep-key `combat.update()` payload merges.

## [14.11.20] - 2026-07-20
### Fixed
- **Cursor Hints**: Fixed an issue where cursor hints could get permanently "stuck" on the screen. This happened when releasing a modifier key while simultaneously holding another modifier key (causing the keyup event to be ignored due to strict modifier matching), or when another module intercepted the keyup event. The module now intercepts keyboard events during the capture phase and bypasses strict modifier matching for key releases.

## [14.11.19] - 2026-07-20
### Added
- **Player Damage Prompt**: New "Structured" layout option (now the default) that displays damage as a per-type breakdown table with columns for raw damage, trait modifiers (Resist ½, Immune, Vuln ×2, flat adjustments), and effective damage. The original text-based layout is preserved as "Classic" and selectable via the new "Damage Prompt Layout" setting.
- **Player Damage Prompt**: All user-facing strings are now localized via `lang/en.json`, enabling community translations for non-English groups.
- **Player Damage Prompt**: Added an "Undo" button that appears alongside the "Damage Applied" button after applying damage or healing. Clicking it restores the exact amount of hit points and temporary hit points that were lost or gained, and resets the prompt so it can be applied again.

### Changed
- **Player Damage Prompt**: Moved all inline styles from the HTML template to CSS classes (`.nd5t-prompt-content`, `.nd5t-prompt-buttons`) for better themability and maintainability.
- **Player Damage Prompt**: Refactored CSS — extracted shared properties from `.nd5t-crit-text` and `.nd5t-graze-text` into a common `.nd5t-status-badge` base class, and added hover/active transition states to the Apply Damage buttons.

### Fixed
- **Player Damage Prompt**: Fixed the "Damage Applied" button state not syncing across clients. When a player clicked Apply Damage, the GM's copy of the chat card stayed active (and vice versa).

## [14.11.18] - 2026-07-17
### Changed
- **Player Damage Prompt**: Optimized stale damage prompt cleanup loop by using direct flag property access instead of `getFlag()`, and capping the scan to the most recent 1000 chat messages. This significantly reduces CPU overhead per chat message in worlds with extremely large chat logs.

## [14.11.17] - 2026-07-17
### Added
- **Player Damage Prompt**: Added a new "Wait for Dice So Nice" setting (disabled by default). When enabled alongside the Dice So Nice module, damage prompt whispers are delayed until the 3D dice animation finishes, ensuring the prompt doesn't spoil the outcome before the dice have landed.

## [14.11.16] - 2026-07-17
### Fixed
- **Player Damage Prompt**: Fixed NaN damage displayed in the prompt when the target has active effects that modify damage by type (e.g. Lightning resistance -1 from an active effect). The DnD5e system stores `dm.amount` values as formula strings (not numbers), and the module was performing string concatenation instead of arithmetic. The module now resolves these formulas using the system's `simplifyBonus` utility, matching the system's own `calculateDamage` logic.
- **Player Damage Prompt**: Fixed healing modifications from active effects (e.g. `dm.amount.healing = -2`) being ignored in the damage preview. Healing types were previously skipped entirely during trait calculations, causing the preview to show the unmodified healing amount even though `applyDamage` correctly applied the modification.
- **Player Damage Prompt**: Added support for the "ALL" damage modification that applies to all non-healing damage types, and for positive damage modifications (bonuses), both of which were previously ignored. The preview calculation now correctly mirrors the system's modification order and sign-flip prevention logic.

## [14.11.15] - 2026-07-17
### Fixed
- **Player Damage Prompt**: Fixed damage prompts for unlinked tokens displaying the base actor name (e.g. "Wormcaller") instead of the token's custom name (e.g. "Wormcaller B") in both the message body text and the chat speaker header. The DnD5e system stores target UUIDs pointing to synthetic actors (`Scene.x.Token.y.Actor.z`), which `fromUuidSync` resolves to the Actor rather than the TokenDocument. A new `_resolveTarget` helper now extracts the Token UUID prefix to correctly resolve the TokenDocument and its name.

### Changed
- **Player Damage Prompt**: The "Apply Damage (Full)" button text will now dynamically omit the "(Full)" suffix if there is no accompanying "(Half)" damage button, matching the cleaner aesthetic of regular attack damage prompts.

## [14.11.14] - 2026-07-16
### Fixed
- **Auto Status at 0 HP**: Added per-actor debounce to prevent conflicting status changes when HP changes rapidly (e.g. damage followed by instant healing within the 250ms deferral window). Only the latest HP state is now processed, matching the debounce pattern already used in Auto-End Concentration.
- **Auto Status at 0 HP**: Added a guard against actors that are deleted during the 250ms deferral window. Previously, if a token was removed from the scene between the `updateActor` hook and the deferred callback, the module could throw errors trying to operate on a destroyed document.
- **Auto Status at 0 HP**: Added a guard to skip actors with 0 max HP (vehicles, objects, or constructs with no HP pool). These actors were falsely triggering the 0 HP status condition on every HP update.

### Changed
- **Player Damage Prompt**: Damage prompt chat messages are now always authored by the first active GM if one is connected. If no GM is connected, the module falls back to allowing the player who triggered the roll to author the chat message.
- **Player Damage Prompt**: Non-attack damage prompts (e.g. Saving Throws) are now smarter and will only display the "Apply Half Damage" button if the activity actually specifies that it does half damage on a save.
- **Cursor Keyboard Hints**: Optimized the `mousemove` handler to skip updating the cursor hint element's position when no modifier hints are visible. Since `mousemove` fires at 60+ Hz but modifiers are only held briefly, this eliminates the vast majority of unnecessary style writes.

## [14.11.13] - 2026-07-16
### Fixed
- **Player Damage Prompt**: Fixed resistance/vulnerability/immunity trait text appearing as bright/unreadable text in Foundry V14 dark mode. The inline style used `--color-text-dark-secondary`, which resolves to a light color in dark themes. Reverted to the theme-agnostic `.nd5t-trait-info` CSS class which uses opacity for subdued text that works in both light and dark modes.
- **Player Damage Prompt**: Fixed the chat message speaker and body text sometimes displaying the actor name instead of the token name. The token document's name now takes priority over the target name from DnD5e flags, and the speaker alias is explicitly overridden after `getSpeaker` to always use the token name.

## [14.11.12] - 2026-07-15
### Changed
- **Player Damage Prompt**: The newly added Non-Attack Damage Prompts feature now explicitly supports healing and temporary hit points. Prompts for these rolls will correctly skip resistance calculations and display dynamically updated wording (e.g. "Apply Healing" or "Apply Temp HP") and icons instead of generic damage text.

## [14.11.11] - 2026-07-14
### Added
- **Player Damage Prompt**: Expanded player damage prompts to also trigger for damage rolls from non-attack activities (like saving throws). For damage rolls from save activities, the prompt now includes two buttons: "Apply Full Damage" and "Apply Half Damage". This behavior is enabled by default and controlled by the new "Non-Attack Damage Prompts" setting.

## [14.11.10] - 2026-07-10
### Fixed
- **Player Damage Prompt**: Fixed the chat message text and speaker erroneously using the actor's name instead of the token's name. Unlinked tokens with custom names now correctly display their token name in the damage prompt.
- **Player Damage Prompt**: Fixed the "Apply Damage" button not being marked as inactive on the other client after one side applied the damage. The previous approach persisted the `disabled` HTML attribute in the chat message content, but Foundry's HTML sanitiser strips it during rendering, causing the button to reappear as active on re-render. The button state is now tracked via a chat message flag (`damageApplied`) which survives sanitisation and reliably disables the button on all clients.

### Changed
- **Player Damage Prompt**: Stale damage prompt cleanup now deletes all damage prompts older than 10 minutes, regardless of whisper recipients. Previously it only cleaned prompts that shared at least one recipient with the new prompt.

## [14.11.9] - 2026-07-09
### Fixed
- **Auto Status at 0 HP**: Fixed status conditions not displaying as a big overlay icon on tokens. When the DnD5e system (or another module) applies the status effect first — without the `flags.core.overlay` flag — the module previously saw "already has status" and skipped it. It now detects the missing overlay flag and upgrades the existing ActiveEffect so the big icon correctly appears on the token.

## [14.11.8] - 2026-07-08
### Added
- **Player Damage Prompt**: Stale damage prompt cleanup — whenever a new damage prompt is posted, any damage prompt chat messages older than 10 minutes that were whispered to the same recipient(s) are automatically deleted. This prevents chat clutter from accumulating during long combat sessions.

## [14.11.7] - 2026-07-07
### Fixed
- **Player Damage Prompt**: Fixed Graze weapon mastery prompts still not triggering on missed attacks. Two issues were resolved: (1) the weapon item resolution was looking for the non-existent flag path `flags.dnd5e.use.itemUuid` instead of the correct `flags.dnd5e.item.uuid`, and (2) the mastery eligibility check was manually looking up `actor.system.traits.weaponMastery` — a path that doesn't exist in DnD5e 5.2+. The Graze check now reads `flags.dnd5e.roll.mastery` from the attack roll message, which the DnD5e system already sets authoritatively when the actor has mastered the weapon.

## [14.11.6] - 2026-07-07
### Fixed
- **Player Damage Prompt**: Fixed Graze weapon mastery prompts not triggering on missed attacks. The Graze check was previously nested inside the damage roll handler, but on a miss no damage is rolled, so the handler never fired. Graze is now detected via a separate attack roll handler that triggers independently when an attack misses its target.
- **Combat Experience Tracker**: Fixed XP being undercounted when multiple unlinked tokens of the same NPC actor are in combat. Previously, NPCs were deduplicated by `actor.uuid`, which is shared across all unlinked tokens of the same base actor. NPCs are now keyed by combatant ID so each individual combatant is counted separately (e.g. 4 Goblins now correctly contribute 4× their XP).
- **Combat Experience Tracker**: Fixed potential XSS vulnerability — NPC and PC names in the XP summary chat message are now HTML-escaped via `foundry.utils.escapeHTML`.
- **Combat Experience Tracker**: Added a defensive GM permission check to the "Distribute XP" button click handler.

## [14.11.5] - 2026-06-26
### Changed
- **Player Damage Prompt**: The damage prompt now uses the token name instead of the actor name, so unlinked tokens with custom names display correctly.
- **Player Damage Prompt**: Refined bold formatting in the damage prompt. When no trait modifiers apply, the damage breakdown is bolded (e.g. "hit for **10 Bludgeoning damage**"). When resistances, immunities, or vulnerabilities modify the damage, the breakdown is shown in plain text and only the effective damage after calculation is bolded (e.g. "hit for 10 Bludgeoning damage. … effective damage is **5**").
- **Player Damage Prompt**: Removed bold from the target name and attack roll total in the hit description for a cleaner appearance. GRAZED and CRITICALLY HIT labels retain their colored styling.

## [14.11.4] - 2026-06-25
### Added
- **Auto-End Rage**: Added a new feature that automatically ends a Barbarian's Rage effect when the token becomes incapacitated, unconscious, dead, paralyzed, petrified, or stunned. Identifies rage by the source item's identifier (`system.identifier === "rage"`) or by effect name (case-insensitive match on "Rage" / "Raging"). Posts a chat notification when rage is ended. Enabled by default; can be toggled independently from Auto-End Concentration.

## [14.11.3] - 2026-06-25
### Fixed
- **Auto-End Concentration**: Removed dead code path that called the non-existent `actor.endConcentration()` API method. Concentration effects are now identified and removed using the official `actor.concentration.effects` getter (dnd5e 5.2+).
- **Auto-End Concentration**: Fixed missing `disabled` check — a disabled ActiveEffect no longer incorrectly triggers concentration removal.
- **Auto-End Concentration**: Fixed potential race condition when multiple concentration-breaking statuses are applied simultaneously (e.g. both stunned and incapacitated). The feature now debounces per actor to avoid duplicate processing.
- **Auto-End Concentration**: Fixed potential XSS vector in the chat notification by escaping actor and effect names.
- **Auto-End Concentration**: The `updateActiveEffect` hook now only triggers when an effect transitions from disabled to active, instead of on every update.

### Changed
- **Auto-End Concentration**: Chat notification is now localized via `lang/en.json` instead of using hardcoded English text.
- **Auto-End Concentration**: Increased processing delay from 100ms to 250ms for consistency with other module features and better reliability on slower systems.
- **Auto-End Concentration**: Removed leftover debug logging that serialized all actor effects on every non-concentrating status change.

## [14.11.2] - 2026-06-24
### Added
- **Auto-End Concentration**: The module now posts a chat message informing everyone when an actor's concentration is automatically broken, including the name of the effect that caused it.

## [14.11.1] - 2026-06-24
### Fixed
- **Auto-End Concentration**: Fixed an issue where the feature would fail silently and not end concentration when applying new conditions (like Incapacitated) due to a hook argument mismatch.

## [14.11.0] - 2026-06-23
### Added
- **Auto-End Concentration**: Added a new feature that automatically ends all concentration effects from a token when it receives the incapacitated, unconscious, dead, paralyzed, petrified, or stunned condition.

## [14.10.4] - 2026-06-23
### Changed
- **Player Damage Prompt**: Removed the filter that prevented GM damage prompts from appearing when one NPC hits another NPC. GMs will now receive damage prompts for NPC vs NPC attacks if the GM Damage Prompt setting is enabled.

## [14.10.3] - 2026-06-20
### Added
- **Player Damage Prompt**: Added support for the **Graze** weapon mastery. When an attack misses a target, the module now checks if the weapon has the Graze mastery and if the attacker has mastered that weapon. If both conditions are met, a damage prompt is sent for the Graze damage (ability modifier only, same damage type as the weapon). Resistances, immunities, and vulnerabilities are correctly applied to the Graze damage. Works for both player and NPC attackers, but requires the full mastery check (weapon must have `graze` mastery and the actor must have the weapon in their mastered weapons list).

## [14.10.2] - 2026-06-20
### Fixed
- **Combat Experience Tracker**: Fixed tracking state being lost if the GM reloads their browser tab mid-combat. Combatant data is now persisted to the Combat document via flags, so the XP summary is correctly posted when the combat ends even after a reload.

## [14.10.1] - 2026-06-09
### Fixed
- **Player Damage Prompt**: Fixed attacks with split damage types (e.g. a Flame Tongue sword dealing both slashing and fire damage) being incorrectly attributed to a single damage type. The prompt now correctly splits damage by type using term-level flavor annotations — matching the DnD5e system's own `aggregateDamageRolls` logic — so that resistances, immunities, and vulnerabilities are applied to the correct damage portions.
- **Player Damage Prompt**: Fixed the damage type resolver prioritising the unordered `types` Set over the resolved singular `type`, which could report the wrong damage type for weapons with multiple selectable types.

## [14.10.0] 2026-06-08
### Added
- **Combat Experience Tracker**: At the end of a combat encounter, whispers a summary to the GM tallying the XP of all hostile NPCs that were involved in the combat. Includes a one-click button to distribute XP evenly (rounded down) to all participating player characters. Tracks combatants added mid-combat. Disabled by default.
- **Player Damage Prompt**: When an attack hits a targeted token, whispers a chat message with the damage breakdown (accounting for damage reductions, resistances, vulnerabilities, and immunities per the 2024 rules order), the effective damage total, and a one-click button to apply the damage. Critical hits are shown as "CRITICALLY HIT" (without the attack roll total). The button state syncs across all clients via socket. Disabled by default.
  - Sub-setting: **Damage Prompt Whisper Visibility** — controls whether the whisper is sent to both GM & Player or Player Only.
  - Sub-setting: **GM Damage Prompt for Player Attacks** — when enabled, also whispers a damage prompt to the GM when a player's attack hits an NPC. Disabled by default.
- **Disable Underground Token Hiding**: Prevents tokens with negative elevation from disappearing behind the scene background. By default, Foundry renders tokens below elevation 0 behind the background layer, making them invisible. This tweak keeps them visible while preserving the actual elevation value. Compatible with Foundry V14 native Scene Levels. Disabled by default.

## [14.9.1] - 2026-05-28
### Fixed
- **Auto-Rotate Prone Tokens**: Fixed tokens not visually rotating when prone. The module now disables `lockRotation` when applying prone rotation.

### Changed
- **Auto-Rotate Prone Tokens**: Simplified rotation logic — tokens are now set to an absolute 90° when prone and 0° when un-proned, replacing the previous approach of storing and restoring original rotation values.
- **Auto-Rotate Prone Tokens**: Token rotation updates are now batched via `scene.updateEmbeddedDocuments` instead of sequential per-token updates for improved reliability.
- Added a one-time migration to clean up stale `originalRotation` flags from token documents left by the previous implementation.

## [14.9.0] - 2026-05-23
### Added
- **Clean Sheet Window Titles**: Removes the verbose type prefix (e.g. "Non Player Character:") from document sheet window titles, showing just the document name. Applies to all document sheets (Actors, Items, Journals, etc.). Features a sub-setting to control format (Name Only, Type: Name, Name (Type)). 

## [14.8.4] - 2026-05-08
### Fixed
- Minor updates and fixes to module configuration.

## [14.8.3] - 2026-05-07
### Changed
- **Token Resizer**: Reverted the V14 Active Effect approach and implemented a more robust sizing method that properly handles DnD5e dynamic rings. Added logic to save and restore base texture scales, preventing compounding scale errors when resizing small tokens without dynamic rings, and explicitly forces canvas mesh refreshes to ensure immediate visual updates.

## [14.8.2] - 2026-05-06
### Fixed
- **Cursor Keyboard Hints**: Improved modifier key matching logic to correctly handle keys like Shift, Control, Alt, and Meta when pressed individually or in combinations.

## [14.8.1] - 2026-05-05
### Changed
- **Token Resizer**: Updated for Foundry V14 compatibility. The tool now uses the V14 `tokenOverrides` framework via Active Effects instead of directly updating the token document dimensions.

## [14.7] - 2026-05-04
### Added
- **Auto-Open Damage Dialog for Saves**: Automatically opens the damage roll dialog when a Save-type activity that includes damage is used. (Automatically disabled if midi-qol is active).
- **Auto-Apply Status at 0 HP**: Automatically applies a configurable status condition (Unconscious/Dead) when tokens drop to 0 HP, and supports marking them defeated in the combat tracker.
- **Healing Roll Context Menu**: Adds Apply Damage / Apply Healing / Apply Temp HP right-click options to healing roll chat messages.
### Changed
- **Snap Templates to Grid Intersections**: Added the ability to hold the **Shift** key while dragging or placing a template to temporarily bypass grid snapping and place freely.
- **Legendary Action Placeholders**: Added a sub-setting (`↳ Show Placeholders to Players`) to control whether the placeholder turns are visible to players or only to the GM.

## [14.6] & [14.5] - 2026-04-27
### Added
- Added MIT `LICENSE`.
### Changed
- Various README documentation updates.

## [14.4] - 2026-04-27
### Added
- **Snap Templates to Grid Intersections**: Forces circle and square/cube spell templates to snap to grid intersections instead of cell centers during placement.

## [14.3] & [14.3.1] - 2026-04-12
### Added
- **Legendary Action Placeholders**: Inserts placeholder turns in the initiative tracker after each player character and friendly creature to help track legendary action usage.
- Added `.gitignore`.
### Removed
- Removed the experimental Item Delete Check feature.
- Removed `module.zip` from source tracking.

## [14.2] - 2026-03-23
### Added
- Added `lang/en.json`, `lang/ja.json`, and `lang/pl.json` base translation files.
- Added (experimental) Item Delete Check feature and templates.

## [14.1] & [14.1.1] - 2026-03-23
### Added
- **Blood Drop Bloodied Icon**: Replaces the default DnD5e "bloodied" condition icon with a red blood drop icon.
- **Sidebar Multi-line Names**: Allows long document names in the right sidebar to wrap onto multiple lines.
### Removed
- Removed unused `ja.json` and `pl.json` translation files.
- Removed item rarity colors feature.

## [13.0.x] - 2026-03-21
### Added
- Initial release of Nik's DnD5e Tweaks consolidating multiple quality-of-life tweaks into a single module.
- **Features included**:
  - Sync Browser Tab Title
  - Cursor Keyboard Hints
  - Actor Directory Disposition Dots
  - Auto-Rotate Prone Tokens
  - Token Resizer Tool
  - Auto-Clear Movement History
  - Prompt for Death Saves
  - Force Compendium Browser