## Chat Log

### Chat Card Styling Improvements
Modernizes DnD5e chat cards to make actions and roll results readable at a glance:
* **Color-Coded Action Buttons**: Enlarges card buttons with clear labels and colors: Royal Violet for Attack, Flame Orange for Damage, Cobalt Blue for Saves, Warm Bronze for Checks, Forest Green for Healing, Azure Blue for Temp HP, Jade for Transform, Orchid for Summon, Indigo for Teleport, Cyan for Use, and Ruby for Templates. Buttons are labelled with D&D 5e's own words (**Attack**, **Damage**, **Roll**, **Area**, …); those labels come from the system and follow your Foundry language. Save buttons add the ability (see Saving Throw Shorthand).
* **Enlarged Targeted / Selected Button**: Expands the target mode toggle button in usage cards and damage/effects trays into an easy-to-click, full-height button displaying both icon and dynamic label (**Targeted** / **Selected**), paired with clean, vertically stacked target pills. Target names and damage values always stay on one line: with a larger core **Font Size** or a narrow chat popout, the button stacks its icon above the label to make room, and names that still don't fit end in "…".
* **Prominent Apply Buttons**: The **Apply** buttons in damage and effects trays are taller, bolder, color-coded (Crimson for damage, Green for healing, Blue for temp HP, Gold for effects, matching the roll results) and say what they do: **Apply Damage**, **Apply Healing**, **Apply Temp HP** or **Apply Effect**. When every target would get exactly the same amount (no resistances, vulnerabilities or different multipliers), the amount is shown too, e.g. **Apply 17 Damage** or **Apply 6 Temp HP**. The tray's bottom spacing is trimmed, so cards barely grow.
* **Multi-Die d20 Indicators**: Displays all individual dice rolled on advantage or disadvantage side-by-side (bold kept die, dimmed discarded die) with collision avoidance. The number is centered in each die and switches between black and white so it stays readable on light, dark, critical (green) and fumble (red) dice.
* **Roll Result Labels**: Roll totals say what was rolled: **ATTACK 17**, **DAMAGE 9**, **SAVE**, **CHECK**, **HEAL**, **TEMP**, **HD** (Hit Dice), **CHARGE** (monster recharge), **INIT**, **DEATH** and **CONC**.
* **Saving Throw Shorthand**: Automatically labels saving throw action buttons and roll cards with their ability shorthand and the save DC (e.g. **DC 15 CON Save**) instead of generic Save labels whenever Chat Card Styling Improvements is active. Players only see the DC when D&D 5e's *Challenge Visibility* setting allows it; otherwise the button reads **CON Save**.
* **Themed Message Badges**: Prominent pill badges for Whispers (🔒), Private Rolls (🔒), Blind Rolls (👁), and Emotes (✦).
* **midi-qol Cards**: midi-qol's merged card gets the same treatment where it uses D&D 5e's markup (save buttons, target buttons, Apply buttons). Its own Attack, Damage and Apply Effects buttons are color-coded to match.

<img width="295" height="581" alt="image" src="https://github.com/user-attachments/assets/9dc57592-74e8-428f-b6aa-cc4d6cfde6ac" />

### Detailed Roll Breakdown Overlay
Transforms the native DnD5e roll breakdown popover (opened by clicking on the roll total button on chat cards) into a comprehensive, readable breakdown showing the base die and the origin of every bonus or penalty:
* **All Roll Types**: Fully supports attacks, checks, saves, damage cards, and regular dice rolls (which collapse into the chat card's roll accordion until clicked).
* **Long Rolls**: Rolls with many dice wrap onto several lines inside the popover.
* **Theme Aware**: Text and borders follow the light/dark theme of the chat card automatically, for any combination of Interface, App and Chat theme settings.
* **midi-qol Cards**: Also shown when you click the attack or damage total on midi-qol's combined card, keeping midi-qol's notes on where advantage or a bonus came from. The roll formula on midi-qol's card uses the same short labels (`3[STR] + 3[PB] + 1[MGC]` instead of `3[Strength] + 3[Proficiency] + 1[Magical Bonus]`). Rolls midi-qol hides from players stay hidden.
* **Damage Cards Breakdown & Consolidation**: Consolidates damage rolls of the same damage type (e.g. base weapon damage, *Vicious* dice, and *Great Weapon Master*) into a single unified section per damage type, displaying damage type badges with icons, subtotals, and grand total. Typed bonus damage from active effects (e.g. Paladin 2024 *Radiant Strikes*, *Divine Favor*, *Improved Divine Smite*) gets dedicated damage type sections with their own icons, subtotals, and effect names, rather than lumping them into the weapon's base damage type.
* **Intuitive Sorting Order**:
  * **Dice at the Top**: All rolled dice are placed at the top of the breakdown, starting with base weapon damage (or base d20 on checks/saves/attacks) followed by additional dice (e.g. *Vicious*, *Bless*).
  * **Modifiers Below**: Modifiers appear below the dice, beginning with ability modifiers (`STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`) at the top, followed by all other bonuses and penalties sorted alphabetically by modifier name (e.g. `GWM`, `MGC`, `PB`, `Rage`).
* **Source Identification**: Clearly shows where modifiers originate using clean shorthands instead of empty blank spaces (e.g. `+3 (STR)`, `+2 (PB)`, `+1 (MGC)`, `+1d4 [ 3 ] (Bless)`, `-2 (Exhaustion 1)`).
* **Exact Bonus Sources**: D&D 5e adds the bonuses from Active Effects and from the character sheet's bonus fields into one number. The breakdown takes that number apart again and names each piece after the effect it came from (`+1d4 (Bless)`, `+1 (Cloak of Protection)`, `+2 (Attack Bonus)` for a bonus typed on the sheet). The same goes for damage bonus rules and the sheet's damage bonuses. Only when the pieces don't add up exactly does it fall back to a best guess.
* **Why Advantage or Disadvantage**: A note under d20 rolls names the reasons: effects that grant advantage or disadvantage, a mode set on the character sheet, and this module's own automation (*Pack Tactics*, *Reckless Attack*, *Prone (target)*, *Long range* and the other condition and mark rules). When both apply and cancel out, the note says so.
* **Minimum and Maximum**: Rolls with a minimum or maximum (*Reliable Talent*, effects with a minimum or maximum roll, sheet settings) show it with its source. *Halfling Lucky* is noted when it rerolled a 1, *Elven Accuracy* when it added a third die.
* **Feature Names**: Scale values such as *Sneak Attack*, *Rage Damage* or *Martial Arts* are labelled with the name their class gives them. Initiative rolls label the *Alert* bonus and the Dexterity tiebreaker.
* **Your Language**: The breakdown's own labels (`PB`, `Situational`, `Half Cover`, `Exhaustion 2`, ability abbreviations, `Total`) appear in the language of whoever looks at it, older rolls included. Effect and item names stay as they are named in the world.
* **Base Die & Right-Oriented Dice**: Displays the base die (e.g. `d20`, `2d6`) with dice results aligned to the right, critical/fumble color accents, and addition formulas for multi-dice rolls (e.g. `[1] + [1] = 2`).
* **Feature & Die Flavor Labels**: Preserves and displays custom bracketed die flavors (such as `[Vicious]` on `2d6[Vicious]`) directly on the die row alongside its denomination.
* **Bonus Dice**: Formats bonus dice (like *Bless*, *Guidance*, *Bardic Inspiration*) with their formula, rolled result, and originating spell/effect name.
* **Multiplicative Modifiers & Formulas**: Accurately handles rolls containing multiplication or division (e.g. Expertise `@prof * 2`, half proficiency `@prof / 2`, multiplied damage dice `1d8 * 2`, or manual bonuses `2 * 2`), evaluating final totals correctly and displaying calculation formula badges (e.g. `[2 × 2]`) and multiplier steps (e.g. `[ 5 ] × 2 = 10`).
* **Exploding & Irregular Dice Modifiers**: Seamlessly handles rolls with complex dice term modifiers (e.g. *Sorcerous Burst* exploding dice `1d8x@mod=8`, keep/drop dice, rerolls, or target thresholds) without formula corruption or syntax errors during roll dialog configuration.
* **Automated Conditions 5e (AC5e) Integration**: Seamlessly parses and attributes bonus damage generated by AC5e active effects and opt-in damage checkboxes, ensuring multi-part or synthetic damage rolls (such as dynamic elemental damage or rider effects) display their true effect names rather than misattributing fighting styles or weapon bonuses.
* **Rule-Aware Attribution**: D&D 5e bonus rules (Active Effect changes of type *Bonus* with keys `damage` or `healing`) are only credited on matching rolls and when their conditions pass, so e.g. a cantrip-only *Potent Spellcasting* bonus is never shown on a healing spell's Wisdom modifier.
* **Condition Reductions**: Color-codes penalties such as Exhaustion or *Bane*.
* **Two-Tier Architecture**: Proactively annotates roll formulas at roll creation and retroactively deduces sources for rolls already in chat history. Breakdowns for older messages are built on demand when you hover or open them, so scrolling back through chat history stays fast.
* **Theme Harmony**: High contrast text styling across parchment chat logs, Carolingian UI, and dark Foundry themes.
* **Vibrant Damage Type Icons**: Renders damage type icons with dedicated accent colors matching Nik's Action HUD (e.g. Slashing in red, Fire in orange-red, Cold in light blue, Radiant in gold) using CSS masking and subtle drop-shadows, ensuring clear visibility against parchment, white, or dark overlay backgrounds.
* **Sidebar & Viewport Responsive**: Accurately anchors popovers to the roll trigger and expands inward/leftward to respect sidebar boundaries and scrollbars, preventing breakdown content and totals from overflowing or cutting off on high-resolution displays or narrow panels.

### Auto-Collapse Hostile / Unowned Damage & Healing Trays
* **For GM**: Auto-collapses the interactive damage/healing application tray on hostile monster attacks and abilities when every target is a player character whose player is connected (delegating application to players). The same goes for healing and temporary HP rolls, whoever rolled them (a cleric's *Mass Cure Wounds* on the party). With an allied NPC among the targets, or a player offline, the tray stays open.
* **Effect Trays for GM**: When D&D 5e's *Allow Players to Apply Effects* is on, each player sees the effect tray of a card that targets their token and applies the effects themselves. The GM's effect tray then collapses when every target belongs to a connected player, whoever used the ability (a monster's *Hold Person* on the party, a player's *Bless* on their friends). Players need nothing extra: D&D 5e only shows them the effect tray when they own one of the targets.
* **For Players**: Auto-collapses trays when none of the targeted tokens are owned by the active player (such as damage rolls targeting enemy NPCs), removing un-actionable clutter.
* **Healing & Temporary HP Mistarget Recovery**: When a player rolls healing or temporary HP while accidentally still targeting an enemy NPC from previous combat actions, the tray isn't collapsed (it opens or stays closed as D&D 5e's *Auto-collapse chat trays* setting decides) and its targeting mode starts on **Selected** tokens, allowing players to immediately select their token or ally and apply healing without manual tray tweaking.
* A collapsed tray can always be opened again; the card keeps that choice. Changing one of these settings, or D&D 5e's *Allow Players to Apply Damage*, re-evaluates the existing cards.

### Aggregate Short Rest Hit Dice Rolls
Fixes chat log spam during short rests when characters roll multiple hit dice:
* **Single Aggregated Chat Card**: Catches all hit dice rolled across the rest session (both manual clicks and "Auto Spend Hit Dice") and summarizes them into a single consolidated roll line (e.g. `HD 81` for `8d8 + 40`). All individual dice rolls, term modifiers, and formulas are preserved inside the collapsible roll breakdown tooltip, eliminating chat log clutter without losing any information.
* **Targeted 3D Dice (Dice So Nice)**: When rolling hit dice in the dialog, 3D dice animate in real-time only on the active player's screen, preserving tactile rolling satisfaction without cluttering other players' views or re-animating all dice at the end.
* **Consolidated Tiny Changelogs**: When `niks-tiny-changelogs` is active, suppresses individual per-roll messages and outputs exactly two consolidated entries: one for total Hit Dice expended and one for total HP gained.
* **Anti-Cheat & Save-Scumming Prevention**: Hit dice and HP changes are committed to the database immediately on every roll. Closing or canceling the short rest dialog after rolling dice immediately posts the aggregated card and changelogs for the dice rolled, preventing roll-fishing or re-rolling bad outcomes.
* **One Roll at a Time**: A click on the roll button while a Hit Point Die is still being rolled is ignored, so quick clicks can't roll more dice than the character has or lose Hit Point and Hit Dice updates.

## Sheets & Items

### Item Sheet Attunement Tag
Adds a prominent **Attunement Required** or **No Attunement Required** badge to magic item sheets and rich item tooltips.
* **Direct Toggle**: Clicking an attunement badge on an owned item directly toggles its attuned state without opening tabs.
* **Concealment Friendly**: Fully respects unidentified item concealment from players.
* *Sub-settings*: **Tag Placement** (Header & Description Pills, Header Badge Only, Description Pills Only, Header Subtitle Only), **Show in Item Tooltips**.

<img width="494" height="762" alt="image" src="https://github.com/user-attachments/assets/9b0bf9fa-1d2d-4da4-9f7e-bf08eb08d63e" />

### Item / Spell / Feature Add: Choice Dialog
Clicking the `+` button on character sheets (Items, Spells, or Features) presents a choice between creating an empty item or opening the Compendium Browser.
* **Smart Filtering**: Automatically pre-filters the browser by class/subclass and spell level (including Eldritch Knight, Arcane Trickster, and Mystic Arts), feats for features, and physical items for inventory.
* **Bypass Shortcut**: Hold <kbd>Shift</kbd> while clicking `+` to skip the dialog and create directly.

<img width="448" height="156" alt="image" src="https://github.com/user-attachments/assets/0e6ddd89-f26a-4254-a740-aa97595ca6b0" />

### Dragging Items Between Actors
Dragging an inventory item from one actor's sheet to another (for example from a player character to the party group, or onto a group member) now **moves** it instead of leaving a copy behind. Choose between:
* **Always Move** (default)
* **Move, but Copy from NPCs**: loot from NPCs without removing it from their stat blocks.
* **Always Copy**: the D&D 5e default.

When you move a stack of more than one item (e.g. 20 arrows), a dialog asks how many to move. The rest stays with the original actor.

This also applies to containers: dropping onto a container on another actor's sheet, or into another actor's open container window (e.g. the party's Bag of Holding), moves the item into it. Moving a container moves everything inside it.

Also works with Tidy 5e Sheets. There, expand a container in the inventory or open its window to drop items into it; dropping onto a collapsed container adds the item to the inventory instead.

Hold <kbd>Shift</kbd> to force a move or <kbd>Ctrl</kbd> to force a copy (D&D 5e's *Force Move/Copy when Dragging* keybindings). Items are copied whenever a move isn't allowed: when you can't remove items from the original actor, when the item comes from the sidebar or a compendium, or for spells, features and classes.

### World Language Filter
Limits the languages players can pick to the ones that exist in your world. Applies to the actor's **Languages** dialog and to species, background and class advancements such as "choose one Standard language" or "choose any language".
* **Filter Mode**: **Hide Listed Languages** (default), or **Offer Only Listed Languages**.
* **Languages**: opens a list of your world's languages (including ones other modules add), grouped into Standard and Rare, with dialects under their language. Click a language to pick it: in hide mode the eye closes, in "offer only" mode it gets a checkmark. *All Standard Languages* / *All Rare Languages* pick a whole group, and picking a language with dialects (*Primordial*) covers its dialects. Nothing picked filters nothing. The picker needs Nik's Foundry Tweaks 14.7.0; with an older version you type language names or keys (e.g. *Abyssal*, *exotic*, *primordial*) into a list instead.

Nothing is removed from actors: languages a character already knows stay in their dialog, monsters keep the languages in their statblocks, and a language that an advancement grants directly (e.g. a species that grants Elvish) is still granted. Custom languages typed into the *Special* field are not affected. Disabled by default.

### Unlink Compendium Source
An actor or item imported from a compendium remembers where it came from. D&D 5e shows this as **Original Source** in the **Configure Source** dialog. It is only a record of origin: changes to your copy never reach the compendium, and the compendium never updates your copy. This tweak adds an unlink button (chain with a slash) next to the Original Source link, e.g. for an NPC you reworked so much that the link is misleading. It asks before removing the link and saves the dialog's other fields at the same time.

* The book shown is kept: if the **Book** field was empty and filled in from the compendium, that book is written into it.
* On an actor, the items keep their own links.
* On an item, D&D 5e no longer treats it as the compendium item: a spell loses its spell lists, and advancements and enchantments that look for the original don't find it.
* If the compendium entry no longer exists (e.g. a removed module), D&D 5e hides the row. The tweak shows it, struck through, with the button, so stale links can be removed too.

Only users who can edit the actor or item see the button. There is no button to restore a link. Enabled by default.

### Official Spell Scroll Image
When the official **Dungeon Master's Guide (2024)** module is installed, newly created spell scrolls use its spell scroll art instead of D&D 5e's scroll icons. This covers every way D&D 5e turns a spell into a scroll: dropping a spell on an inventory or into a container, and **Create Scroll** in the context menus.

The module only has to be installed, it doesn't need to be enabled in the world. Without it, nothing changes. Scrolls that already exist keep their image, and so do scrolls that a macro or another module creates with an image of its own. Enabled by default.

### Spell Slots Expend Left to Right
On the D&D 5e character and NPC sheets, expended spell slots fill up from the left, so the slot you click is the slot you spend. Clicking the 1st slot expends just that slot, clicking the 3rd expends slots 1 to 3, and clicking the right-most expended slot gives it back. Tooltips match: available slots read "1st spell slot", "2nd spell slot" … by position, expended ones "Expended Spell Slot". D&D 5e itself expends from the right, so clicking the 1st slot there expends all the others. Temporary slots (above the maximum) stay on the right and work as in D&D 5e. Tidy 5e Sheets draws its own slots and isn't affected. Players can turn it on or off for themselves.

### Hidden Column Indicator
When a D&D 5e sheet is too narrow, its item lists (inventory, spells, features) drop columns such as Weight, Price, Range or Uses without any hint. With this feature:

* **Badge**: the section header shows a small badge (<i class="fa-solid fa-eye-slash"></i> +2) with the number of hidden columns. Hovering it names them. Columns that are empty for every item in the section (e.g. Price when nothing has a price) don't count.
* **Click to widen**: clicking the badge widens the sheet just enough to show all columns of that section. If the screen isn't wide enough, the sheet grows as far as it can and a notice says so.
* **Tooltip values**: hovering an item or activity name lists its hidden values below the usual item tooltip, e.g. *Weight 3 · Price 50 Gold*.

Tidy 5e Sheets lays out its own lists and isn't affected. Players can turn it on or off for themselves.

### NPC Hit Point Scaling Buttons
Adds `+` and `-` buttons to the NPC Hit Points configuration dialog to quickly scale hit dice up or down, automatically recalculating average maximum HP and health formulas. Hold <kbd>Shift</kbd> to scale by 5.

### NPC Spellcasting Builder
Building a 2024-style *Spellcasting* feature for an NPC by hand means one Cast activity per spell, uses per day on each, and a description that matches. The builder does all of it. Open it from the header menu (<i class="fa-solid fa-ellipsis-vertical"></i>) of an NPC sheet, or of an existing Spellcasting feature's sheet to edit that one.

* **Spells by frequency**: *At Will*, *3/Day Each*, *2/Day Each* and *1/Day Each*. Drop spells (or a folder of spells) onto a group, or click **Add** to pick them in the Compendium Browser. Drag a spell to another group, or change it in the row, to move it.
* **Per spell**: cast a leveled spell at a higher level (written as "level 4 version"), and add a note such as *included in AC* or *self only*.
* **Spellcasting ability**, the components the creature doesn't need (*requiring no Material components* …), and whether the text shows the spell save DC and the spell attack bonus. Both are live lookups, so they follow the NPC's stats. The ability is also set as the NPC's spellcasting ability.
* **Live preview** of the description, with the NPC's actual numbers.

Saving creates the feature exactly as the 2025 Monster Manual does: one Cast activity per spell, *X/Day* spells with their own uses that recover daily, the spells listed in the NPC's spellbook, and the description in the book's format. Editing an existing feature (also official monsters from the Monster Manual) keeps the spells' used uses and any other activities of the feature, but rebuilds its description, so make manual text changes after the last edit in the builder. The text is written in the game's language (English or German).

### Automation Section
Shows which of this module's automations an item, feature, spell or effect gets, and gives them to your homebrew. It is a section on the *Details* tab of item and effect sheets. For GMs.

* **What was recognized**: a dashed box for each automation that applies on its own, with the reason: the identifier, the English name, the English wording of the description, a list in the settings, or the item an effect comes from. If nothing shows up for a changed copy of an official item, its identifier is usually missing.
* **Add automation…**: pick one from the list and set its options. A line below them shows what it does with your values. No keys, macros or console needed. The list only offers what fits the kind of item.
* **Customize**: makes the values of a recognized automation your own, e.g. more darts for *Magic Missile*. The trash button brings the recognized ones back.
* **Projectiles for homebrew spells**: choose whether each projectile makes an attack roll or hits without one, what it is called, how many there are, whether there are more with a higher spell slot (or at character levels 5, 11 and 17 for cantrips), and whether each needs a different target. The spell then works like *Scorching Ray* or *Magic Missile* in [Projectile Targeting](#projectile-targeting). It needs an activity with an attack roll or damage.
* **Traits of the creature**, such as Evasion or Pack Tactics, apply to whoever has the item. The section creates an effect for them on the item's *Effects* tab. On equipment, they count while it is equipped, and attuned if it needs that.
* **Warnings**: the section says when something keeps an automation from working: its feature is switched off (with a button to its setting), another module takes over, or the item lacks a fitting activity or charges.

On locked sheets and in locked compendiums, the section only shows what applies. Turning this feature off hides the section; automations you set keep working. They are stored as [Homebrew Flags](#homebrew-flags).

### Spell List Manager
Puts custom spells on the spell lists of classes, subclasses, species and backgrounds, so they show up in the Compendium Browser's spell list filter and in features that let players choose from a list. No journal editing, and changes apply for everyone without a reload. For GMs.

* **On the spell's sheet**: the *Details* tab has a **Spell Lists** section that shows the lists the spell is on. Add it to a list or remove it again. Lists from rulebooks and other modules have a lock and can't be changed here.
* **Many spells at once**: the **Spell List Manager** shows all spells of a compendium in a table with one column per class. Click the cells, then save. Open it with the **Spell Lists** button in the Items sidebar, from the context menu of a spell compendium, or with the **Open** button next to this feature in the settings dashboard. You can search, and show only spells that are on no list.
* **Match other versions**: when your spell is a changed version of an official one (same identifier), the lists of the official spell are suggested. Add them for one spell, or for all shown spells at once.
* **New lists**: **New list…** creates a list for a homebrew class or subclass. Its identifier must match the identifier of the class.
* **Warnings**: the section says when something keeps the spell from working, e.g. a link to another spell or an identifier that another spell uses too, and offers the fix where there is one.
* **Check Lists**: finds entries whose spell no longer exists, suggests a replacement and cleans up the rest.

**Spells in the Items sidebar can't be on spell lists**, because the Compendium Browser only shows compendium spells. **Move to compendium…** copies them into a compendium of your choice. If you wish, it deletes the originals afterwards.

The lists are normal spell list pages in a journal. By default, the module creates the journal *Custom Spell Lists* in your world. If you already have your own spell list pages, also in an unlocked compendium, add them in the **List Pages** tab, and choose there which journal new lists go into. Pages in the compendium of a module are overwritten when that module is updated, so only use them if it is your own module.

Turning the feature off takes the lists managed here out of the game. The journal pages stay, and the lists return when you turn it on again.

## Roll Dialogs

### Roll Mode Highlight
Persistently highlights the recommended button in roll dialogs: Advantage, Normal or Disadvantage in d20 roll dialogs (attacks, ability checks, saving throws, skills, tools), based on system conditions and features, and Critical or Normal in damage dialogs (Critical after a critical hit). The highlight stays when you interact with other fields of the dialog. When a d20 roll's modes conflict, no button is highlighted.
* *Sub-settings*: **Highlight Style** (Glow, Border, Badge, Fill), **Highlight Color** (default gold `#c9a227`).

## General Interface

### Blood Drop Bloodied Icon
Replaces the D&D 5e **Bloodied** condition icon with a red blood drop, so bloodied tokens are easier to spot. Takes effect after reloading.

### Cursor Keyboard Hints
Displays subtle floating modifier icons near the mouse cursor when holding keys for Skip Dialog, Advantage, or Disadvantage.

## Compendiums

### Force Compendium Browser
Forces non-GM players clicking the Compendium sidebar to open the DnD5e Compendium Browser instead of the raw pack directory. Hold <kbd>Shift</kbd> to access the default sidebar.

### Compendium Browser Columns
Adds columns that fit the current tab to the D&D 5e Compendium Browser results, and makes every column header sortable. Click a header to sort by it; click it again to reverse the order. Results, Source and the new columns all sort, and entries without a value stay at the bottom either way. Each tab remembers its own sort while the browser is open.

| Tab | Columns |
|---|---|
| Spells | Level, School, Concentration / Ritual (icons) |
| Items | Rarity (with an attunement icon), Price, Weight |
| Monsters | CR, Type |
| Feats | Category, Level requirement, Ability scores (e.g. *Cha* for Actor, *Str +1* for Great Weapon Master, *Any* for Resilient) |
| Classes | Hit die, Spellcasting, Primary ability |
| Subclasses | Class |
| Backgrounds | Ability scores (e.g. *Int, Wis, Cha* for the Acolyte), Feat (the origin feat; older backgrounds show their background feature) |
| Vehicles | Vehicle type |

Species and the advanced mode's mixed lists get no extra columns, but their Results and Source columns still sort. In advanced mode, the columns appear once the type filter is narrowed to one of the tabs above (e.g. only weapons). Price sorts by gold value across coin types, rarity in game order (common → artifact), CR from ⅛ upward. Players can turn the columns on or off for themselves.

With [Image Thumbnails](#image-thumbnails) on (Nik's Foundry Tweaks 14.31.0 or newer), the result rows show small thumbnails cached in your browser instead of the full-size images, so the Monsters tab with its portraits opens and scrolls faster. This works with or without the columns.
