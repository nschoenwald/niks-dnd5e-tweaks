## Combat Setup & Initiative

### Prompt / Auto-Roll Initiative
* **Prompt for Initiative**: Prompts players with initiative dialogs when added to combat (with whispered cards for offline players).
* **Auto-Roll Initiative**: Automatically rolls initiative immediately on combat join.

### Alert Initiative Swap
Supports the *Initiative Swap* of the 2024 *Alert* feat: after a creature with the feat rolls initiative, it can swap its initiative with a willing ally in the same combat.
* **Swap card**: Right after the roll, a card is whispered to the creature's owners and the GM, with a button for each ally to swap with. Allies who roll later are added while the card is open. Clicking a button swaps the two initiatives, and the card shows who swapped with whom. A GM must be connected.
* **When**: Until the first round has passed. A creature that joins and rolls in a later round has until the end of that round. Rolling again opens a new swap. The rules say "immediately after you roll", so agree at the table how long you allow it. The window also stays open when the initiative roll is changed afterwards.
* **Already acted**: The card marks allies who already had their turn this round, and says so when the creature itself did. After such a swap one creature can get a second turn and the other none.
* **Who**: Allies on the same side (player characters and player-owned creatures count as friendly, others by token disposition) who have rolled and aren't defeated. Neither creature may be Incapacitated, or have a condition that includes it (Paralyzed, Petrified, Stunned, Unconscious). Creatures that follow their summoner's initiative move along with the summoner and aren't offered themselves. Willingness isn't asked: agree on it at the table.
* **Turn order**: If it is the turn of one of the two, the other takes over that turn, so nobody else loses or repeats one. On the first turn of a combat, the new order decides who goes first.
* **Combat tracker**: Right-click the creature in the combat tracker and pick **Swap Initiative (Alert)** while the swap is possible, for example after the card was deleted.
* Only the 2024 feat counts (by its source rules, or by the world's rules when the feat has none): the 2014 *Alert* has no swap.

### Initiative Recovery
Features that give back uses when their owner rolls Initiative do so. Any roll counts: from the sheet, the combat tracker, *Roll All* / *Roll NPCs*, Auto-Roll Initiative, and rolling again. Swapping initiative with *Alert* or changing the roll in chat (Dice Rerolls, Retroactive Advantage) doesn't count again.
* **Automatic**: *Superior Inspiration* (2024: Bardic Inspiration back up to 2; 2014: 1 use when none are left), *Perfect Focus* (2024: Focus Points back up to 4 when 3 or fewer are left) / *Perfect Self* (2014: 4 Ki Points when none are left), Arcana Unleashed's *Ever-Ready Shot* (1 Arcane Shot use) and World of Warcraft's *Soul Shatter* (1 Soul Fragment when none are left).
* **Optional**: *Persistent Rage* (2024, when Rage uses are spent) and *Uncanny Metabolism* (when Focus Points are spent or Hit Points are missing), both once per Long Rest. Using one runs the feature's own activity, so its uses, the regained Rage or Focus Points and Uncanny Metabolism's healing roll work as when you use it from the sheet.
  * **Button in Chat** (default): The whispered card has a *Use* button for each. The owners and the GM can click it until the creature's Initiative changes (a reroll) or the combat ends; afterwards the card shows that it was used or is no longer available. Ignoring the button means not using the feature.
  * **Pop-up**: A dialog asks the owner right after the roll. *Perfect Focus* doesn't apply when Uncanny Metabolism is used. With the button, Perfect Focus is applied right away; using Uncanny Metabolism afterwards regains all Focus Points anyway.
  * Choose between them with the sub-setting **Optional Recovery Features**.
* **Who**: Runs for the first connected player who owns the creature, otherwise for the GM. A card whispered to the owners and the GM lists what was regained.
* Recognized by identifier, so it works in every language.

### Summon Initiative
Summons and companions that act with their summoner use the summoner's initiative and take their turn directly after them, whether they were summoned during combat or were already on the scene.
* **Who follows**: Items in the *Summons That Follow* list, recognized by identifier. It includes the Summon spells, Animate Objects, Find Steed, Giant Insect, Primal Companion, Steel Defender and the official magic items with this rule. Add homebrew summons there. Creatures with their own initiative, such as Find Familiar, are left alone.
* **No separate rolls**: These creatures can't roll from the tracker, their sheet, Roll All or Roll NPCs. The tracker shows a link icon until the summoner has rolled, and their initiative updates whenever the summoner's changes.
* **Shared Companion Turns**: Companions whose rules say they act *during* your turn (Primal Companion, Steel Defender, Vestige Companion, Reanimated Companion) share it. They appear under their summoner in the tracker, both tokens show the turn marker, one Next Turn moves past both, and the companion's start and end of turn effects happen with the summoner's. If the summoner is defeated, the companion gets its own turn. Add homebrew companions to *Companions That Share a Turn*. The Carolingian UI carousel highlights both cards.
* **Manual override**: A GM can type a different number in the tracker to release a creature. Resetting its initiative makes it follow again.
* **Tracker groups**: A summon only groups with other summons of the same summoner, so it stays right after them.
* **Not linked**: Creatures in a combatant group, and summons whose summoner can't be identified because several unlinked copies are in the combat, roll normally.

### Legendary Action Placeholders
Inserts placeholder turns in the initiative tracker so legendary actions can be tracked. A legendary creature can take a legendary action after another creature's turn, so when a combat starts with at least one legendary creature, a placeholder follows every creature after whose turn a legendary creature may act: with one legendary creature, every turn except its own; with several, every turn. Creatures that act together get one placeholder after the whole group instead of one each: members of the same combatant group in the tracker, and consecutive creatures with the same initiative count and token disposition (for example an adult dragon and three young dragons all at initiative 15). A creature counts as legendary if it has a Legendary Actions count, or if it has no such count (such as a player character) but has a feature whose activation is set to Legendary Action. For those features, remaining uses are read from their limited uses or what they consume; a feature without limited uses counts as always available. Placeholders after hidden creatures stay hidden from players, and so do placeholders where only hidden legendary creatures can act. They appear once those creatures are revealed. Also includes automatic tie-breaking, native Foundry core combat turn markers on the legendary creatures that can act during a placeholder turn and still have uses, and auto-skipping of placeholders where none of them has uses left or the creature before the placeholder is defeated.
* **Creatures added later**: When a creature joins a combat that has already started, the missing placeholders are added as well: after the other creatures' turns when a legendary creature joins, and after the newcomer's own turn once it has rolled initiative. Placeholders for creatures that already had their turn this round are added when the next round begins, so the current turn never moves. A placeholder deleted by hand also comes back then.
* **Creatures removed**: When removing creatures from the combat leaves several placeholders in a row, only the first stays. When the last legendary creature is removed, all placeholders are removed with it. A defeated legendary creature that is still in the combat keeps them; they are skipped instead.
* *Sub-settings*: **Placeholder Placement** (*After Every Creature's Turn*, or *After Opposing Creatures' Turns Only*: friendly legendary creatures only after hostile creatures and hostile ones only after friendly creatures, by token disposition; neutral and secret legendary creatures after every creature), **Auto-Skip When No Uses Left**, **Show to Players**, **Custom Icon**.

### Encounter Difficulty
Shows the GM how hard the encounter is, at the top of the combat tracker, by the XP budget of the 2024 *Dungeon Master's Guide*: **Low**, **Moderate** or **High Difficulty**, or **Beyond High Difficulty** when it costs more than the High budget. A bar shows how much of the High budget is used, with marks at the Low and Moderate budgets. Players don't see it.
* **Budget**: The XP per character of the 2024 rules, added up for the player characters in the combat by each one's own level. As long as no character has joined, the world's primary party is used.
* **Creatures**: The XP of all hostile NPCs in the combat, also defeated and hidden ones, so the difficulty doesn't drop during the fight. A creature in its lair counts with its lair XP. Summoned creatures don't count, and there is no multiplier for many creatures, as in the 2024 rules.
* **Details**: Hover it for the three budgets, the creatures with their XP and the characters with their levels. It also points out when there are more than two creatures per character, which the rules call riskier than the XP suggest.

## Hit Points, Death & Dying

### Auto-Apply Status at 0 HP
Configurable status overlays (Unconscious, Dead, None) and combat tracker actions (Mark Defeated, Remove from Combat) when dropping to 0 HP. Important NPCs fall unconscious and are never removed from combat. Dead and Unconscious replace each other: when a creature gets one, the other is removed, also when it is set by hand from the token HUD or by another module.

### Prompt for Death Saves
Automatically prompts the owning player with the death save dialog at the start of their turn when at 0 HP. If several players own the character, only one gets the dialog: the player whose character it is, otherwise one of the owners. Whispers a fallback card to the GM if no owner is online.

### Secret Death Saves
Death saving throws of player characters are always rolled as a **Blind GM Roll** or a **Private GM Roll**, however they are rolled: from the sheet, without the dialog, or from **Prompt for Death Saves**. The roll dialog has no Roll Mode choice for them.
* **Blind GM Roll** (default): Only the GM sees the roll and its result. The player sees neither, and their character sheet hides the successes and failures (also on Tidy5e sheets). The chat card doesn't say whether the character is stable or has died; the Dead status on the token still shows a death.
* **Private GM Roll**: The rolling player and the GM see the roll and its result; other players don't. The sheet shows the successes and failures as usual.
* **Stable**: A character stabilized by its third success keeps the three successes on its sheet instead of resetting them, so the GM sees at a glance that it is stable, and it isn't asked to roll again. Healing resets them as usual. When a stable character gains a failure (see [Damage at 0 Hit Points](#damage-at-0-hit-points)), the successes reset, as it is dying again.
* *Sub-settings*: **Death Save Roll Mode** (Blind or Private) and **Include NPCs**, which also covers the death saves of important NPCs.
* A player can't reroll a death save they can't see (e.g. with Heroic Inspiration) or change it to advantage or disadvantage; the GM still can, from the card.

### Damage at 0 Hit Points
Damage taken at 0 Hit Points counts as a failed death saving throw, and as two when it comes from a critical hit. The third failure kills. A chat note says what happened.
* **Massive Damage** (*sub-setting*, on by default): Damage that equals or exceeds the Hit Point maximum kills outright: at 0 Hit Points, or when that much damage is left over after dropping to 0.
* **Who**: player characters, and NPCs marked as important, which make death saves too. Other NPCs aren't affected.
* **Which damage**: only what gets through. Damage absorbed completely by Temporary Hit Points or an *Arcane Ward* adds no failure, and *Death Ward* and *Undead Fortitude* come first.
* **Works with** damage applied from the damage tray, the chat context menu, the Player Damage Prompt, the token HP bar and midi-qol. Critical hits are recognised from the damage roll (or midi-qol's workflow); typed numbers on the token HP bar never count as critical. Hit Points typed into the character sheet don't count as damage.
* **The note** is public for player characters and goes to the GM and the owners for NPCs. With [Secret Death Saves](#secret-death-saves) it goes only to those who may see that creature's death saves.
* Taking damage back by raising Hit Points above 0 resets the failures. If the creature stays at 0, correct them on its sheet.

### Death Bursts
When a creature that explodes on death dies (mephits, magmins, the Balor, Flaming Skeletons, Gas Spore Fungi and others), the GM gets a whispered card listing the creatures in the area. **Trigger** posts the feature's save card with the ticked creatures as its targets, so they can roll their saves and take the damage as usual. **Skip** closes the card.
* **When**: a normal NPC as soon as it drops to 0 Hit Points; player characters and important NPCs once they are Dead. Marking a creature Dead by hand counts too. A creature held at 1 Hit Point by *Undead Fortitude* or *Death Ward* hasn't died.
* **The list**: creatures within the feature's radius on the scene the GM is viewing, without dead ones. Walls aren't checked, so untick who has Total Cover. Hidden creatures start unticked, because the save card is public and shows its targets.
* **Recognized Features**: Death Burst and Death Throes from the official books, features whose English text says that the creature explodes when it dies, and homebrew features with the flag `flags.niks-dnd5e-tweaks.deathBurst` = `true`. See [Homebrew Flags](#homebrew-flags). The feature needs an activity with a saving throw or damage.
* Spirits that explode when their spell ends aren't covered.

### Undead Fortitude Automation
When damage would reduce a creature with **Undead Fortitude** (Zombies, Ogre Zombies and the like) to 0 HP, it rolls a Constitution saving throw with a DC of 5 + the damage taken. On a success it stays at 1 HP; on a failure it drops to 0 HP. Radiant damage and critical hits skip the save, and the GM gets a whispered note saying why.
* **While the save is rolled** the creature stays at 1 HP, so Dead status, defeated marks and other 0 HP automation only happen once the save has failed. Cancelling the roll dialog counts as a failure.
* **Works with** damage applied from the damage tray, the chat context menu, the token HP bar and midi-qol. Critical hits are recognised from the damage roll (or midi-qol's workflow); typed numbers on the token HP bar carry no damage type or critical hit, so they always allow the save.
* **Recognized Features**: Undead Fortitude from the 2014 and 2024 rules, and homebrew features with that name. Give any other actor the feature with an Active Effect or flag `flags.niks-dnd5e-tweaks.undeadFortitude` = `true`. See [Homebrew Flags](#homebrew-flags).
* *Sub-setting*: **Roll Without Dialog** (on by default). Turn it off to open the roll dialog and add bonuses first.

### Ability Score Drain
Effects that lower an ability score add up in one effect, such as a *Shadow*'s *Strength Drain* (2014) or *Draining Swipe* (2024). Pick the rolled amount in the effect tray of the chat card and apply it as usual: a second hit for 3 after a first for 2 leaves one effect "Strength -5 (Strength Drain)". D&D 5e on its own doesn't add up repeated hits with the same effect.
* **What combines**: Reductions of the same ability that end at the same time (e.g. on a Long Rest), also from different creatures. Each click on **Apply** counts, so apply every hit once. Deleting the effect ends the whole reduction.
* **Left alone**: Spells, effects with a duration in rounds, minutes or hours, and effects that do more than lower ability scores.
* **Not included**: The death of a creature whose score drops to 0, and rolling the amount.

### Damage Hooks
Rules that happen when damage is applied, each with its own setting. They work however the damage is applied: the damage tray, the chat card's right-click menu, the **Player Damage Prompt** and midi-qol.
* **Hit Point Maximum Reduction**: Damage from *Life Drain* (Wight, Wraith, Specter), the *Vampire*'s and *Vampire Spawn*'s Bite, the *Clay Golem*'s Slam, *Harm* and the other attacks and spells that lower the target's Hit Point maximum "by an amount equal to the damage taken" lowers it with an Active Effect on the creature, named after its source ("HP Max. -7 (Life Drain)"). The effect ends on a Long Rest; delete it to end the reduction earlier, e.g. for *Greater Restoration*. Further drains add up in the same effect, also from other creatures and attacks ("HP Max. -15 (Life Drain, Bite)"). Current Hit Points drop to the new maximum with the damage. Only the damage type the rule names counts where it names one (the Vampire's Bite drains by its Necrotic damage, after resistances). Rules that only apply on a failed save skip creatures that succeeded, and attacks that missed do nothing. *Harm* can't lower the maximum below 1.
* **Lifesteal**: When damage from *Vampiric Touch* (half the Necrotic damage), the Vampire's Bite, *Enervation*, Psychic Drain, Life-Draining Root or a similar attack or spell is applied, the attacker gets a healing roll for the amount. Where the rules give Temporary Hit Points instead (*Sword of Life Stealing* on a 20, the *Lizardfolk Sovereign*'s Bite), the roll is for Temporary Hit Points. Constructs and Undead are skipped where the rules say so.
* **Retaliation Damage**: When a melee attack hits a creature protected by *Armor of Agathys* while it still has the spell's Temporary Hit Points, the protected creature gets a roll of 5 Cold damage per slot level against the attacker. *Fire Shield* gives a roll of 2d8 Fire (Warm Shield) or Cold (Chill Shield) damage against an attacker within 5 feet. Applying the same attack's damage again doesn't ask twice. *Armor of Agathys* is noticed when its Temporary Hit Points are applied from the spell's card, and ends when they are gone.
* **The Rolls**: Lifesteal healing and retaliation damage are posted as D&D 5e healing or damage cards that target the creature gaining the healing or taking the damage, and are applied from the card's tray like any other roll, unless the setting below applies them. *Sub-setting* **Lifesteal and Retaliation Rolls**: by default the roller (the attacker for Lifesteal, the protected creature for retaliation) gets a whispered card with a **Roll** button that opens the roll dialog. The GM can switch to rolling automatically, or to rolling and applying automatically (the roll card is then applied to its creature right away, and its tray starts collapsed; a player's client asks the GM when it doesn't own the creature). The Hit Point maximum reduction is reported on a whispered card.
* **Effects That End on Damage**: When a creature takes damage, effects that end then are removed: *Sleep*, *Hypnotic Pattern*, *Catnap*, *Friends*, *Sequester*, Sleep Breath, Sleep Gaze, Fey Melody and similar. Poisons and abilities that only knock a creature out (*Drow Poison*, *Oil of Taggit*, *Essence of Ether*, the Pseudodragon's Sting, *Symbol*'s Sleep glyph, *Eyebite*'s Asleep) remove just the Unconscious condition. Any loss of Hit Points counts, also from the sheet or the token bar. Saves that a creature repeats when it takes damage (*Tasha's Hideous Laughter*, the *Dominate* spells) are part of [Repeat Saves at End of Turn](#repeat-saves-at-end-of-turn).
* **Recognized**: The official spells and abilities by their identifier, and others by the English wording of their description; content in other languages is recognized by identifier only. Homebrew: give an item the flag `flags.niks-dnd5e-tweaks.maxHpDrain` (`true`, or a damage type) or `flags.niks-dnd5e-tweaks.lifesteal` (`{ "type": "necrotic", "half": true, "temp": false }`), an effect the flag `flags.niks-dnd5e-tweaks.retaliation` (`{ "formula": "2d8", "type": "fire", "range": 5 }`) or `flags.niks-dnd5e-tweaks.endOnDamage` (`"end"` or `"wake"`). See [Homebrew Flags](#homebrew-flags).
* **Not Included**: Blocked healing (*Chill Touch* and the like), *Aid*, *Warding Bond* and damage absorption (the golems).

## Short & Long Rests

### Hit Point Die Bonuses
Hit Point Die rolls follow the items and traits that change them, wherever the die is rolled (the Short Rest dialog, the sheet or automatic spending).
* **Periapt of Wound Closure** (equipped, and attuned) and **Blessing of Wound Closure**: the Hit Points regained from the die are doubled, Constitution modifier included.
* **Durable** (2014 version): a Hit Point Die restores at least twice the Constitution modifier (minimum 2). The 2024 Durable has no such minimum; its Speedy Recovery is an activity of the feat.
* **Black Blood Healing** (Verdan): a 1 or 2 on the die is rerolled once.
* **Special Traits**: Characters get a *Hit Point Dice* section in their Special Traits with **Hit Point Die Bonus** (a number or formula, e.g. `1d4 + 2`), **Hit Point Die Advantage** and **Maximize Hit Point Dice**. They are flags (`flags.dnd5e.hitDieBonus`, `flags.dnd5e.hitDieAdvantage`, `flags.dnd5e.hitDieMaximize`), so Active Effects can set them too. Values set with Rest Recovery for 5E keep working.
* The 2024 minimum of 1 Hit Point per die stays as D&D 5e has it. If another module already changed the Hit Point Die formula, only the bonus, Durable and the doubling are added.
* **Recognized** by identifier (`periapt-of-wound-closure`, `blessing-of-wound-closure`, `durable`, `black-blood-healing`), or by the English name for items without one.
* Changing the setting reloads the page.

### Song of Rest & Chef
A creature that spends Hit Point Dice during a Short Rest regains extra Hit Points at the end of the rest:
* **Song of Rest** (Bard, 2014 rules): the bard's Song of Rest die (1d6 to 1d12 by level, from 2nd level). With several bards, the largest die counts.
* **Chef** (2014 and 2024): 1d8, if the chef has Cook's Utensils.
* **Who helps**: conscious members of the primary party (or, without one, the player characters), including the resting creature itself. Each bonus applies once per rest. Hearing the performance, eating the food and the chef's limit of 4 + Proficiency Bonus creatures are left to the table.
* The dice are rolled with the rest, the healing is saved with it (up to the Hit Point maximum), and the rest's chat card shows the rolls with a line per bonus saying how many Hit Points it added.
* **Recognized** by identifier (`song-of-rest`, `chef`, `cooks-utensils`), or by the English name for items without one.

### Arcane Recovery & Natural Recovery
The Short Rest dialog of a wizard with **Arcane Recovery**, or a Circle of the Land druid with **Natural Recovery**, lists the character's expended spell slots of levels 1 to 5 when the feature has a use left.
* Tick the slots to recover. Their combined level can't go over the feature's limit (half the Wizard or Druid level, rounded up; an attuned **Arcane Grimoire** adds 1 to Arcane Recovery). The count is shown above the slots.
* When the rest ends, the slots are recovered and the feature's use is spent (for the 2024 Natural Recovery, the use of its *Recover Spell Slots* activity). The rest's chat card lists the recovered slots.
* A character with both features (a wizard and druid multiclass) gets a list for each.
* Ticking nothing leaves the slots and the use alone, so the feature can still be used from the sheet.
* **Recognized** by identifier (`arcane-recovery`, `natural-recovery`), or by the English name for items without one.

### Resourceful
Characters with **Resourceful** (2024 Human) gain Heroic Inspiration when they finish a Long Rest, unless they already have it. The rest's chat card says so. Recognized by the identifier `resourceful` or the English name.

## Encounter End

### Combat Experience Tracker
Tallies hostile NPC XP at the end of combat with a one-click button for the GM to distribute experience evenly among players.

### Ammunition Recovery
Counts the ammunition each player character spends during a combat. When the combat ends, a card whispered to the character's owners lists it with a **Recover Half** button that adds half of each kind back (rounded down), as the *Ammunition* property allows after a fight.
* **Counted**: Attacks with an Ammunition item while the creature is in a started combat. Thrown weapons, returning ammunition and attacks outside combat don't count.
* **Ran out**: When dnd5e deletes a stack that ran out, the button creates it again with the recovered amount.
* **Once**: The button works once per card, for the character's owners. NPCs get no card.

## Summons, Companions & Leveling

### Companion Level Sync
D&D 5e works out a summoned companion's bonuses (from the summoner's level, ability modifier and proficiency) only when it is summoned. A Beast Master's **Primal Companion** kept its old AC, hit points and attack bonus after the Ranger levelled up, until it was summoned again. This tweak updates the companion straight away.
* **When**: after a level-up (or a class level changed by hand), a class added or removed, or a change to the summoner's ability scores.
* **What updates**: everything the summon activity adds that depends on the summoner: bonus AC, bonus hit points and Hit Dice, matched proficiency bonus, matched attack bonus and save DC, and bonus damage or healing. A notification says which companion was updated.
* **Damage stays**: current hit points move by as much as maximum hit points, so a companion at 12 / 20 HP becomes 17 / 25. A companion at 0 HP stays at 0.
* **Which companions**: those summoned by a feature's D&D 5e Summon activity that keep one actor between summons (linked actors), such as the Player's Handbook Primal Companions. One-off copies (unlinked tokens) aren't changed.
* **Spells aren't changed**: summons from spells such as *Find Steed* scale with the level the spell was cast at, which only the cast knows.
* **Left as they are**: temporary hit points, the size and creature type picked when summoning, bonuses that roll dice, and bonus AC on companions with a flat AC value. Summon the companion again to update those.
* **Permissions**: the update is made by the player or GM whose change triggered it, and only for companions they own.

### Level Change Resources
D&D 5e left new spell slots expended after a level-up, so a caster at 3 / 3 became 3 / 4 and a new character had no slots until a Long Rest. The 2024 DMG says a character leveling up outside a Long Rest gains the new slots and HP without regaining what was already expended. This tweak applies that to every level change.
* **Gaining levels**: new spell slots and Pact Magic slots are ready to use. Expended slots stay expended, so 1 / 3 becomes 2 / 4.
* **Hit points**: current HP rises by as much as maximum HP, including retroactive gains from Constitution and Tough. Damage taken stays.
* **Losing levels**: spent slots, Hit Dice and limited uses are removed first, so 3 / 5 becomes 3 / 4. Damage taken stays, and a conscious character never drops to 0 HP from losing a level.
* **Temporary slots** above the maximum are kept. Slot counts changed by hand aren't touched.
* **When**: the level-up window, a class level changed directly, and classes or subclasses added or removed, including with advancements disabled.

### Summon at Full HP
Companions that keep one actor between summons (linked actors, such as the Player's Handbook Primal Companions and Otherworldly Steeds) used to arrive with whatever hit points that actor had. A Primal Companion's first summon showed 5 / 20 HP, because D&D 5e raised its maximum but not its current hit points, and a companion summoned again kept the damage from last time. Now every summon arrives at full hit points, including the HP its summon adds.
* **Fresh creature**: Dead and Unconscious are removed too. Temporary hit points from the summon are kept.
* **Every summon counts**: summoning a damaged companion again restores it, since the rules treat each summon (or casting) as a new creature.
* **One-off copies** (unlinked tokens) already arrived at full HP and aren't affected.
