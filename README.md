# Nik's DnD5e Tweaks

[![Foundry VTT](https://img.shields.io/badge/Foundry%20VTT-V14-orange.svg)](https://foundryvtt.com)
[![DnD5e System](https://img.shields.io/badge/DnD5e-6.1.2%2B-blue.svg)](https://github.com/foundryvtt/dnd5e)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Latest Release](https://img.shields.io/github/v/release/nschoenwald/niks-dnd5e-tweaks?color=purple)](https://github.com/nschoenwald/niks-dnd5e-tweaks/releases/latest)
[![Latest Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-dnd5e-tweaks/latest/module.zip?label=latest%20downloads)](https://github.com/nschoenwald/niks-dnd5e-tweaks/releases/latest)
[![Total Downloads](https://img.shields.io/github/downloads/nschoenwald/niks-dnd5e-tweaks/module.zip?label=total%20downloads)](https://github.com/nschoenwald/niks-dnd5e-tweaks/releases)

A consolidated, modular collection of quality-of-life enhancements and smart combat automations for **Foundry VTT (v14, build 14.371 or newer)** and the **DnD5e system (6.1.2 or newer)**.

---

> [!IMPORTANT]
> **Requires [Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks)** (14.30.0 or newer). The system-independent tweaks (Readable Text Size, Sheet Pop-out Button, Context Menu Styling, Clear Targets, Toolbar Limitation, the teleport UI and more) and the settings dashboard moved there, so they work in any game system. Your settings for them are copied over automatically.

> [!TIP]
> **Modular by Design**: Every single tweak can be toggled independently. GMs configure global world defaults, while players customize prompts, auto-rolls, and visuals for their own screen right inside each feature (**On your screen**).

---

## ⚡ Quick Navigation

- [📊 Feature Matrix (At a Glance)](#-feature-matrix-at-a-glance)
- [🎨 UI & Visuals](#-ui--visuals)
- [🎯 Canvas & Tokens](#-canvas--tokens)
- [🏁 Combat Flow](#-combat-flow)
- [💥 Rolls & Damage](#-rolls--damage)
- [🌀 Conditions & Effects](#-conditions--effects)
- [🛠️ Silent System Patches](#️-silent-system-patches)
- [⚙️ Settings Dashboard & Personal Preferences](#️-settings-dashboard--personal-preferences)
- [🤝 Module Compatibility](#-module-compatibility)
- [📦 Installation](#-installation)
- [❤️ Modules by Nik](#️-modules-by-nik)

---

## 📊 Feature Matrix (At a Glance)

| Feature | Category | Default | Player Preference? |
|---|---|:---:|:---:|
| **[Retroactive Advantage / Disadvantage](#retroactive-advantage--disadvantage)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Detailed Roll Breakdown Overlay](#detailed-roll-breakdown-overlay)** | UI & Visuals | ✅ Enabled | Yes |
| **[Chat Card Styling Improvements](#chat-card-styling-improvements)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Item Sheet Attunement Tag](#item-sheet-attunement-tag)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Item / Spell Add: Choice Dialog](#item--spell--feature-add-choice-dialog)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Roll Mode Highlight](#roll-mode-highlight)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Dragging Items Between Actors](#dragging-items-between-actors)** | UI & Visuals | ✅ Always Move | No |
| **[World Language Filter](#world-language-filter)** | UI & Visuals | ❌ Disabled | No |
| **[Pact Magic Formula Scaling Fix](#pact-magic-formula-scaling-fix)** | UI & Visuals | ✅ Enabled | No |
| **[Cursor Keyboard Hints](#cursor-keyboard-hints)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Blood Drop Bloodied Icon](#blood-drop-bloodied-icon)** | UI & Visuals | ✅ Enabled | No |
| **[Spell Slots Expend Left to Right](#spell-slots-expend-left-to-right)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Hidden Column Indicator](#hidden-column-indicator)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[NPC Hit Point Scaling Buttons](#npc-hit-point-scaling-buttons)** | UI & Visuals | ✅ Enabled | No |
| **[NPC Spellcasting Builder](#npc-spellcasting-builder)** | UI & Visuals | ✅ Enabled | No |
| **[Auto-Collapse Hostile Damage Trays (GM)](#auto-collapse-hostile--unowned-damage--healing-trays)** | UI & Visuals | ✅ Enabled | No |
| **[Auto-Collapse Unowned Damage Trays (Players)](#auto-collapse-hostile--unowned-damage--healing-trays)** | UI & Visuals | ✅ Enabled | No |
| **[Aggregate Short Rest Hit Dice Rolls](#aggregate-short-rest-hit-dice-rolls)** | UI & Visuals | ✅ Enabled | Yes |
| **[Force Compendium Browser](#force-compendium-browser)** | UI & Visuals | ✅ Enabled | No |
| **[Compendium Browser Columns](#compendium-browser-columns)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Template Placement Controls HUD](#template-placement-controls-hud--scroll-rotation)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Auto-Target Tokens in Spell Templates](#auto-target-tokens-in-spell-templates)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Enhanced Summoning Placement HUD](#enhanced-summoning-placement-hud--range-preview)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Summoning Permission Notice](#summoning-permission-notice)** | Canvas & Tokens | ✅ Enabled | No |
| **[Teleport Targeting](#teleport-targeting)** | Canvas & Tokens | ✅ Enabled (Nik's Foundry Tweaks setting) | Yes (Nik's Foundry Tweaks setting) |
| **[Hide NPC Token Ring Flash](#hide-npc-token-ring-flash)** | Canvas & Tokens | ❌ Disabled (Nik's Foundry Tweaks setting) | No |
| **[Multi-Token Status: Exhaustion & Concentration](#multi-token-status-exhaustion--concentration)** | Canvas & Tokens | ✅ Enabled (Nik's Foundry Tweaks setting) | No |
| **[Token HUD Condition Palette](#token-hud-condition-palette)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Fastest Movement Action](#fastest-movement-action)** | Canvas & Tokens | ✅ Enabled | No |
| **[Armor Class on Hover](#armor-class-on-hover)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Snap Templates to Grid Intersections](#snap-templates-to-grid-intersections)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Rules-Accurate Cones on Square Grids](#rules-accurate-cones-on-square-grids)** | Canvas & Tokens | ✅ Enabled | No |
| **[Grid-Based Templates](#grid-based-templates)** | Canvas & Tokens | ✅ Enabled | No |
| **[Auto-Attach Self Emanation Templates](#auto-attach-self-emanation-templates)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Remove Instantaneous Templates on Turn Change](#remove-instantaneous-templates-on-turn-change)** | Canvas & Tokens | ✅ Enabled | No |
| **[Prompt for Initiative](#prompt--auto-roll-initiative)** | Combat Flow | ✅ Players | Yes |
| **[Auto-Roll Initiative](#prompt--auto-roll-initiative)** | Combat Flow | ❌ Disabled | Yes |
| **[Summon Initiative](#summon-initiative)** | Combat Flow | ✅ Enabled | No |
| **[Alert Initiative Swap](#alert-initiative-swap)** | Combat Flow | ✅ Enabled | Yes |
| **[Initiative Recovery](#initiative-recovery)** | Combat Flow | ✅ Enabled | No |
| **[Prompt for Death Saves](#prompt-for-death-saves)** | Combat Flow | ✅ Enabled | Yes |
| **[Legendary Action Placeholders](#legendary-action-placeholders)** | Combat Flow | ✅ Enabled | No |
| **[Undead Fortitude Automation](#undead-fortitude-automation)** | Combat Flow | ✅ Enabled | No |
| **[Hit Point Maximum Reduction](#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Lifesteal](#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Retaliation Damage](#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Effects That End on Damage](#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Suppress Bloodied Condition on Dead Tokens](#suppress-bloodied-condition-on-dead-tokens)** | Combat Flow | ✅ Enabled | No |
| **[Auto-Apply Status at 0 HP](#auto-apply-status-at-0-hp)** | Combat Flow | ❌ Disabled | No |
| **[Combat Experience Tracker](#combat-experience-tracker)** | Combat Flow | ❌ Disabled | No |
| **[Ammunition Recovery](#ammunition-recovery)** | Combat Flow | ✅ Enabled | No |
| **[Prompt for Attack Damage](#prompt--auto-roll-attack-damage)** | Rolls & Damage | ✅ For All | Yes |
| **[Auto-Roll Attack Damage](#prompt--auto-roll-attack-damage)** | Rolls & Damage | ❌ Disabled | Yes |
| **[Auto-Open Damage Dialog for Saves](#auto-open-damage-dialog-for-saves)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Players Roll Their Own Saves](#players-roll-their-own-saves)** | Rolls & Damage | ✅ Enabled | No |
| **[Conditional Damage Bonuses (Hex, Hunter's Mark, Sneak Attack, GWM, Charger, Savage Attacker, Boon of Irresistible Offense, Genie's Wrath, Cleave & Player's Handbook class features)](#conditional-damage-bonuses-sneak-attack-hex-hunters-mark-great-weapon-master-brutal-strike-charger-savage-attacker-boon-of-irresistible-offense--cleave)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Reckless Attack Automation](#reckless-attack-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Brutal Strike Automation](#brutal-strike-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[No-Target Warning](#no-target-warning)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Indomitable Might Automation](#indomitable-might-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Intelligence for Weapon Attacks (Bladesong & Battle Ready)](#intelligence-for-weapon-attacks-bladesong--battle-ready)** | Rolls & Damage | ✅ Enabled | No |
| **[Weapon Mastery Automation (Slow, Sap, Topple & Vex)](#weapon-mastery-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Prevent Rolling as Group Actors](#prevent-rolling-as-group-actors)** | Rolls & Damage | ✅ Enabled | No |
| **[Player Damage Prompt](#player-damage-prompt)** | Rolls & Damage | ❌ Disabled | Yes |
| **[Thrown Attack Mode](#thrown-attack-mode)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Thrown Weapon Removal Choice](#thrown-weapon-removal-choice)** | Rolls & Damage | ✅ Enabled | No |
| **[Healing Roll Context Menu](#healing-roll-context-menu)** | Rolls & Damage | ✅ Enabled | No |
| **[Healer Feat Automation](#healer-feat-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Life Domain Automation](#life-domain-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Arcane Ward Automation](#arcane-ward-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Auto-Rotate Prone / Unconscious / Dead Tokens](#auto-rotate-prone--unconscious--dead-tokens)** | Conditions & Effects | ✅ Enabled | No |
| **[Prone Rules (Crawling, Standing Up & Attacks)](#prone-rules)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Condition Advantage & Disadvantage](#condition-advantage--disadvantage)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Pack Tactics](#pack-tactics)** | Conditions & Effects | ✅ Enabled | No |
| **[Condition Save Advantage](#condition-save-advantage)** | Conditions & Effects | ✅ Enabled | No |
| **[Ranged Attacks in Close Combat](#ranged-attacks-in-close-combat)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Long Range Disadvantage](#long-range-disadvantage)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Auto-Roll / Prompt Concentration Saves](#auto-roll--prompt-concentration-saves)** | Conditions & Effects | ✅ NPCs Only | No |
| **[Mage Slayer: Concentration Disadvantage](#mage-slayer-concentration-disadvantage)** | Conditions & Effects | ✅ Enabled | No |
| **[Magic Resistance Automation](#magic-resistance-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Guiding Bolt Automation](#guiding-bolt-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Combat Marks](#combat-marks)** | Conditions & Effects | ✅ Enabled | No |
| **[Target-Aware Activity Choice](#target-aware-activity-choice)** | Conditions & Effects | ✅ Enabled | No |
| **[Last Charge Roll](#last-charge-roll)** | Conditions & Effects | ✅ Enabled | No |
| **[Circle of Power Automation](#circle-of-power-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Holy Aura Automation](#holy-aura-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Evasion Automation](#evasion-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Death Ward Automation](#death-ward-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Companion Level Sync](#companion-level-sync)** | Conditions & Effects | ✅ Enabled | No |
| **[Level Change Resources](#level-change-resources)** | Conditions & Effects | ✅ Enabled | No |
| **[Summon at Full HP](#summon-at-full-hp)** | Conditions & Effects | ✅ Enabled | No |
| **[Auto-End Concentration](#auto-end-concentration--class-features)** | Conditions & Effects | ✅ Enabled | No |
| **[Area Spell Automation](#area-spell-automation)** | Conditions & Effects | ✅ Prompt Caster | No |
| **[Remove Areas When Concentration Ends](#remove-areas-when-concentration-ends)** | Conditions & Effects | ✅ Enabled | No |
| **[Auto-End Class Features (Rage, etc.)](#auto-end-concentration--class-features)** | Conditions & Effects | ✅ Enabled | No |
| **[Effects Only on Failed Saves](#effects-only-on-failed-saves)** | Conditions & Effects | ✅ Enabled | No |
| **[Apply Attack Effects with Damage](#apply-attack-effects-with-damage)** | Conditions & Effects | ✅ Enabled | No |
| **[Repeat Saves at End of Turn](#repeat-saves-at-end-of-turn)** | Conditions & Effects | ✅ Enabled | No |
| **[Self Effect Application Prompt](#self-effect-application-prompt)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Self-Targeted Activities Target Self](#self-targeted-activities-target-self)** | Conditions & Effects | ✅ Enabled | No |
| **[Disable Active Effect Expiry](#disable-active-effect-expiry)** | Conditions & Effects | ❌ Disabled | No |
---

¹ *Yes*: players can turn the feature off for themselves when the GM has it on. *Yes, on or off*: these only change what a player sees or how they work on their own screen, so each player can also turn them on when the GM left them off (**Use World Setting** / **On** / **Off**).

## 🎨 UI & Visuals

### Retroactive Advantage / Disadvantage
Lets you change a d20 check, save or attack roll in chat to advantage, normal or disadvantage after it was rolled.
* **Arrows Beside the Total** (default): a small up arrow to the left of the total switches to advantage, a down arrow to the right to disadvantage. The active one is highlighted; click it again to go back to a normal roll. The style follows Carolingian UI's retroactive advantage buttons (design only), so cards look the same with or without it.
* **Bar Below the Roll**: the *Button Style* option switches to the earlier `[ ADV ] [ NORMAL ] [ DISADV ]` button group below the roll. Rolls shown with the full formula always use the bar.
* **Carolingian UI**: while Carolingian UI shows its own retroactive advantage buttons, this feature steps aside, so a card never gets two sets of buttons. The dashboard marks it as handled by Carolingian UI. Turn off Carolingian's *Retroactive advantage buttons* setting to use this one instead (it also lets owners who didn't make the roll change it, and covers plain d20 rolls).
* **Cached Dice Results**: Switching modes reuses originally rolled dice without rolling new random numbers, preventing re-roll exploitation.
* **3D Animation & Rules Support**: Animates newly evaluated dice with Dice So Nice. Supports Elven Accuracy (3d20) and Halfling Lucky. Automatically recalculates attack hit/miss badges, criticals, and fumbles.
* *Sub-settings*: **Button Style** (arrows or bar), **Show Only on Hover** (shows the controls only while the mouse is over the message; the active arrow stays visible).

<img width="297" height="202" alt="image" src="https://github.com/user-attachments/assets/a04c6f5b-859a-41f4-bada-ea7e9750a83c" />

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
* **Damage Cards Breakdown & Consolidation**: Consolidates damage rolls of the same damage type (e.g. base weapon damage, *Vicious* dice, and *Great Weapon Master*) into a single unified section per damage type, displaying damage type badges with icons, subtotals, and grand total. Automatically parses and isolates typed bonus damage from active effects (e.g. Paladin 2024 *Radiant Strikes*, *Divine Favor*, *Improved Divine Smite*) into dedicated damage type sections with their own icons, subtotals, and effect names, rather than lumping them into the weapon's base damage type.
* **Intuitive Sorting Order**:
  * **Dice at the Top**: All rolled dice are placed at the top of the breakdown, starting with base weapon damage (or base d20 on checks/saves/attacks) followed by additional dice (e.g. *Vicious*, *Bless*).
  * **Modifiers Below**: Modifiers appear below the dice, beginning with ability modifiers (`STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`) at the top, followed by all other bonuses and penalties sorted alphabetically by modifier name (e.g. `GWM`, `MGC`, `PB`, `Rage`).
* **Source Identification**: Clearly shows where modifiers originate using clean shorthands instead of empty blank spaces (e.g. `+3 (STR)`, `+2 (PB)`, `+1 (MGC)`, `+1d4 [ 3 ] (Bless)`, `-2 (Exhaustion 1)`).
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

### Roll Mode Highlight
Persistently highlights the recommended roll mode button (Advantage, Normal or Disadvantage) in d20 roll dialogs based on system conditions and features. The highlight stays when you interact with other fields of the dialog. When the roll's modes conflict, no button is highlighted.
* *Sub-settings*: **Highlight Style** (Glow, Border, Badge, Fill), **Highlight Color** (default gold `#c9a227`).

### Dragging Items Between Actors
Dragging an inventory item from one actor's sheet to another (for example from a player character to the party group, or onto a group member) now **moves** it instead of leaving a copy behind. Choose between:
* **Always Move** (default)
* **Move, but Copy from NPCs**: loot from NPCs without removing it from their stat blocks.
* **Always Copy**: the D&D 5e default.

When you move a stack of more than one item (e.g. 20 arrows), a dialog asks how many to move. The rest stays with the original actor.

This also applies to containers: dropping onto a container on another actor's sheet, or into another actor's open container window (e.g. the party's Bag of Holding), moves the item into it. Moving a container moves everything inside it.

Hold <kbd>Shift</kbd> to force a move or <kbd>Ctrl</kbd> to force a copy (D&D 5e's *Force Move/Copy when Dragging* keybindings). Items are copied whenever a move isn't allowed: when you can't remove items from the original actor, when the item comes from the sidebar or a compendium, or for spells, features and classes.

### World Language Filter
Limits the languages players can pick to the ones that exist in your world. Applies to the actor's **Languages** dialog and to species, background and class advancements such as "choose one Standard language" or "choose any language".
* **Filter Mode**: **Hide Listed Languages** (default), or **Offer Only Listed Languages**.
* **Languages**: opens a list of your world's languages (including ones other modules add), grouped into Standard and Rare, with dialects under their language. Click a language to pick it: in hide mode the eye closes, in "offer only" mode it gets a checkmark. *All Standard Languages* / *All Rare Languages* pick a whole group, and picking a language with dialects (*Primordial*) covers its dialects. Nothing picked filters nothing. The picker needs Nik's Foundry Tweaks 14.7.0; with an older version you type language names or keys (e.g. *Abyssal*, *exotic*, *primordial*) into a list instead.

Nothing is removed from actors: languages a character already knows stay in their dialog, monsters keep the languages in their statblocks, and a language that an advancement grants directly (e.g. a species that grants Elvish) is still granted. Custom languages typed into the *Special* field are not affected. Disabled by default.

### Pact Magic Formula Scaling Fix
Fixes an upstream DnD5e 6.x issue where Pact Magic spells on character and NPC sheets display unscaled base damage/healing formulas (e.g. 2d10 instead of 4d10 for a 1st-level *Hellish Rebuke* on a 5th-level Warlock) in the Formula column and activity rows. Formulas now dynamically scale to the caster's derived pact slot level.

### Blood Drop Bloodied Icon
Replaces the D&D 5e **Bloodied** condition icon with a red blood drop, so bloodied tokens are easier to spot. Takes effect after reloading.

### Cursor Keyboard Hints
Displays subtle floating modifier icons near the mouse cursor when holding keys for Skip Dialog, Advantage, or Disadvantage.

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

### Auto-Collapse Hostile / Unowned Damage & Healing Trays
* **For GM**: Auto-collapses the interactive damage/healing application tray on hostile monster attacks and abilities targeting player characters (delegating application to players).
* **For Players**: Auto-collapses trays when none of the targeted tokens are owned by the active player (such as damage rolls targeting enemy NPCs), removing un-actionable clutter.
* **Healing & Temporary HP Mistarget Recovery**: When a player rolls healing or temporary HP while accidentally still targeting an enemy NPC from previous combat actions, the tray remains open and automatically switches targeting mode to **Selected** tokens, allowing players to immediately select their token or ally and apply healing without manual tray tweaking.

### Aggregate Short Rest Hit Dice Rolls
Fixes chat log spam during short rests when characters roll multiple hit dice:
* **Single Aggregated Chat Card**: Catches all hit dice rolled across the rest session (both manual clicks and "Auto Spend Hit Dice") and summarizes them into a single consolidated roll line (e.g. `HD 81` for `8d8 + 40`). All individual dice rolls, term modifiers, and formulas are preserved inside the collapsible roll breakdown tooltip, eliminating chat log clutter without losing any information.
* **Targeted 3D Dice (Dice So Nice)**: When rolling hit dice in the dialog, 3D dice animate in real-time only on the active player's screen, preserving tactile rolling satisfaction without cluttering other players' views or re-animating all dice at the end.
* **Consolidated Tiny Changelogs**: When `niks-tiny-changelogs` is active, suppresses individual per-roll messages and outputs exactly two consolidated entries: one for total Hit Dice expended and one for total HP gained.
* **Anti-Cheat & Save-Scumming Prevention**: Hit dice and HP changes are committed to the database immediately on every roll. Closing or canceling the short rest dialog after rolling dice immediately posts the aggregated card and changelogs for the dice rolled, preventing roll-fishing or re-rolling bad outcomes.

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

---

## 🎯 Canvas & Tokens

### Token HUD Condition Palette
Replaces the Token HUD's grid of small status icons with a labelled list:
* **Names next to icons**: Every status shows its name, so you no longer have to hover icons to find the right one. The three columns have a fixed width; very long names (some modules add these) are shortened and show in full on hover.
* **Grouped and sorted**: The system's conditions (Blinded to Unconscious) come first, other effects (Bleeding, Concentrating, Dead, Flying, …) below them. Both groups are sorted A–Z by name in your language, including statuses added by other modules.
* **Active at a glance**: Active statuses are highlighted. Leveled conditions show their level (e.g. Exhaustion **2**), and statuses shown as a large overlay on the token get a small mark. The palette button shows how many statuses are active.
* **Same controls**: Click a row (icon or name) to toggle the status; right-click to show it as an overlay or lower its level, as before.
* **Hidden Statuses**: The GM chooses statuses to leave out of the palette for everyone in a small picker (Settings Dashboard → Canvas & Tokens → Token HUD Condition Palette → Hidden Statuses → *Choose*, or the gear at the bottom of the palette). Dehydration, Malnutrition and Suffocation are hidden by default. A hidden status still appears while a token has it, so it can always be removed.
* Players can choose the labelled list or the original icon grid for themselves under **On your screen** in the feature (**Use World Setting** / **On** / **Off**); with the icon grid, hidden statuses stay visible for them too.
* **Monk's Little Details**: While the palette is on, Monk's "Alter Token HUD Status" layout (labels, colours, columns, Clear All) and its sorting are switched off so the two don't overlap. With the palette off, Monk's version shows as usual.

### Armor Class on Hover
Hovering a token shows its Armor Class ("AC 15") in a small label above it. It uses a text tag rather than a shield icon, so it isn't mistaken for Simple Cover's half-cover icon. The label looks like the ruler's distance labels and Simple Cover 5e's hover label.
* **Who sees it** (*Who Sees Other Creatures' AC*): the GM always sees every AC, and players always see the AC of their own tokens. For other creatures, **Follow D&D 5e** (default) shows the AC to players only when D&D 5e's *Attack Roll Visibility* is set to show everything, including the target's AC. The other choices are **Players see every AC**, **Players see only their own tokens** and **Only the GM**.
* **Position** (personal): above (default), centered on or below the token.
* **With Simple Cover 5e**: Simple Cover's cover icon moves into the AC label, right after the number (*AC 15* followed by the half-cover shield), since cover raises the AC. Its distance label keeps the distance. When it shows on the same side (its *Hover Label Position* matches), the two labels sit next to each other, AC on the left, centered on the token together; Simple Cover's X and Y offsets move both. On different sides, each label keeps its own place. With Simple Cover set to *Cover icons only*, the cover icon shows in the AC label and Simple Cover's own label disappears.
* The label updates when the AC changes while you hover, e.g. when *Shield* is cast.
* Personal switch: **Armor Class on Hover** under Personal Preferences turns the label off for yourself.

### Fastest Movement Action
Tokens whose movement action is left on **Default** (token sheet or Token HUD) move the way the creature moves fastest:
* **Fly** when its flying speed is faster than its walking speed. A tie stays on Walk.
* **Swim, Climb or Burrow** only for a creature without a walking speed, e.g. a shark swims. A crocodile on a land map keeps walking even though it swims faster.
* **Follows the actor**: When the creature gains a faster speed (the *Fly* spell, a magic item, Wild Shape), its tokens switch to it, and they go back to walking when the speed is gone. Conditions that take away the flying speed (Grappled, Restrained, Prone) also switch back to walking, and to flying once they end.
* **Your choice is kept**: An action picked on the Token HUD or token sheet stays until you pick Default again (or click the active action on the Token HUD). The token sheet shows the current choice as *Default (Fly)*.
* Works with **Prone Rules**: a Prone token crawls, and returns to its fastest action when it stands up.
* Nothing is saved on the token, so turning the setting off returns every Default token to walking.

### Template Placement Controls HUD & Scroll Rotation
A floating glassmorphic banner appears during spell and item template placement:
* **Mouse-Wheel Rotation**: Cones, rays, and lines rotate directly in 5° steps using mouse wheel scrolling (rules-accurate cones step one 45° wedge at a time). Every notch counts, also with smooth-scrolling mice and any Windows scroll speed; touchpads are dampened so a swipe doesn't spin the template. Shift+scroll zooms the camera.
* **Live Readout**: Dynamic rotation angle readout badge (`0°`, `45°`, `90°`).
* **Emanation Guidance**: Displays target token attachment guidance with visual feedback.
* **Auto-Attach Self Emanations**: Automatically binds self-targeted emanations (*Spirit Guardians*, *Holy Aura*, etc.) directly to the caster token without manual placement.
* **Cancel Shortcut**: Clean cancellation via <kbd>ESC</kbd>, Right-Click, or the interactive HUD Cancel button.

<img width="774" height="677" alt="image" src="https://github.com/user-attachments/assets/aeb11a42-ec74-424a-84e1-6521cb3fd092" />

### Auto-Target Tokens in Spell Templates
Automatically selects and targets tokens inside spell templates during placement and updates targets in real time. Walls, elevation and scene levels are respected, and large creatures count when any square they occupy is inside the area.
* **Follows the Affects Type**: Areas set to affect **Ally** only target the caster's allies, **Enemy** only its opponents, and **Self** only the caster. Areas that affect only creatures leave vehicles out.
* **Origin / Source Token Exclusion**: Cones and lines/rays exclude the caster from targeting, and emanations exclude the token that is both the source and the attached token for the region in accordance with D&D 5e / 2024 rules.
* **Allies-Only Healing**: Templates placed for healing activities only target the caster's allies: player characters target other PCs and friendly tokens, and hostile NPCs target other hostile tokens.
* **Sculpt Spells**: When a wizard with *Sculpt Spells* (School of Evocation) casts an Evocation spell with a saving throw, such as *Fireball*, up to 1 + the spell's level (the slot it is cast with) of their allies in the area are not targeted, as they automatically succeed and take no damage. Player characters are left out first, then the allies closest to the caster; Secret tokens are never left out. A notification names them, and says how many allies are still targeted when there are more than Sculpt Spells covers. Can be turned off with the **Sculpt Spells** sub-setting.
* **Opponents-Only Choose Targets**: Damaging spells and features, and saving throw spells, with **Choose Targets** enabled only target the caster's opponents: PCs and friendly NPCs target hostile tokens, and hostile NPCs target PCs and friendly tokens.
* **Secret Tokens**: Tokens with the Secret disposition count as both ally and opponent, so they are always targeted. A Secret caster's areas are not filtered by side.
* **Skips Non-Targets**: Dead and defeated creatures, party and encounter tokens, tokens without an actor and Item Piles are never targeted. Unconscious creatures are, so healing reaches them.
* **Chat Synchronization**: Updates targets directly on spell chat cards for subsequent saving throws and damage application.
* **GM Privacy**: Non-GM players only target tokens visible to them. Areas placed by the GM skip hidden tokens unless the caster is hidden too.
* **Spell Auras**: With Nik's Aura Effects, spells that put an aura on the caster (Circle of Power, Holy Aura, Aura of Life and others) only target the caster when their area is placed: the aura already reaches everyone in range. Spirit Guardians targets as usual. Other modules can adjust targeting through the `niks-dnd5e-tweaks.templateTargetFilter` hook.

### Snap Templates to Grid Intersections
Snaps circle, ring and square spell templates to grid intersections instead of cell centers. On hex grids, circles and rings snap to hex centers and squares keep the default Foundry snapping. Cones, lines and emanations are not affected. Hold <kbd>Shift</kbd> while placing to override snapping.

### Rules-Accurate Cones on Square Grids
Cone templates on square grids cover whole squares, following the D&D grid rules, instead of Foundry's round 53° cone.
* **Pattern**: A cone starts at a grid intersection. Counting distance on the grid, it has exactly 1 square at 5 ft, 2 squares at 10 ft, 3 at 15 ft and so on. A 15 ft cone always covers 6 squares, a 30 ft cone 21, a 60 ft cone 66. Numbered by distance, a 15 ft cone looks like this:
  ```
  1 2 3
  . 2 3
  . . 3
  ```
* **8 orientations**: The cone fills the wedge between two neighbouring grid directions (for example between east and south-east). Scrolling or dragging the rotation handle steps to the next wedge, 45° at a time.
* **One set of squares**: The highlighted squares, auto-targeting and Region behaviours all use the same squares. The origin always snaps to an intersection, also with <kbd>Shift</kbd> held. The angle is left out of the measurement label.
* **Scope**: Applies to spell and item templates and to templates drawn with Foundry's template tools. Hex and gridless scenes and ordinary Regions keep the default cone. It applies to everyone in the world (no personal opt-out), so every player sees the same squares. Turned on by default.

### Grid-Based Templates
Templates are measured with the scene's grid rules instead of being drawn as round shapes, using Foundry's grid-based Region shapes. Choose which template types this applies to.
* **What changes**: On a square grid with 5/5/5 diagonals, a 20 ft sphere covers a square of squares; with 5/10/5 diagonals it covers an octagon. On hex grids, round shapes follow the hexes. Line lengths are measured along the grid. Gridless scenes are not affected.
* **Per template type**: Circles and spheres (also ellipses drawn with Foundry's template tools), cones, cubes and squares, lines, rings and emanations each have their own switch. Circles, spheres and rings are off by default; the other types are on.
* **Scope**: Applies to spell and item templates and to templates drawn with Foundry's template tools (Regions layer, template mode). The preview while placing already shows the final shape. Other Regions are not affected.
* **New templates only**: The choice is stored on each template, so templates already on the scene keep their shape when you change the settings.
* **With Rules-Accurate Cones**: On square grids, that feature decides the cone's squares, so the Cones switch only matters on hex grids while it is on.
* Applies to everyone in the world (no personal opt-out). Turned on by default. Works with midi-qol.

### Auto-Attach Self Emanation Templates
When a creature uses something with an emanation area centered on itself (e.g. *Spirit Guardians*, Paladin auras), the template is attached to its token right away, without placing it on the canvas. Players can turn this off for themselves.

### Remove Instantaneous Templates on Turn Change
Templates of spells and abilities with an instantaneous duration (e.g. *Fireball*, *Burning Hands*, breath weapons) are deleted automatically in combat, so they don't pile up on the scene.
* **When**: Whenever the turn changes, and when a combat ends. Templates placed during a turn stay until that turn is over, also ones placed as a reaction on someone else's turn. Starting combat doesn't remove anything, so a template that opened the fight stays for the first turn.
* **What stays**: Templates of spells and abilities with any other duration (e.g. concentration spells), unless they are on the Template Exceptions list, templates drawn by hand, and templates whose item was deleted.
* **Template Exceptions**: For each spell on this list you pick when its template is removed: **Keep** (remove it by hand), **Next turn change**, **Start of the caster's next turn**, **End of the caster's next turn** or **When combat ends**. Some instantaneous spells leave a lasting area behind. By default *Ice Storm*, *Eruption* and *Upheaval* (World of Warcraft) go at the end of the caster's next turn (when their Difficult Terrain ends), while *Plant Growth* (Overgrowth) and *Heroes' Feast* (the feast lasts an hour) are kept. The turn the spell was cast in doesn't count. If the caster isn't in the combat, the template goes once a full round has passed. Timed entries are also removed when the combat ends.
  * **Spells with a duration whose area only picks the targets**: Some spells last, but their area only decides who is affected when they are cast. Their templates go too when they are on the list with a time other than Keep. By default these go at the next turn change: *Calm Emotions*, *Confusion*, *Faerie Fire*, *Fear*, *Hypnotic Pattern*, *Sleep*, *Slow* and *Weird*; *Dragon's Breath* and *Sunbeam* (each use places a new area); *Disruptive Tune*, *Distorted Distance*, *Festering Blast* and *Waves of Exhaustion* (Arcana Unleashed); *Arcane Pulse*, *Azure Sweep*, *Eye Beam*, *Mass Polymorph*, *Sigil of Chains* and *Void Eruption* (World of Warcraft). *Starfall* (World of Warcraft) goes at the start of the caster's next turn, when its area ends. Removing the template doesn't end Concentration or the spell's effects on the creatures. Spells with a duration that aren't on the list, or are set to Keep, keep their templates. Worlds that already saved the list get these entries added once.
  * Add item identifiers or names for others, such as homebrew. The dropdown needs Nik's Foundry Tweaks 14.4.0; with older versions, write the time after the name, e.g. `ice-storm=casterTurnEnd` (times: `never`, `turnChange`, `casterTurnStart`, `casterTurnEnd`, `combatEnd`). midi-qol's own *Auto remove instantaneous templates* doesn't know this list.
* Uses each activity's own duration, or the item's duration if the activity doesn't set its own.
* Applies to everyone in the world (no personal opt-out). Turned on by default. Works with midi-qol: midi-qol's *Auto remove instantaneous templates* removes them right after the roll instead; this feature catches the rest when the turn changes.

### Enhanced Summoning Placement HUD & Range Preview
Appears during creature summoning activities (*Find Familiar*, *Summon Celestial*, etc.):
* **Live Distance Measurement**: Real-time distance readout with emerald `✓ In Range` and crimson `⚠ Out of Range` status badges.
* **Range Boundary**: Outlines the spell's range around the caster token on the canvas, following the scene's grid rules: a square on square grids where diagonals count as 5 ft., the matching shape for other diagonal rules, a hexagon on hex grids and a circle on gridless scenes. It turns red while the preview is out of range.
* **Facing Rotation**: Hold <kbd>Shift</kbd> while scrolling to orient the summoned creature before placement.
* **Step Tracking**: Multi-creature summons display step progress (*Summon 1 of 4*).
* **Token Art Preview**: Evaluates wildcard patterns and actor portraits so canvas previews show actual creature artwork instead of mystery tokens.


### Summoning Permission Notice
D&D 5e quietly leaves the summon option out when a player isn't allowed to summon, so players often don't know why nothing appears. Now, when a player uses a summoning spell or feature without the rights to summon, a chat message whispered to them and the GMs lists what's missing:
* **Allow Summoning**: the D&D 5e system setting that lets players summon at all (off by default).
* **Create Tokens**: the core permission for the player's role, set in *Configure User Permissions*.
* **Create Actors**: the core permission needed when the creature has to be imported from a compendium first (for example the first time a spell summons it).
* **Ownership** of the creature's actor, when it's a world actor the player doesn't own.

Each player gets the notice at most once a day. Players without the *Whisper Messages* permission see a notification instead.
### Teleport Targeting
The D&D 5e side of Nik's Foundry Tweaks' *Enhanced Teleport Targeting UI* (banner, ghost token preview, <kbd>ESC</kbd> to cancel). It is switched by that setting and needs Nik's Foundry Tweaks 14.9.0.
* **D&D 5e Teleport activity**: Clicking **Teleport** on the chat card of a spell with a Teleport activity (*Misty Step*, *Dimension Door* from the current Player's Handbook) shows the banner and ghost token instead of dragging your token. Click a spot within range to teleport there. With more than one token selected (e.g. *Dimension Door* with a companion), D&D 5e's own drag-to-move flow is used.
* **Range for BLFX teleports**: Boss Loot FX doesn't know a spell's range. The banner takes it from the spell you just used: its Teleport activity's distance, or for older copies of a spell (Utility activities only) the "teleport up to 30 feet" in its English description. Spots beyond it are out of range. Without either, there is no limit.

### Multi-Token Status: Exhaustion & Concentration
The D&D 5e side of Nik's Foundry Tweaks' *Multi-Token Status & Movement* (Token HUD changes apply to all selected tokens). Exhaustion goes up one level on every selected token with a left-click and down one level with a right-click, the same change as on the HUD's token. Clicking Concentrating only affects the HUD's token, since it ends that creature's concentration. Switched by that setting; needs Nik's Foundry Tweaks 14.27.0.

### Hide NPC Token Ring Flash
The D&D 5e side of Nik's Foundry Tweaks' *Hide NPC Damage & Healing Numbers*. When it hides the numbers on a token no player owns, players also don't see that token's dynamic token ring flash for damage, healing or temporary hit points, whose color would give the same thing away. The targeting flash still shows. Switched by that setting (including its choice of damage, healing or both); needs Nik's Foundry Tweaks 14.26.0.

---

## 🏁 Combat Flow

### Prompt / Auto-Roll Initiative
* **Prompt for Initiative**: Prompts players with initiative dialogs when added to combat (with whispered cards for offline players).
* **Auto-Roll Initiative**: Automatically rolls initiative immediately on combat join.

### Alert Initiative Swap
Supports the *Initiative Swap* of the 2024 *Alert* feat: after a creature with the feat rolls initiative, it can swap its initiative with a willing ally in the same combat.
* **Swap card**: Right after the roll, a card is whispered to the creature's owners and the GM, with a button for each ally to swap with. Allies who roll later are added while the card is open. Clicking a button swaps the two initiatives, and the card shows who swapped with whom. A GM must be connected.
* **When**: Until the next turn starts. Initiative rolled before the combat begins can be swapped until the GM begins it. Rolling again opens a new swap.
* **Who**: Allies on the same side (player characters and player-owned creatures count as friendly, others by token disposition) who have rolled and aren't defeated. Neither creature may be Incapacitated, or have a condition that includes it (Paralyzed, Petrified, Stunned, Unconscious). Creatures that follow their summoner's initiative move along with the summoner and aren't offered themselves. Willingness isn't asked: agree on it at the table.
* **Turn order**: During a running combat, the creature whose turn it is keeps its turn. On the first turn of a combat, the new order decides who goes first.
* **Combat tracker**: Right-click the creature in the combat tracker and pick **Swap Initiative (Alert)** while the swap is possible, for example after the card was deleted.
* Only the 2024 feat counts (by its source rules, or by the world's rules when the feat has none): the 2014 *Alert* has no swap.

### Initiative Recovery
Features that give back uses when their owner rolls Initiative do so. Any roll counts: from the sheet, the combat tracker, *Roll All* / *Roll NPCs*, Auto-Roll Initiative, and rerolls.
* **Automatic**: *Superior Inspiration* (2024: Bardic Inspiration back up to 2; 2014: 1 use when none are left), *Perfect Focus* (2024: Focus Points back up to 4 when 3 or fewer are left) / *Perfect Self* (2014: 4 Ki Points when none are left), Arcana Unleashed's *Ever-Ready Shot* (1 Arcane Shot use) and World of Warcraft's *Soul Shatter* (1 Soul Fragment when none are left).
* **Asked first**: *Persistent Rage* (2024, when Rage uses are spent) and *Uncanny Metabolism* (when Focus Points are spent or Hit Points are missing), both once per Long Rest. A dialog asks the owner; yes uses the feature's own activity, so its uses, the regained Rage or Focus Points and Uncanny Metabolism's healing roll work as when you use it from the sheet. *Perfect Focus* doesn't apply when Uncanny Metabolism is used.
* **Who**: Runs for the first connected player who owns the creature, otherwise for the GM. A card whispered to the owners lists what was regained.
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
Inserts placeholder turns in the initiative tracker so legendary actions can be tracked. A legendary creature can take a legendary action after another creature's turn, so when a combat starts with at least one legendary creature, a placeholder follows every creature after whose turn a legendary creature may act: with one legendary creature, every turn except its own; with several, every turn. Creatures that act together get one placeholder after the whole group instead of one each: members of the same combatant group in the tracker, and consecutive creatures with the same initiative count and token disposition (for example an adult dragon and three young dragons all at initiative 15). A creature counts as legendary if it has a Legendary Actions count, or if it has no such count (such as a player character) but has a feature whose activation is set to Legendary Action. For those features, remaining uses are read from their limited uses or what they consume; a feature without limited uses counts as always available. Placeholders after hidden creatures stay hidden from players. Also includes automatic tie-breaking, native Foundry core combat turn markers on the legendary creatures that can act during a placeholder turn and still have uses, and auto-skipping of placeholders where none of them has uses left or the creature before the placeholder is defeated.
* **Creatures added later**: When a creature joins a combat that has already started, the missing placeholders are added as well: after the other creatures' turns when a legendary creature joins, and after the newcomer's own turn once it has rolled initiative. Placeholders for creatures that already had their turn this round are added when the next round begins, so the current turn never moves. A placeholder deleted by hand also comes back then.
* *Sub-settings*: **Placeholder Placement** (*After Every Creature's Turn*, or *After Opposing Creatures' Turns Only*: friendly legendary creatures only after hostile creatures and hostile ones only after friendly creatures, by token disposition; neutral and secret legendary creatures after every creature), **Auto-Skip When No Uses Left**, **Show to Players**, **Custom Icon**.

### Auto-Apply Status at 0 HP
Configurable status overlays (Unconscious, Dead, None) and combat tracker actions (Mark Defeated, Remove from Combat) when dropping to 0 HP. Important NPCs fall unconscious and are never removed from combat. Dead and Unconscious replace each other: when a creature gets one, the other is removed, also when it is set by hand from the token HUD or by another module.

### Prompt for Death Saves
Automatically prompts the owning player with the death save dialog at the start of their turn when at 0 HP. If several players own the character, only one gets the dialog: the player whose character it is, otherwise one of the owners. Whispers a fallback card to the GM if no owner is online.

### Undead Fortitude Automation
When damage would reduce a creature with **Undead Fortitude** (Zombies, Ogre Zombies and the like) to 0 HP, it rolls a Constitution saving throw with a DC of 5 + the damage taken. On a success it stays at 1 HP; on a failure it drops to 0 HP. Radiant damage and critical hits skip the save, and the GM gets a whispered note saying why.
* **While the save is rolled** the creature stays at 1 HP, so Dead status, defeated marks and other 0 HP automation only happen once the save has failed. Cancelling the roll dialog counts as a failure.
* **Works with** damage applied from the damage tray, the chat context menu, the token HP bar and midi-qol. Critical hits are recognised from the damage roll (or midi-qol's workflow); typed numbers on the token HP bar carry no damage type or critical hit, so they always allow the save.
* **Recognized Features**: Undead Fortitude from the 2014 and 2024 rules, and homebrew features with that name. Give any other actor the feature with an Active Effect or flag `flags.niks-dnd5e-tweaks.undeadFortitude` = `true`.
* *Sub-setting*: **Roll Without Dialog** (on by default). Turn it off to open the roll dialog and add bonuses first.

### Damage Hooks
Rules that happen when damage is applied, each with its own setting. They work however the damage is applied: the damage tray, the chat card's right-click menu, the **Player Damage Prompt** and midi-qol.
* **Hit Point Maximum Reduction**: Damage from *Life Drain* (Wight, Wraith, Specter), the *Vampire*'s and *Vampire Spawn*'s Bite, the *Clay Golem*'s Slam, *Harm* and the other attacks and spells that lower the target's Hit Point maximum "by an amount equal to the damage taken" lowers it, in the same update as the damage (D&D 5e's temporary maximum, which a Long Rest restores). Only the damage type the rule names counts where it names one (the Vampire's Bite drains by its Necrotic damage, after resistances). Rules that only apply on a failed save skip creatures that succeeded, and attacks that missed do nothing. *Harm* can't lower the maximum below 1.
* **Lifesteal**: When damage from *Vampiric Touch* (half the Necrotic damage), the Vampire's Bite, *Enervation*, Psychic Drain, Life-Draining Root or a similar attack or spell is applied, the attacker gets a healing roll for the amount. Where the rules give Temporary Hit Points instead (*Sword of Life Stealing* on a 20, the *Lizardfolk Sovereign*'s Bite), the roll is for Temporary Hit Points. Constructs and Undead are skipped where the rules say so.
* **Retaliation Damage**: When a melee attack hits a creature protected by *Armor of Agathys* while it still has the spell's Temporary Hit Points, the protected creature gets a roll of 5 Cold damage per slot level against the attacker. *Fire Shield* gives a roll of 2d8 Fire (Warm Shield) or Cold (Chill Shield) damage against an attacker within 5 feet. Applying the same attack's damage again doesn't ask twice. *Armor of Agathys* is noticed when its Temporary Hit Points are applied from the spell's card, and ends when they are gone.
* **The Rolls**: Lifesteal healing and retaliation damage are posted as D&D 5e healing or damage cards that target the creature gaining the healing or taking the damage, and are applied from the card's tray like any other roll, unless the setting below applies them. *Sub-setting* **Lifesteal and Retaliation Rolls**: by default the roller (the attacker for Lifesteal, the protected creature for retaliation) gets a whispered card with a **Roll** button that opens the roll dialog. The GM can switch to rolling automatically, or to rolling and applying automatically (the roll card is then applied to its creature right away; a player's client asks the GM when it doesn't own the creature). The Hit Point maximum reduction is reported on a whispered card.
* **Effects That End on Damage**: When a creature takes damage, effects that end then are removed: *Sleep*, *Hypnotic Pattern*, *Catnap*, *Friends*, *Sequester*, Sleep Breath, Sleep Gaze, Fey Melody and similar. Poisons and abilities that only knock a creature out (*Drow Poison*, *Oil of Taggit*, *Essence of Ether*, the Pseudodragon's Sting, *Symbol*'s Sleep glyph, *Eyebite*'s Asleep) remove just the Unconscious condition. Any loss of Hit Points counts, also from the sheet or the token bar. Saves that a creature repeats when it takes damage (*Tasha's Hideous Laughter*, the *Dominate* spells) are part of [Repeat Saves at End of Turn](#repeat-saves-at-end-of-turn).
* **Recognized**: The official spells and abilities by their identifier, and others by the English wording of their description; content in other languages is recognized by identifier only. Homebrew: give an item the flag `flags.niks-dnd5e-tweaks.maxHpDrain` (`true`, or a damage type) or `flags.niks-dnd5e-tweaks.lifesteal` (`{ "type": "necrotic", "half": true, "temp": false }`), an effect the flag `flags.niks-dnd5e-tweaks.retaliation` (`{ "formula": "2d8", "type": "fire", "range": 5 }`) or `flags.niks-dnd5e-tweaks.endOnDamage` (`"end"` or `"wake"`).
* **Not Included**: Blocked healing (*Chill Touch* and the like), *Aid*, *Warding Bond* and damage absorption (the golems).

### Suppress Bloodied Condition on Dead Tokens
Dynamically removes the Bloodied icon and status when a creature dies or reaches 0 HP, restoring it if revived below 50% HP.

### Combat Experience Tracker
Tallies hostile NPC XP at the end of combat with a one-click button for the GM to distribute experience evenly among players.

### Ammunition Recovery
Counts the ammunition each player character spends during a combat. When the combat ends, a card whispered to the character's owners lists it with a **Recover Half** button that adds half of each kind back (rounded down), as the *Ammunition* property allows after a fight.
* **Counted**: Attacks with an Ammunition item while the creature is in a started combat. Thrown weapons, returning ammunition and attacks outside combat don't count.
* **Ran out**: When dnd5e deletes a stack that ran out, the button creates it again with the recovered amount.
* **Once**: The button works once per card, for the character's owners. NPCs get no card.

---

## 💥 Rolls & Damage

### Prompt / Auto-Roll Attack Damage
* **Prompt for Attack Damage**: Opens the damage roll dialog when an attack hits target AC.
* **Auto-Roll Attack Damage**: Immediately rolls damage on hit without opening a dialog.
* **Auto-Roll Flat / Static Damage**: Automatically rolls flat bonuses without opening dialogs if formulas have no dice.
* **Same as the Damage Button**: The damage belongs to the spell's or weapon's card, just like a roll from its Damage button: with D&D 5e's **Chat Card Summary** setting it is folded into that card, and the card's effects tray opens for the targets.

### Auto-Open Damage Dialog for Saves
Automatically opens the damage roll dialog when using Save-type activities that deal damage (like *Fireball*). For spells that place an area, the damage roll targets the creatures inside the newly placed area, even if other creatures were still targeted when the spell was cast. Automatically bypassed when midi-qol is active.

### Players Roll Their Own Saves
D&D 5e's Save button on a chat card rolls for every target the clicking user owns, and the GM owns every token. So when a *Fireball* hits allies and enemies, the GM's click opened a roll for each player character too. With this feature, everyone rolls for their own side, using the same button:
* **GM**: Player characters whose player is online are skipped. They're marked with a person icon in the card's target list, and a notice says who was skipped. If every target is a player character, nothing is rolled.
* **Players**: As before, the button rolls for their own tokens among the targets. If none of their tokens is a target, they get a notice instead of rolling for whatever token they have selected.
* **Rolling for someone anyway**: Click the icon left of the card's target list to switch it to *Selected*, select the tokens and click the button. That mode isn't changed by this feature.
* Works the same for the ability check buttons of Check activities.
* *Sub-setting*: **GM Rolls for Offline Players** (characters whose player isn't logged in are still rolled by the GM, default on; when off, the GM never rolls for player characters from the card).
* Disabled while midi-qol is active (midi-qol's *Player Roll Saves* and NPC save settings do this there).

### Intelligence for Weapon Attacks (Bladesong & Battle Ready)
Some features let a character attack with **Intelligence** instead of Strength or Dexterity. Their weapon attacks use Intelligence automatically whenever it gives the higher modifier, for the attack roll and the damage, and the sheet shows the matching to-hit and damage.
* **Bladesong** (Bladesinger, *Bladework*, 2024 rules): weapons the character is proficient with, while an effect named *Bladesong* is active (the feature's own effect, turned on or applied by *Invoke Bladesong*). Turning it off switches back at once. Only the 2024 Bladesong (Heroes of Faerûn) has Bladework; older items without a rules version follow the world's rules setting, and the 2014 Bladesong isn't affected.
* **Battle Ready** (Battle Smith Artificer, *Arcane Empowerment*): every magic weapon, always. No need to use the feature's *Arcane Empowerment* enchantment any more.
* **Automatic, only when better**: If Strength or Dexterity is higher, that stays. The attack roll dialog lists Intelligence as an option too, so you can still pick another ability.
* **Enchanted weapons**: Heroes of Faerûn itself enchants every weapon the character is proficient with (Unarmed Strike included) with *Bladework* while Bladesong is active, which always forces Intelligence. Weapons with that enchantment, or with Battle Ready's *Arcane Empowerment*, still use Strength or Dexterity when they're higher, since both features say you *can* use Intelligence.
* **Which attacks**: Weapon attacks that use Strength or Dexterity. Not Unarmed Strikes, natural weapons, spell attacks, or weapons set to use a spellcasting ability (e.g. a Pact Weapon).
* Works with midi-qol, which rolls with the same ability.

### Reckless Attack Automation
A creature with the **Reckless Attack** feature decides on its first attack roll of its turn without using the feature from its sheet:
* **In the attack roll dialog**, a **Reckless Attack** checkbox appears whenever the creature isn't Reckless yet. Ticking it selects **Advantage** as the default button.
* The rules expect the choice on the creature's own turn, on its first attack roll that turn, with an attack that qualifies (see below). On later attacks, off its turn, or with an attack that doesn't qualify, the checkbox is still there, unticked, and its hint says why. Tick it anyway to fix a missed choice (you forgot to tick it on your first attack) or when Foundry misjudges the attack.
* **When the dialog is skipped** (fast-forward keys, or midi-qol's fast-forwarded attacks), a short Yes / No prompt asks first, but only on the first qualifying attack of the creature's own turn. Out of combat skipped dialogs don't ask.

Attacking recklessly makes the creature **Reckless** until the start of its next turn, shown as an effect with the feature's icon:
* **Attacks against it** have Advantage (single target only).
* **Its own attacks**: under the **2014 rules**, melee weapon attacks using Strength have Advantage for the rest of that turn (thrown weapons count as ranged). Under the **2024 rules**, all attack rolls using Strength have Advantage until the start of its next turn, so opportunity attacks count too.
* The rules come from the feature item's own source (2014 or 2024), and from the world's rules setting if it has none. A 2014 Barbarian in a 2024 world follows the 2014 text.
* If the feature applies an effect of its own (for example when you still use it from the sheet), that effect counts as Reckless as well, so nothing is doubled. Attacking recklessly again removes the expired Reckless effects of earlier turns, so they don't pile up on the creature. The effect uses the system's own **until the start of your next turn** duration: it ends at the start of the creature's next turn, when combat ends, or, out of combat, as soon as game time moves on. Under the 2014 rules, out of combat its own attacks keep Advantage while the effect lasts.

Players can turn the choice off for themselves in their personal settings. The Advantage from Reckless creatures stays on.

### Brutal Strike Automation
A Barbarian with **Brutal Strike** (2024 rules, level 9) chooses it at the attack roll, together with Reckless Attack, instead of ticking a damage bonus afterwards:
* **In the attack roll dialog**, a **Brutal Strike** checkbox appears below Reckless Attack whenever the Barbarian is Reckless or the Reckless Attack checkbox is there. The rules expect it on the Barbarian's own turn, once per turn, on a Strength attack with Reckless Attack, without Disadvantage, against one target. When that isn't the case it stays unticked and its hint says why, but it can still be ticked (a misjudged ability, a forgotten choice). Since Brutal Strike needs Reckless Attack, ticking it also ticks **Reckless Attack** (the Barbarian becomes Reckless as usual), and unticking Reckless Attack unticks Brutal Strike. Ticking it gives up Advantage: **Normal** becomes the default button, and the roll is made without Advantage whichever button is clicked. Disadvantage from elsewhere stays.
* **When the dialog is skipped** (for example with midi-qol fast-forward), the Reckless Attack prompt of the first attack gets a third answer, **Reckless + Brutal Strike**. On later Strength attacks of the Barbarian's own turn, while Brutal Strike is still unused and the Barbarian is Reckless, a short Yes / No prompt asks. Players can turn that prompt off in their personal settings.
* Brutal Strike is used up for the turn by the chosen attack even when it misses. Out of combat there are no turns, so it's expected on any Strength attack with Reckless Attack.

When damage is rolled for that attack, the damage roll gets the extra damage on its own line: **1d10**, or **2d10** from level 17 (Improved Brutal Strike (2)), of the weapon's damage type. It is doubled on a critical hit. Then the player picks the Brutal Strike effect. When the player isn't logged in, the GM gets the choice. A chat message names the effect and the target. The module doesn't check whether the attack hit: if the attack hits even though Foundry counts it as a miss (cover set wrong, a forgotten bonus), just roll damage and Brutal Strike applies as usual. A miss uses up Brutal Strike as long as no damage is rolled.
* **Forceful Blow**: the chat message reminds the table that the target is pushed 15 feet and the Barbarian may follow up to half Speed without provoking Opportunity Attacks. Tokens are moved by hand.
* **Hamstring Blow**: the target's Speed drops by 15 feet. A new Hamstring Blow replaces the old one, whoever made it.
* **Staggering Blow** (from level 13): Disadvantage on the target's next saving throw. The effect stays after that save until the start of the Barbarian's next turn, as a reminder that the target can't make Opportunity Attacks.
* **Sundering Blow** (from level 13): the next attack roll against the target by another creature gets **+5**, after which the effect ends.
* At level 17 the player picks two different effects.

The effects come from the Brutal Strike feature itself when it has them (the Player's Handbook version does), otherwise the module creates its own. They end at the start of the Barbarian's next turn, or when combat ends. While this feature is on, Conditional Damage Bonuses no longer shows a Brutal Strike toggle in the damage roll dialog. Players who turn the feature off in their personal settings keep the old toggle. Changing the world setting reloads the game.

### No-Target Warning
Warns before an attack, damage or healing roll that has no target, so the hit check and the damage tray's *Targeted* mode don't come up empty.
* **In the roll dialog**: a warning line appears at the top of the attack and damage / healing roll dialogs while nothing is targeted. **Target a token while the dialog is open** and the line disappears: the roll then uses that target, for the hit check against its AC and for the targets listed on the chat card. This also applies when you switch targets while the dialog is open. Normally D&D 5e takes the targets before the dialog opens.
* **When the dialog is skipped** (Shift-click, fast-forward, damage rolled automatically): a notification says the roll had no target. In their personal settings, players can choose **Ask before rolling** instead (a *Roll Anyway / Cancel* question, only for rolls they start themselves) or **Nothing**.
* **No warning** for activities that affect Self (Second Wind, self-buffs), for damage links in text, and, by default, in scenes without tokens. The GM can choose *Always*, *When the scene has tokens* or *Only in combat*, and switch attack, damage and healing rolls off one by one.
* Targets that the roll already carries are respected: damage rolled from an attack card uses that card's targets, as before.

### Indomitable Might Automation
A creature with **Indomitable Might** (Barbarian, level 18) uses its Strength score in place of the total of a Strength check or Strength saving throw whenever the total is lower. A Barbarian with Strength 22 who rolls a 15 on Athletics gets 22.
* **Which rolls**: Strength checks, skill and tool checks made with Strength (Athletics, or any skill rolled with Strength in the roll dialog), and Strength saving throws. Success or failure against the DC follows the raised total, and the chat card adds *(Indomitable Might)* to its title when the feature applied.
* **Automatic failures stay failures**: A Strength save that fails automatically (Paralyzed, Stunned and so on, from **Condition Advantage & Disadvantage**) isn't raised.
* **Recognized Features**: Indomitable Might from the 2014 and 2024 rules, and homebrew features with that name. Give any other actor the feature with an Active Effect or flag `flags.niks-dnd5e-tweaks.indomitableMight` = `true`.
* D&D 5e can't do this with an Active Effect: its roll minimums (as used by Reliable Talent) raise the die, not the total.

### Conditional Damage Bonuses (Sneak Attack, Hex, Hunter's Mark, Great Weapon Master, Brutal Strike, Charger, Savage Attacker, Boon of Irresistible Offense & Cleave)

<img width="394" height="595" alt="image" src="https://github.com/user-attachments/assets/5a754d05-167a-472c-943e-440fb347fd5f" />

Offers seamless toggles in damage roll configuration dialogs for conditional damage bonuses.

**Shown or hidden**: a bonus is hidden only when the character doesn't have it, or when the roll is the wrong kind for it (a spell for a weapon bonus, the wrong weapon, spell school or damage type), or when the spell it needs isn't running (Hex, Hunter's Mark, *Entropic Embrace*, *Rain of Fire*, a *Death and Decay* curse). When only a situational condition fails, it is still offered, **unticked**, with an info icon. Hovering it lists the reasons: not your turn, already used this turn, no uses (Focus, Pact slot) left, not raging, not Reckless, not transformed, no natural 20, not 10 ft of movement, the target doesn't qualify. Tick it anyway to fix a misclick or when Foundry can't see the condition. Nothing is spent when a feature with no uses left is ticked. A choice made on such a roll isn't remembered for later rolls.

* **Sneak Attack**: Available for Rogues and monsters/NPCs with Sneak Attack features (e.g. Assassin, Spy) when attacking with a finesse or ranged weapon. Automatically resolves the native scale value formula (e.g. `1d6`, `2d6`, etc.) and inherits the weapon's damage type and magical properties. The toggle starts **on** only when the attack qualifies: the attack roll had Advantage, or an ally who isn't Incapacitated (or at 0 HP) stands within 5 ft of the target and the attack didn't have Disadvantage. Swashbucklers with *Rakish Audacity* also qualify when they're within 5 ft of the target, no other creature is within 5 ft of them, and the attack didn't have Disadvantage. Allies are tokens on the attacker's side (player characters always count as friendly); hidden tokens and dead creatures are ignored. Hovering the toggle shows why it starts on or off. It is always shown, so you can still turn it on yourself (an unseen attacker, a forgotten Advantage, a GM ruling). In combat it also starts off once Sneak Attack was used this turn. If the attack roll or the target can't be found, it falls back to the old behaviour: on until used this turn in combat, your last choice outside combat. **Assassinate**: Assassins add their Rogue level to Sneak Attack during the first round of combat (shown in the toggle, e.g. `+3d6 + 5`).
* **Cunning Strike** (2024 Rogue): A **Cunning Strike** dropdown under the Sneak Attack toggle lists the character's options with their cost and save, e.g. *Trip (−1d6, DEX save)*. It starts at **None** on every roll. Picking an option takes its dice off Sneak Attack before the roll (the toggle's row shows the new dice right away). Options that cost more dice than are left are greyed out. With *Improved Cunning Strike* a second dropdown appears for a second option (not the same one twice). After the damage roll, each picked option posts its own card: options with a save (*Poison*, *Trip*, *Daze*, *Knock Out*, *Obscure*, …) get the save button with your DC (8 + Dexterity modifier + Proficiency Bonus), and the condition is applied from the card's effects as usual; the others (*Withdraw*, *Stealth Attack*) post their description as a reminder. The options come from the character's features: *Cunning Strike*, *Devious Strikes*, the Thief's *Supreme Sneak*, the Assassin's *Envenom Weapons* (its envenomed Poison replaces the normal one), Heroes of Faerûn's *Strike Fear*, World of Warcraft's *Panache* and *Dashing Strikes*, and homebrew features built the same way. *Poison* shows a warning when the character carries no Poisoner's Kit. Moving with *Withdraw*, *Versatile Trickster*'s second target and other extras are left to the table. When the damage dialog is skipped, Sneak Attack is rolled without Cunning Strike.
* **Great Weapon Master (2024 Rules)**: Under 2024 (modern) rules, characters possessing the `great-weapon-master` feat gain an optional toggle when attacking with Heavy weapons to deal extra damage equal to their Proficiency Bonus (+PB), flavored with `GWM` and matching the weapon's damage type. When an active combat encounter is underway, it starts on only on the attacker's own turn; on opportunity attacks, reaction strikes, or attacks on other turns it is offered unticked, since Heavy Weapon Mastery only applies to attacks from the Attack action on your turn. Outside of combat, it starts on.
* **Brutal Strike (2024 Rules)**: Under 2024 (modern) rules, characters possessing the Brutal Strike feature (`brutal-strike` identifier) gain an optional toggle on their turn to deal extra damage from the feature's scale value (`@scale.brutal-strike.damage` in D&D 5e 6.1 content, `@scale.barbarian.brutal-strike` in older content; both are read, e.g. `1d10`, or `2d10` at 17th level) matching the weapon or unarmed strike's damage type. Not offered on spells or non-weapons; offered unticked on attacks that don't use Strength (a finesse weapon when your Dexterity modifier exceeds Strength, a bow), off your turn, and once used this turn. Defaults to disabled on every roll. Only shown while [Brutal Strike Automation](#brutal-strike-automation) is off (or turned off in your personal settings); otherwise Brutal Strike is chosen at the attack roll.
* **Charger (2024 Rules)**: Under 2024 (modern) rules, characters possessing the `charger` feat gain an optional toggle for melee attacks (melee weapons and unarmed strikes) to deal an extra `1d8` damage matching the weapon or unarmed strike's damage type. Strictly excludes ranged weapons, thrown attacks, and spell attacks. Always offered for melee attacks. During combat, the hint says when it isn't the attacker's turn, the attacker hasn't moved at least 10 feet on their current turn, or it was already used that turn. Defaults to disabled and automatically resets to disabled after use.
* **Savage Attacker (2024 Rules)**: Under 2024 (modern) rules, characters possessing the `savage-attacker` feat gain an optional toggle on weapon attacks to roll the weapon's damage dice twice and use the higher roll (evaluated seamlessly via native `{dice, dice}kh` dice pools). Enabled by default on the first eligible weapon attack of each turn, and automatically defaults to disabled for any subsequent attacks on that same turn once used.
* **Boon of Irresistible Offense (2024 Rules)**: Under 2024 (modern) rules, characters possessing the `boon-of-irresistible-offense` feat gain an optional toggle when rolling a 20 on the d20 for an attack roll. Adds flat extra damage equal to the ability score increased by the feat (determined from advancement data, or defaulting to the higher of Strength and Dexterity). Matches the attack's damage type. Enabled by default when the attack roll's d20 rolled a natural 20; offered unticked on other attacks (and when the attack roll isn't found).
* **Genie's Wrath**: Genie warlocks (with the *Genie's Wrath* or *Genie's Vessel* feature) get a toggle on attack rolls, weapon or spell (e.g. *Eldritch Blast*); off their own turn it starts unticked. Adds extra damage equal to your proficiency bonus, not doubled on a critical hit. The damage type depends on your patron, so the row has a dropdown with bludgeoning (Dao), thunder (Djinni), fire (Efreeti) and cold (Marid). Pick it once and it's remembered for that character; until then the toggle's tooltip reminds you and the row starts on bludgeoning. Enabled by default on the first attack of each turn, and starts off on later attacks that turn once used. Outside combat it is always offered.
* **Great Weapon Fighting (always on, no toggle)**: Characters with the Great Weapon Fighting fighting style (`great-weapon-fighting`, both the 2014 class feature and the 2024 feat) get it applied automatically when attacking with a melee weapon held in two hands: a Two-Handed weapon, or a Versatile weapon used in its Two-Handed attack mode. It only affects the weapon's own damage dice, not Sneak Attack, Hex, Divine Smite or other added damage. 2024 rules treat every 1 or 2 as a 3 (`2d6min3`); 2014 rules reroll each 1 or 2 once and keep the new roll (`2d6r<3`). The feature's own rules version decides which applies (older items without one follow the world setting). Critical hit dice and Savage Attacker's second roll get it too. When the damage roll doesn't know how a Versatile weapon was held (e.g. damage rolled without an attack), it isn't applied to that weapon.
* **More Automatic Damage Rules (always on, no toggle)**: These feats, spells and weapons change how damage rolls or is applied. Their own items don't do it (or only for their own activities), so the module applies them:
  * **Tavern Brawler**: your Unarmed Strike deals `1d4` instead of 1 (2014 and 2024). With the 2024 feat its damage dice also reroll 1s, including a Monk's Martial Arts die.
  * **Fists of Fury: Clean Hits** (World of Warcraft): damage dice of attacks with an Unarmed Strike or a Light weapon treat 1s as 2s.
  * **Metamorphosis: Devourer** (World of Warcraft): force damage dice treat 1s and 2s as 3s while in the Devourer form.
  * **Unholy Rune** (World of Warcraft): the rune's extra necrotic damage only applies to the first creature you hit with the weapon each turn, as written (in combat).
  * **Vorpal weapons** (*Vorpal Sword* from the 2024 DMG, *Vorpal Longsword*, *Greatsword* and *Scimitar* from the SRD): their damage ignores Resistance to Slashing damage, as written. The damage tray shows it per target, and **Apply Damage** respects it. Weapons enchanted with the 2024 *Vorpal Sword* count too. Without midi-qol only (see the midi-qol Integration Matrix).
* **Elemental Adept (always on, no toggle)**: Spell damage of the type you chose with the Elemental Adept feat treats every 1 on a damage die as a 2, critical dice included. The item doesn't store the chosen type, so put it in the feat's name in English, e.g. **Elemental Adept (Fire)** (one feat per type), also in worlds using another language. If the name doesn't say it, the owner gets a one-time notice the first time it would have applied. The type picked in a spell's damage dialog counts, so *Chromatic Orb* and *Dragon's Breath* work too.
* **Cleave Weapon Mastery (Damage Malus)**: When a player character attacks with a weapon whose Cleave mastery they have unlocked under 2024 rules (never offered for NPCs), provides a toggle for the secondary attack that removes the ability score modifier from the damage formula (unless negative). Disabled by default and strictly one-off (never remembered for subsequent rolls).
* **Hex (+1d6 Necrotic)**: Adds `1d6 necrotic` damage when hitting your hexed target while concentrating on Hex.
* **Hunter's Mark (+1d6 Force)**: Adds `1d6 force` damage when hitting your quarry while concentrating on Hunter's Mark. Rangers with **Foe Slayer** roll `1d10` instead.
* **Player's Handbook Class Features & Species Traits**: Features that add damage when you hit get a toggle too. Each one starts on only when its conditions are met; otherwise it starts off and hovering the toggle says why (see **Shown or hidden** above). Once-per-turn features start off once they were used this turn (in combat). Features with a damage type choice have a dropdown in their row. When a scale value is missing from the character, the Martial Arts die, Psionic Energy Die and Rage Damage come from the class level.
  * **Colossus Slayer** (Hunter's Prey, `+1d8`, weapon's damage type, once per turn): starts on when the target is missing hit points; hover the toggle to see why. If you switched Hunter's Prey to Horde Breaker, untick it once while it's offered and it stays off until you tick it again.
  * **Divine Strike** (Cleric, `+1d8`, `2d8` from level 14, once on each of your turns with a weapon): starts on Radiant; pick Necrotic in the dropdown.
  * **Primal Strike** (Druid, `+1d8`, `2d8` from level 15, once on each of your turns with a weapon or a Wild Shape form's attack): Cold, Fire, Lightning or Thunder; your last pick is remembered.
  * **Divine Fury** (Zealot, `+1d6` + half your Barbarian level, first weapon or Unarmed Strike hit on each of your turns while raging): Necrotic or Radiant, remembered.
  * **Frenzy** (Berserker, Rage Damage in d6s): the first Strength-based hit on your turn while raging and attacking recklessly (with **Reckless Attack Automation** or the feature's own effect).
  * **Dreadful Strikes** (Fey Wanderer, `+1d4` psychic, `1d6` from level 11, weapon hits): each creature once per turn.
  * **Elemental Epitome** (Warrior of the Elements, one Martial Arts die, Unarmed Strikes, once on each of your turns while Elemental Attunement is active): Acid, Cold, Fire, Lightning or Thunder, remembered.
  * **Lunar Form** (Circle of the Moon, `+2d10` radiant, once on each of your turns): only offered while you're in Wild Shape.
  * **Celestial Revelation** (Aasimar, `+` Proficiency Bonus, once on each of your turns, attacks and spells): starts on only while transformed. Necrotic with Necrotic Shroud, Radiant otherwise.
  * **Lifedrinker** (`+1d6` Necrotic, Psychic or Radiant, remembered): only with a weapon that carries the **Pact Weapon** enchantment from Pact of the Blade.
* **Features That Cost Uses**: These start **off** and show what's left. Ticking them spends the cost when you roll. When nothing is left or they were already used this turn, the hint says so; ticking them then adds the damage but spends nothing. If the feature's item has no uses set up (homebrew or hand-made items), it's still offered, labeled **uses not tracked**, and nothing is spent.
  * **Dread Ambusher** (Gloom Stalker, `+2d6` psychic, `2d8` from level 11, once per turn): one use of the feature.
  * **Fire's Burn** (`+1d10` fire) and **Frost's Chill** (`+1d6` cold) (Goliath): one use of the trait.
  * **Psionic Strike** (Psi Warrior, Psionic Energy Die + Intelligence modifier force, once on each of your turns with a weapon): one Psionic Energy Die.
  * **Hand of Harm** (Warrior of Mercy, Martial Arts die + Wisdom modifier necrotic, Unarmed Strikes, once per turn): one Focus Point.
  * **Eldritch Smite** (`+(1 + slot level)d8` force, once per turn): one Pact Magic slot; only with the Pact Weapon.
* **Spell Damage Bonuses**: These also appear on spells that call for a saving throw or simply deal damage (e.g. *Fireball*, *Magic Missile*), not only spell attacks.
  * **Empowered Evocation** (Evoker, `+` Intelligence modifier): Wizard spells of the Evocation school. On by default; your last choice is remembered.
  * **Disciple of Life** (Life Domain, `+` 2 + the spell slot's level): healing rolls of spells cast with a spell slot (not cantrips, rituals or innate casting). With the 2024 feature only on the turn the spell was cast: later healing from the same casting (e.g. *Aura of Vitality*) is offered unticked. Spells enchanted with the feature's own *Enchant Healing Spell* activity don't get it a second time. On by default.
  * **Radiant Soul** (Celestial Patron, `+` Charisma modifier, once on each of your turns): spells that deal Radiant or Fire damage.
* **Other Official Books** (Forge of the Artificer, Heroes of Faerûn, Ravenloft, Arcana Unleashed): these work the same way. Features without an identifier in their compendium (most Ravenloft ones, Arcane Overload) are found by name.
  * **Pull of Death** (Grave Domain, Circle of Mortality, `+1d4` necrotic, `1d6` from Cleric 11, once per turn, attacks and spells): starts on when the target is missing hit points.
  * **Polar Strikes** (Winter Walker, Frigid Explorer, `+1d4` cold, `1d6` from Ranger 11, weapon hits): each creature once per turn.
  * **Power from Pain** (Boon of Bloodshed, `+` Proficiency Bonus, the attack's damage type, once per turn): starts on only while you're Bloodied. Leave the boon's own "Power from Pain" effect disabled, or the bonus is added twice.
  * **Ominous Strikes** (Hollow Warden, Ancient Might, `+` Wisdom modifier): starts on when the target is Frightened; hover the toggle to see why.
  * **Lightning Launcher** (Armorer, Infiltrator model, `+1d6` lightning, once on each of your turns with the launcher).
  * **Guided Precision** (Cartographer, `+` Intelligence modifier, once per turn): spells from the Cartographer Spells list, or attacks against a creature outlined by your *Faerie Fire* (other attacks get it unticked).
  * **Dreaded Necrosis** (Undead Patron, Grave Touched, one extra die of the attack's necrotic damage, once per turn): only on rolls with necrotic dice; starts on only while Form of Dread is active.
  * **Perfect Poisoner** (Boon of Poison Mastery, once per turn): the poison damage dice of an attack, spell or feature roll their highest number, critical dice included. Uses the damage type picked in the dialog.
* **Spell Bonuses from Other Books**:
  * **Arcane Firearm** (Artillerist, `+1d8`): Artificer spells. On by default, since you usually cast them through the firearm.
  * **Alchemical Savant** (Alchemist, `+` Intelligence modifier, minimum 1): spells that deal Acid, Fire or Poison damage, **and healing spells**: the toggle also appears in the healing roll dialog.
  * **Arcane Conduit** (Reanimator, `+` Intelligence modifier, once per turn): Artificer Evocation and Necromancy spells. Whether the companion is within 120 ft is up to you.
  * **Power from Beyond** (College of Spirits, Empowered Channeling, `+1d6`, once per turn): Bard spells cast with a spell slot, **damage or healing**.
* **World of Warcraft**: These work the same way.
  * **Fury of the Small** (Goblin, `+` Proficiency Bonus, the attack's or spell's damage type, once per turn): against a larger creature. Starts off and spends one of its uses.
  * **Touch of the Grave** (Forsaken, `+(Proficiency Bonus)d4` necrotic, once per Long Rest): starts off and spends its use. The hit points you regain aren't automated.
  * **Death and Decay** (`+1d6` necrotic): attacks against a creature your *Death and Decay* cursed. Starts on; while the curse is on another creature on the scene, it's offered unticked.
  * **Touch of the Void** (*Entropic Embrace*, `+1d4` necrotic or healing, 1d4 more per slot level above 1st, once on each of your turns): while the spell lasts. Casting it gives you a one-minute *Entropic Embrace* effect, since the spell has none of its own.
  * **Havoc** (*Metamorphosis*, `+1d6` fire): melee weapon hits while in the Havoc form (unticked in your other forms).
  * **Rain of Fire** (`+1d6` necrotic): spell attacks against a creature inside your *Rain of Fire* (unticked while the target is outside it).
  * **Combo Strikes** (Fists of Fury feat, `+1` per earlier melee hit): Unarmed Strikes get +1 damage for each time you already hit that creature with a melee attack this turn. Hits are counted from your melee attacks against a single target whose damage was rolled, in combat. There is no AC check: an attack that hits although Foundry counts it as a miss (cover set wrong, a forgotten bonus) counts once you roll its damage.
  * *Improved Death Coil* isn't added: Death Coil's own *Extra Damage* activity is better, because that damage isn't halved on a successful save.
* **More Features That Cost Uses**: **Arcane Jolt** (Battle Smith, `+2d6` force, `4d6` with Improved Defender, magic weapons, once per turn: one use) and **Power Surge** (Arcane Overload, `+` Proficiency Bonus to an Evocation spell: its one use per Long Rest).
* **Persistent Choice Memory**: Remembers whether each bonus was toggled ON or OFF across attacks and fast-forward rolls (Cleave, Brutal Strike, and Charger are exempted and always reset to disabled by default, while Savage Attacker and Boon of Irresistible Offense always default to enabled on eligible rolls), so players can keep bonuses enabled while attacking their quarry and quickly toggle them off when striking other creatures or after expending their once-per-turn benefits.
* **Live Reactive Preview & Zero-Layout-Shift**: Toggling bonuses or changing weapon damage types in the dialog updates the formula line, dice preview, and Sneak Attack/GWM/Brutal Strike/Charger/Boon of Irresistible Offense damage types in real time. If the weapon's base damage has no damage type, generic bonuses remain untyped (matching the weapon) rather than falling back to piercing damage, and untyped damage parts are cleanly labeled as **Pure** with their corresponding damage icon instead of generic "Formula". Inactive bonus formula rows are stably preserved and cleanly greyed out with disabled inputs, eliminating window jumping and layout shifts.
* **Critical Hit Doubling**: Automatically doubles bonus dice on critical hits according to 5e rules, while properly preventing weapon-specific extra critical dice (e.g. Savage Attacks or Brutal Critical) from duplicating onto conditional damage pools. Flat bonuses like GWM and Boon of Irresistible Offense do not duplicate.
* **Detailed Breakdown Integration**: Labels each bonus distinctly (`Sneak Attack`, `Assassinate`, `Hex`, `Hunter's Mark`, `GWM`, `Brutal Strike`, `Charger`, `Savage Attacker`, `Boon of Irresistible Offense`, `Divine Strike`, `Colossus Slayer` and the other feature names) with proper damage type icons in the Detailed Roll Breakdown Overlay, and explicitly labels damage type headers as subtotals (e.g. `PIERCING TOTAL 8`, `FORCE TOTAL 5`) across multi-damage cards.

### Prevent Rolling as Group Actors
Prevents players controlling group or exploration party tokens from accidentally rolling as the group actor. Automatically redirects the roll context to their assigned character sheet with accurate ability modifiers and proficiency.

### Player Damage Prompt
Whispers a breakdown of damage resistance, vulnerability, and immunity per 2024 rules with an interactive Apply button. Supports Graze weapon mastery, saving throw half-damage, healing, and temp HP. The breakdown uses the system's own damage calculation, so it matches what is applied, including magical weapons bypassing resistance. The attack total and critical hit come from the attack rolled from the same card; a damage roll that isn't linked to an attack (rolled from the sheet, for example) shows no attack. Effects that let an attack ignore resistance, immunity or vulnerability (or turn immunity into resistance) are respected by both the breakdown and the Apply button.

### Thrown Attack Mode
When you attack with a weapon that has the Thrown property (*Dagger*, *Handaxe*, *Javelin*, *Spear*…), the roll dialog starts in the attack mode that fits the distance to your target: *Thrown* when the target is out of the weapon's melee reach (5 feet, 10 feet with Reach), and the melee mode when it is within reach. An *Off-Hand* attack becomes an *Off-Hand Throw* and back. You can still change the mode in the dialog, and when the dialog is skipped the attack is rolled in that mode.
* Only checked when the attack has exactly one target.
* With midi-qol, a mode a macro hands to the workflow is kept.

### Thrown Weapon Removal Choice
dnd5e takes a thrown weapon out of the inventory (quantity −1) with every throw. With this feature the attack roll dialog has a **Remove Thrown Weapon** checkbox while a *Thrown* attack mode is selected, off by default: the weapon stays in the inventory unless you tick it.
* **No dialog**: Attacks rolled without the dialog (fast-forward, midi-qol) keep the weapon too.
* Weapons with the *Returning* property never lose quantity, so they get no checkbox. Ammunition is spent as usual.

### Healer Feat Automation
Automates the 2024 *Healer* feat from the Player's Handbook.
* **One Battle Medic entry**: Using the feat no longer asks for the die size. With one creature targeted, it uses the healing activity matching that creature's largest remaining Hit Point Die, so a Fighter is healed with a d10.
* **The target's die**: The healing roll always uses the target's largest remaining Hit Point Die and rerolls 1s, whichever die the activity names. A target without Hit Point Dice left can't be healed this way. Without exactly one target, the activity's own die is rolled and nothing is spent.
* **Spent when applied**: Applying the healing (from the card's damage tray, the right-click menu or midi-qol) spends one of the target's Hit Point Dice of that size and one use of the healer's Healer's Kit. An empty kit is used up as usual. Each roll spends only once, and the card shows what was spent. A GM must be connected.
* **Healer's Kit**: A warning shows when the healer has no Healer's Kit with uses left. The healing can still be rolled and applied.
* **Healing Rerolls for Spells**: Healing spells cast by a creature with the feat reroll 1s on their healing dice (sub-setting). Temporary Hit Points aren't affected.
* Only the 2024 feat counts (by its source rules, or by the world's rules when the feat has none).

### Life Domain Automation
Automates the Life Domain Cleric's healing features (2014 and 2024). *Disciple of Life* is part of the [Conditional Damage Bonuses](#conditional-damage-bonuses).
* **Supreme Healing**: Healing dice of spells cast with a spell slot roll their highest number (the dice show it). Temporary Hit Points and bonus dice from other features aren't changed. Cantrips, rituals and innate casting aren't affected.
* **Blessed Healer**: After you cast a healing spell with a spell slot that targets at least one creature other than you, you regain 2 + the slot's level Hit Points right away, once per casting. A short chat card shows it. Target the creatures before casting (areas placed with *Auto-Target Tokens in Spell Templates* count).
* Each can be turned off with its sub-setting.

### Arcane Ward Automation
Automates the School of Abjuration wizard's *Arcane Ward* and *Projected Ward* (2014 and 2024), using the ward Hit Points on the Arcane Ward feature (its uses).
* **Creating and Recharging**: The first Abjuration spell you cast with a spell slot after a Long Rest creates the ward at its full Hit Points (2 × wizard level + Intelligence modifier). Later Abjuration spells cast with a spell slot restore 2 × the slot's level Hit Points, up to the maximum. Cantrips, rituals cast without a slot and innate casting don't count. A short chat card whispered to you and the GM shows it. The feature's own buttons (*Expend Spell Slot for Ward* and so on) keep working.
* **Absorbing Damage**: When you take damage, the ward takes it first, up to its Hit Points, after resistances and vulnerabilities and before temporary Hit Points. The rest goes to your temporary Hit Points and Hit Points as usual. A whispered note shows how much the ward absorbed and what's left.
* **Projected Ward**: When a creature you can see within 30 feet takes damage, and you have Projected Ward, ward Hit Points left and your Reaction, a card whispered to you offers to absorb the damage. Clicking it gives the creature back the damage the ward can take (Hit Points first, then temporary Hit Points) and takes it off the ward. In combat this uses your Reaction: no further cards until your next turn starts. With midi-qol, its Reaction marker counts too. Needs a connected GM. Can be turned off with the **Projected Ward Prompt** sub-setting.
* *Spell Resistance* (level 14) is part of [Magic Resistance Automation](#magic-resistance-automation).

### Healing Roll Context Menu
Adds **Apply Damage**, **Apply Healing** and **Apply Temp HP** to the right-click menu of healing roll chat cards. Takes effect after reloading.

### Weapon Mastery Automation
Automatically handles weapon masteries when player characters (and NPCs given masteries by [Nik's NPC Weapon Masteries](https://github.com/nschoenwald/niks-npc-weapon-masteries)) deal damage with mastery weapons:
* **Applied on Damage Roll**: Sap, Slow and Vex are applied when the weapon's damage is rolled against its targets (not on the attack roll), using the mastery chosen for that attack.
* **Topple (Applied with the Damage)**: When the damage of a Topple attack is applied to a creature (from the damage card, the Player Damage Prompt or midi-qol), it makes a Constitution saving throw against DC 8 + the attack's ability modifier + the attacker's Proficiency Bonus. On a failure it has the Prone condition. By default the creature's owners get a prompt card with a save button, and the roll dialog opens right away for the creature's player (or for the GM if no owner is online), just like concentration saves. The card shows the outcome once the save is rolled, and stays clickable if the dialog is closed. The GM can switch to the prompt card only, or to rolling the save automatically. If a creature spends a Legendary Resistance on the failed save (the system's Resist button on the save card), Prone is removed again and the prompt card says so. Creatures that are already Prone aren't asked, and applying the same hit twice doesn't ask again.
* **Who Uses It**: Player characters with the weapon's mastery. NPCs only with [Nik's NPC Weapon Masteries](https://github.com/nschoenwald/niks-npc-weapon-masteries), which gives NPCs their weapons' masteries (optionally only from a minimum Challenge Rating); the **Cleave** toggle and **Graze** damage prompts then work for those NPCs as well.
* **Sapped (Weapon Mastery)**: Target creature gains Disadvantage on its next attack roll before the start of the attacker's next turn. Automatically expires once the sapped creature rolls an attack, or at the start of the attacker's next turn.
* **Slowed (Weapon Mastery)**: Reduces target creature's Speed by 10 ft across all movement modes (via native movement bonus). Automatically expires at the start of the attacker's next turn.
* **Duplicate Prevention**: Creatures cannot have duplicate Sap or Slow effects applied simultaneously; hitting a target multiple times with Slow weapons caps the reduction at 10 ft.
* **Durations**: Sap and Slow use the system's own **until the start of the source's next turn** duration, so the effect shows how long it lasts. Out of combat they end as soon as game time moves on, and lingering effects are cleaned up when combat ends.
* **Vex**: When you hit a creature with a Vex weapon and deal damage, you get a **Vex: <creature>** effect. Your next attack roll against that creature, with any weapon or spell, has Advantage, and the effect is used up by that roll whether it hits or misses. It ends at the end of your next turn (out of combat: when game time moves on). Hitting the same creature again refreshes it; several creatures each get their own effect. Advantage is only added to attacks with a single target.
* *Sub-settings*: Topple saving throw (prompt and open the roll dialog, prompt card only, or roll automatically) and configurable active effect icons for Sap, Slow and Vex.

---

## 🌀 Conditions & Effects

### Prone Rules
The system only stops Prone creatures from flying, climbing or swimming. This feature adds the rest of the Prone rules. Each rule can be turned off on its own:
* **Crawl While Prone**: A Prone token switches to the **Crawl** movement action, and back to what it used before once it stands up. Walking while Prone costs 1 extra foot per foot, just like crawling, so a creature with 30 ft of Speed can crawl 15 ft. Follows the system's *Movement Automation* setting: with automation off, movement costs are left alone.
* **Standing Up Costs Half Speed**: Removing Prone on the creature's own turn in combat costs half its Speed (rounded down). The cost is added to the first step the creature takes after standing up, so the ruler shows it and the system's speed limit counts it. Undoing that move gives the movement back, and the next move pays it again. A player can't remove Prone without enough movement left this turn (or with a Speed of 0) and gets a message instead; the GM gets a warning but can still remove it. Outside combat, or on another creature's turn, standing up is free.
* **Prone Attack Rolls**: A Prone attacker has Disadvantage on attack rolls. An attack roll against a Prone creature has Advantage if the attacker is within 5 feet of it (measured between the closest spaces, including height), and Disadvantage otherwise. Both apply together, so a Prone creature attacking a Prone creature next to it rolls normally. The roll dialog opens with the right mode already selected. Only applied when the attack has a single target. Switched off while Automated Conditions 5e or midi-qol's optional *Condition Rules* are active, which handle this themselves.

### Condition Advantage & Disadvantage
The system applies the movement, check and save parts of conditions, but not what they do to attack rolls, critical hits or Strength and Dexterity saves. This feature adds the Advantage and Disadvantage, so the roll dialog opens with the right mode already selected. When both apply, they cancel out as usual. Rules that depend on the target are only applied when the attack has a single target. Each condition can be turned off on its own:
* **Blinded & Invisible**: A creature that can't see its target attacks with Disadvantage. An attack against a creature that can't see the attacker has Advantage. Blinded creatures can't see anyone, and Invisible creatures can't be seen. *Blindsight* sees through both, and *Truesight* and *See Invisibility* see Invisible creatures, each only within its range. Walls and light aren't checked. Without a single target, a Blinded attacker still has Disadvantage and an Invisible one Advantage.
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
* **Recognized** by the identifier `pack-tactics` or the name *Pack Tactics*. Homebrew: actor flag `flags.niks-dnd5e-tweaks.packTactics` = `true`.

### Condition Save Advantage
Traits, features, items and spells that give Advantage on saving throws to avoid or end a condition apply it to the roll.
* **Sources**: *Brave*, *Fey Ancestry*, *Dwarven Resilience*, *Duergar Resilience*, *Psychic Defenses*, *Beguiling Twist*, *Steel Will*, monster traits (*Dark Devotion*, *Poison Tolerant*, *Multiple Heads*, …), *Necklace of Adaptation*, *Periapt of Health*, *Belt of Dwarvenkind*, and species traits from Forge of the Artificer and World of Warcraft. *Susceptible to Charm* gives Disadvantage. Items count only while equipped (and attuned when required).
* **Effects on the creature**: *Antitoxin*, *Protection from Poison*, *Aura of Purity* and *Countercharm* count while their effect is on the creature.
* **Which saves**: The condition comes from the effects the save's spell or feature applies (Hold Person → Paralyzed, Cause Fear → Frightened, a poison → Poisoned). Saves from [Repeat Saves at End of Turn](#repeat-saves-at-end-of-turn) are checked against the effect they would end. A save without such an effect gets nothing.
* **Homebrew**: actor flags `flags.niks-dnd5e-tweaks.conditionSaveAdvantage` / `conditionSaveDisadvantage` with condition ids, comma-separated (e.g. `charmed, frightened`).

### Ranged Attacks in Close Combat
When you make a ranged attack roll (with a ranged or thrown weapon, a spell, or any other ranged attack) while an enemy is within 5 feet of you, the roll has Disadvantage, so the roll dialog opens with it already selected. It works without a target.
* **Enemies**: Tokens with the opposite disposition: Hostile and Secret tokens are enemies of Friendly and Neutral ones, Friendly tokens are enemies of Hostile ones. Tokens hidden by the GM, objects such as vehicles, and creatures at 0 HP don't count.
* **Can see you, not Incapacitated**: An enemy who is Blinded (without Blindsight), can't see you because you are Invisible, or stands behind a wall doesn't count. Neither does one that is Incapacitated, Paralyzed, Petrified, Stunned, Unconscious or Dead. Light isn't checked.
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
Automatically tilts tokens 90° clockwise when given the Prone or Unconscious condition (90° counter-clockwise for Dead), and restores them to 0° on recovery. Fully compatible with locked rotation and unlinked tokens.

### Auto-Roll / Prompt Concentration Saves
Prompts or rolls concentration saves (DC 10 or half damage) when a concentrating creature takes damage. It follows the system's own rules for when a save is due, so no save is rolled when the system skips one (for example when a Wild Shape or Polymorph ends, or when only the creature's maximum HP drops). A creature reduced to 0 HP isn't asked for a save either.
* **Player Ownership**: Prompts are delivered directly to the connected player owning the character.
* **Concentration Badges**: Chat cards feature an interactive **"Concentrating on: [Spell]"** badge with sheet shortcuts.
* **One-Click End**: Appends an **End Concentration** button directly to roll cards. It switches to "Concentration Ended" for everyone as soon as concentration ends, however it ended.
* **Boon of the Iron Mind**: Automatically exempts characters with *Unshakable Focus*.
* *Sub-settings*: **Fast-Forward Rolls** (NPCs Only, All, Players Only, Never), **Auto-End Concentration on Failure**.

### Mage Slayer: Concentration Disadvantage
Deals damage to a concentrating creature from an attacker with the Mage Slayer feat -> concentration save is automatically rolled with Disadvantage (or cancels with Advantage). Fully synchronized across clients and supports unlinked tokens. The disadvantage applies only to the next concentration save, and it lapses if no save is rolled within 2 minutes of the damage.

### Auto-End Concentration & Class Features
* **Auto-End Concentration**: Ends concentration when gaining Incapacitated, Unconscious, Dead, Paralyzed, Petrified, or Stunned (respecting Boon of the Iron Mind rules). Works for each unlinked token separately, even when several fall at once.
* **Auto-End Class Features**: Automatically ends Barbarian Rage, Wrath of the Sea, Starry Form, Bladesong, Cloak of Shadows, Superior Defense, Unbreakable Majesty, Elemental Attunement, Draconic Flight, Divine Sense, Animated Shield, Form of Dread, Wrath of the Wild, Eerie Token's Remote Viewing, Boon of the Bright Sun, Shadowform on incapacitating conditions. Persistent Rage (level 15+) and the 2014 Rage only end on Unconscious or Dead. Remote Viewing ignores the Incapacitated condition it gives you, and ending it destroys the token as the rules say. Effects these features put on other creatures, Wild Shape and summons aren't ended. Effects are disabled rather than deleted. Starry Form from the Player's Handbook content 3.0 (where you pick the constellation when assuming the form) is ended the same way as dismissing it, so the next use starts the form again. Wrath of the Sea only puts an effect on the druid from level 10 (Stormborn); below that there is nothing on the druid to end. Works for each unlinked token separately, even when several fall at once.

### Magic Resistance Automation
Creatures with **Magic Resistance** automatically roll saving throws against spells and magical effects with Advantage. Works when the save is rolled from a spell's or feature's chat card (including inline save links in chat). The roll dialog opens with Advantage pre-selected, and Disadvantage still cancels it out as usual.
* **Recognized Features**: Magic Resistance (monsters, Yuan-ti, Satyr), Spell Resistance (School of Abjuration, spells only), Gnome Cunning (2014, Intelligence, Wisdom and Charisma saves only) and an equipped, attuned Mantle of Spell Resistance (spells only). Homebrew features named "Magic Resistance" or "Spell Resistance" are recognized too.
* **Spell Resistance Damage**: Creatures with the Abjurer's Spell Resistance also have resistance to the damage of spells, shown in the damage tray and applied with the damage (also from the Player Damage Prompt and the chat card's right-click menu). Damage types they already resist aren't halved again. Can be turned off with the **Spell Resistance Damage** sub-setting. With midi-qol, give the creature midi-qol's spell damage resistance instead.
* **Homebrew Flag**: Give any actor Magic Resistance with an Active Effect or flag `flags.niks-dnd5e-tweaks.magicResistance` = `true` (spells and magical effects) or `spell` (spells only).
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
| *Crusher* (critical hit) | Attack rolls against the creature have Advantage. |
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
* **Homebrew**: give any effect the flag `flags.niks-dnd5e-tweaks.combatMark` with the rule's id (the item identifier in the table, e.g. `faerie-fire`, `vow-of-enmity`, `goading-attack`, `blur`) to make it work the same way. The source of the effect is the creature whose item applied it.
* **Not automated**: *Sanctuary*, *Mirror Image* and the Charmed / Frightened part of *Protection from Evil and Good*.

### Target-Aware Activity Choice
*Toll the Dead* picks its activity from the target instead of asking: d12 damage against a creature that is missing any Hit Points, d8 against one at full Hit Points.
* **Needs** a single target. With none or several, the activity dialog opens as usual; Shift-click still skips it.

### Last Charge Roll
When a wand, staff or rod spends its last charge, the d20 from its description is rolled and posted to chat with the outcome.
* **On a 1**: the message says what happens (crumbles, vanishes, becomes nonmagical, or the Staff of Power keeps only its +2). The item isn't deleted or changed: apply it as the table decides.
* **On a 20**: the *Staff of Power* (1d8 + 2) and the *Staff of the Magi* (1d12 + 1) regain charges automatically.
* **Recognized**: the official wands, staffs and rods by identifier, items whose English description says to roll a d20 after the last charge, and homebrew items with the flag `flags.niks-dnd5e-tweaks.lastCharge` (`"destroyed"`, `"nonmagical"` or `true`). Recharging and resting don't trigger it.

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
* **Recognized Effects**: effects from a spell with the identifier `holy-aura` (or named "Holy Aura"), effects named "Holy Protection" or "Holy Aura", and any effect with the flag `flags.niks-dnd5e-tweaks.holyAura`.
* **Not Affected**: attacks with several targets at once (one roll can't have Disadvantage for some targets only).

### Evasion Automation
A creature with **Evasion** takes no damage when it succeeds on a Dexterity save against damage that a save halves, and only half damage when it fails.
* **Who Benefits**: creatures with the Evasion or Leading Evasion feature (identifier `evasion` or `leading-evasion`), including monsters, and any creature with the flag `flags.niks-dnd5e-tweaks.evasion`. Not while Incapacitated or at 0 HP.
* **Damage Tray**: the chat card's tray shows the reduced damage as soon as the creature has rolled its save. If you change the multiplier by hand, your choice wins.
* **Player Damage Prompt**: creatures with Evasion get Half (failed save) and 0 (saved) buttons instead of Full and Half.
* **Saves With a Choice of Ability**: the tray checks which ability the creature actually rolled. The Player Damage Prompt only adjusts its buttons for Dexterity-only saves.
* **Not Automated**: Leading Evasion's option to share the benefit with creatures within 5 feet.

### Death Ward Automation
The first time a creature under **Death Ward** would drop to 0 HP, it drops to 1 HP instead, the spell's effect is removed, and a chat message says so.
* **Recognized Effects**: the effect the spell applies (named "Protection from Death" in the 2024 Player's Handbook, or "Death Ward"), effects that come from a spell with the identifier `death-ward`, and any effect that sets the flag `flags.niks-dnd5e-tweaks.deathWard`.
* **Undead Fortitude**: a creature with both uses Death Ward first and doesn't roll.
* **Not automated**: the second part of the spell, which negates effects that kill instantly without dealing damage. Remove the effect by hand when that happens.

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
* **Casting Is Left Alone**: Creatures already inside when the spell is cast are handled by the spell's own cast activity and aren't triggered again by the area.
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

### Effects Only on Failed Saves
D&D 5e lets each effect of a Save activity be set to **Always Apply** (Activity sheet → Effect tab → the effect's settings). Without it, the effect is meant only for creatures that fail the save, but the effect tray's **Apply** button gives it to every target anyway. With this feature on, targets that succeeded on the save are skipped: *Faerie Fire* only outlines the creatures that failed their Dexterity save.
* Effects with **Always Apply** still go to everyone. The official content already sets this where the rules want it (*Flesh to Stone*'s first effect, *Otto's Irresistible Dance*'s short dance).
* Targets that haven't rolled their save yet still get the effect, so roll the saves first.
* A notification lists who didn't get an effect.
* Disabled while midi-qol is active (midi-qol applies save effects only on failed saves itself).

### Repeat Saves at End of Turn
When a creature's turn ends in combat, each effect on it that it repeats a save against gets a saving throw prompt: *Hold Person*, *Hold Monster*, *Slow*, *Confusion*, *Blindness/Deafness*, *Crown of Madness*, *Tasha's Hideous Laughter*, *Eyebite*, *Sunburst*, *Power Word Stun*, *Ray of Enfeeblement*, *Synaptic Static*, *Wrathful Smite* and *Blinding Smite* (2014 and 2024), and creature abilities, magic items and spells from other books worded the same way (for example a Gelatinous Cube's Engulf, Paralyzing Breath, Spores, Scare, Rod of Lordly Might, Pipes of Haunting, Yellow Mold, or World of Warcraft's *Shadow Word: Pain* and *Curse of Agony*).
* **The Save**: The card, whispered to the creature's owners, has a save button with the effect's ability and DC (the caster's current save DC). By default the roll dialog also opens for the creature's player, or for the GM when no player owner is online, as with concentration saves. The GM can switch to the card only, or to rolling automatically.
* **The Result**: A success ends the effect on that creature (together with the other effects of the same casting on it); the card shows the result. A Legendary Resistance spent on a failed save ends it too.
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

### Self Effect Application Prompt
When using self-buff abilities (*Rage*, *Divine Favor*, *Mirror Image*) or targeting self with spells (*Haste*, *Bless*, *Shield of Faith*, *Blur*), whispers a chat card with one-click **Apply** and **Undo** buttons. The effect tray of the activity's own chat card starts collapsed, since the whispered card takes over applying the effects.
* Full concentration linking: automatically attaches concentration dependency (`flags.dnd5e.dependentOn`), properly preserving separate concentration tracking and terminating when concentration breaks.
* Seamless compatibility with **Automated Conditions 5e (AC5e)** dynamic condition flags.
* *Sub-setting*: **Always Prompt Features** (names like `Mage Armor`).
* *Sub-setting*: **Automatically Apply Effects** (default on): applies the effects in the **Auto-Apply Effects** list directly. When off, those effects get a normal **Apply** button instead, and the list is kept.
* *Sub-setting*: **Auto-Apply Effects** (effect names; the default covers self-only class and subclass features, feats, species traits and self-only spells from the Player's Handbook, such as `Rage`, `Bladesong`, `Innate Sorcery`, `Dodging` and `Dashing` (Patient Defense, Step of the Wind), `Divine Favor` and `Imperceptible Barrier`): matching effects are applied directly to the source token. The chat card is still posted, showing them as applied with an **Undo** button.
* Both name lists are edited in the settings dashboard with an **Edit List** button that opens a pop-out editor: search the list, add entries (Enter, or paste several separated by commas), remove them individually, or reset to the defaults. Lists are kept sorted alphabetically without duplicates.

### Self-Targeted Activities Target Self
Players often still have an enemy targeted from their last attack when they use an ability that only affects themselves (*Second Wind*, *Rage*, *Bladesong*). D&D 5e then lists that enemy on the chat card, and the **Targeted** mode of the damage, healing and effect trays points at it. With this feature on, abilities whose target is **Self** list the user's own token instead, on the usage card and on their damage, healing and formula rolls.
* The user's own targets are not changed, so they can go straight back to attacking the same enemy.
* If the user's token isn't on the viewed scene, the cards list no targets.
* Bypassed while midi-qol is active (midi-qol already targets the user's own token for these abilities).
* *Sub-setting*: **Show Notification** (default on): tells the user when their targets were replaced.

### Disable Active Effect Expiry
Stops D&D 5e from ending and deleting Active Effects on its own (out of combat, at the end of combat, on a rest, and at turn-based expiry). Effects stay until you turn them off or remove them. Off by default.

---

## 🛠️ Silent System Patches
 
Patches are zero-configuration, always-on fixes for confirmed upstream system or core bugs:
* **Skill Tooltip Overlap**: Fixes character sheet skill and tool list reference tooltips appearing directly on top of neighboring rows, ensuring clickable links remain unobstructed.
* **Free Cast Spell Level Picker**: Spells that are never cast with a spell slot (e.g. *Mystic Arcanum*, feat or innate spells cast with item uses) no longer show the **Cast at Level** choice in the usage dialog and are cast at their base level. Follow-up activities of spells cast with a slot (e.g. *Moonbeam*'s damage) keep it, so you can pick the level the spell was cast at.
* **Pact Magic Formula Scaling**: Dynamically corrects damage and healing formulas for Pact Magic spells to reflect the caster's pact slot level in sheet inventory rows and activity tables.
* **Damage Application Tray Grouping**: Prevents an upstream D&D 5e system TypeError (`token.getGroupingKey is not a function`) when rendering damage application trays for targets resolved via actor UUID or unplaced tokens.
* **Animated HP Bars**: Foundry VTT V14 smoothly animates token resource bars when their values change, but the D&D 5e HP bar skipped the animation and jumped straight to the new value. HP bars (including temporary HP and temporary max HP) now slide to their new value and colour like every other bar.
* **Untyped Healing**: A heal activity whose healing part has no type selected (common on imported or hand-made items) was rolled as untyped, and D&D 5e treated it as damage: the tray offered **Apply Damage** and hurt the target. Such healing now rolls as Healing. Healing rolls already in chat are fixed too and apply as healing.
* **Roll Dialogs Off-Screen**: Roll dialogs open where you click. When a dialog grew after opening (for example once its dice images loaded), its buttons could end up below the bottom of the screen until you dragged it up. Dialogs that grow are now moved back up so they stay fully visible. A dialog you dragged somewhere stays where you put it.
* **Region Effects on Deleted Tokens**: Deleting an unlinked token (such as a slain enemy) that stood in an area applying an effect, like the halved speed of *Spirit Guardians*, showed the error "undefined id [...] does not exist in the EmbeddedCollection collection". D&D 5e tried to remove the effect from the token after it was already deleted. Unlinked tokens are now skipped there; linked tokens still lose the effect as before. The same fix for Foundry's own Apply Active Effect behavior is in Nik's Foundry Tweaks.
* **Heroes of Faerûn Bladesong**: Heroes of Faerûn enchants each of a Bladesinger's weapons with *Bladework* separately when Bladesong starts, and removes the enchantments one by one when it ends. Every step redrew the character sheet and recalculated the character on every connected client, so the game stuttered. All weapons are now enchanted and freed in a single request, with one redraw.

---

## ⚙️ Settings Dashboard & Personal Preferences

All features are managed in the shared **Settings Dashboard** of [Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks#️-settings-dashboard--personal-preferences), opened from *Configure Settings → Nik's Foundry Tweaks → Configure Module*. Nik's DnD5e Tweaks has no section of its own in Configure Settings any more. The dashboard holds the features of both modules in one window, one row per feature; the open feature panel says which module it comes from. Rolls & Damage and Conditions & Effects are categories of their own; everything else joins the shared UI & Visuals, Canvas & Tokens, Combat Flow and Utilities & Debug categories. Summons, companions and level-up features are under *Combat Flow → Summons, Companions & Leveling*, and fixes for system problems (Fix Pact Magic Formula Scaling, Suppress Bloodied Condition on Dead Tokens) under *Utilities & Debug → Fixes*. Every feature is tagged as Interface, Workflow, Rules or Fix, which the dashboard's kind filters and presets use. Each player's own choices sit inside the feature under **On your screen**.

* **Personal settings that override the GM's**: For Chat Card Styling Improvements, Item Sheet Attunement Tag, Item / Spell Add: Choice Dialog, Spell Slots Expend Left to Right, Hidden Column Indicator, Roll Mode Highlight, Cursor Keyboard Hints, Template Placement Controls HUD, Enhanced Summoning Placement HUD and Token HUD Condition Palette, each player chooses **Use World Setting** (default), **On** or **Off**, so they can also turn these on when the GM left them off. All other personal settings only turn a feature off for that player, because the GM's choice matters for the whole table (rules, automation, shared templates, or what players learn about NPCs).
* **Search, filters, New badges, personal choices, Export / Import**: see the dashboard description in Nik's Foundry Tweaks. Exports made before 14.70.0 can still be imported; the settings that moved are restored in Nik's Foundry Tweaks.
* **Deep links**: Some features link straight to their settings, e.g. the gear in the Token HUD's status palette. Macros can do the same with `game.modules.get("niks-dnd5e-tweaks").api.openSettings("settingKey")`.
* **Unavailable Settings**: Features that turn themselves off because another module handles the job are greyed out and locked, with a badge naming that module. This covers midi-qol (template auto-targeting, template grid snapping, attack damage prompts / auto-rolls, auto-open damage for saves), Automated Masteries 5e (Weapon Mastery Automation), Automated Conditions 5e or midi-qol's Condition Rules (Prone Attack Rolls, Condition Advantage & Disadvantage), Automated Conditions 5e or midi-qol's Nearby Foe rule (Ranged Attacks in Close Combat), and Automated Conditions 5e or midi-qol's Check Range mechanic (Long Range Disadvantage). Your stored choice is kept for when that module is turned off.
* **Debug Mode**: One switch in Nik's Foundry Tweaks (Utilities & Debug) turns on diagnostic logging for both modules.

---

## 🤝 Module Compatibility

Nik's DnD5e Tweaks includes built-in compatibility guards to ensure conflict-free operation:

### midi-qol Integration Matrix
When [midi-qol](https://gitlab.com/tposney/midi-qol) is detected, features that would do the same job as midi-qol step back, and features midi-qol doesn't cover keep working inside its workflows:

| Feature | Behavior with midi-qol |
|---|---|
| **Auto-Open Damage for Saves** | **Disabled** (midi-qol handles save damage workflows). |
| **Alert Initiative Swap** | **Compatible**. midi-qol's *Auto Reroll Initiative* each round doesn't offer a swap; rolls made through the tracker or sheet do. |
| **Initiative Recovery** | **Works**. Recovery happens when initiative is set, whoever rolls it. |
| **Ammunition Recovery** | **Works**. midi-qol attacks spend ammunition through dnd5e's attack roll, which is where it is counted, including midi-qol's own count of ammunition spent per attack. |
| **Healer Feat Automation** | **Compatible**. Healing that midi-qol applies spends the Hit Point Die and the kit use, like healing applied from the card. |
| **Life Domain Automation** | **Compatible**. Supreme Healing and Blessed Healer work in midi-qol workflows the same way. |
| **Arcane Ward Automation** | **Compatible**. The ward absorbs damage midi-qol applies, and Projected Ward is offered after it. midi-qol's damage card still shows the damage before the ward, and undoing damage there doesn't give the ward its Hit Points back. |
| **Summon Initiative** | **Compatible**. With midi-qol's *Auto Reroll Initiative*, followers are put back on their summoner's initiative after each reroll. A companion's attacks in a shared turn don't count as opportunity attacks, but midi-qol's action-used marker isn't set for the companion. |
| **Prompt / Auto-Roll Attack Damage** | **Disabled** (use midi-qol's *Auto Roll Damage*). Auto-rolling static damage without a dialog still works. |
| **Auto-Roll Concentration Saves** | **Bypassed** when midi-qol's *Force a concentration save* is set to *Chat Message + Auto Roll* or *Roll Concentration Item*. With *Chat Message Only* or *Never*, this feature rolls the save as usual. Prompts are no longer redirected to players while midi-qol handles concentration, and concentration isn't ended twice when midi-qol's *Remove concentration on failed save* is on. Boon of the Iron Mind still skips the save. |
| **Effects Only on Failed Saves** | **Disabled** (midi-qol applies save effects only to creatures that failed). |
| **Remove Areas When Concentration Ends** | **Compatible**. Areas that a midi-qol macro linked to the concentration are removed by D&D 5e itself; the card can still restore them. |
| **Repeat Saves at End of Turn** | **Compatible**. Effects with a midi-qol *OverTime* change are left to midi-qol, which rolls those saves itself. |
| **Apply Attack Effects with Damage** | **Disabled** (midi-qol applies an attack's effects to the creatures it hits). |
| **Players Roll Their Own Saves** | **Disabled** (midi-qol's *Player Roll Saves* and *Roll NPC Saves* decide who rolls). |
| **Self Effect Application** | **Bypassed** if midi-qol auto-applies item effects. |
| **Self-Targeted Activities Target Self** | **Disabled** (midi-qol already uses the actor's own token for self-targeted activities). |
| **Player Damage Prompt** | **Bypassed** if midi-qol auto-applies damage, and for damage rolled inside a midi-qol workflow. |
| **Auto-Apply Status at 0 HP** | When midi-qol's *Add Dead/Unconscious* is on, midi-qol picks the 0 HP status (and marks defeated if its settings say so). This feature still escalates to Dead after three failed death saves, cleans up on healing and removes tokens from combat. |
| **Snap Templates to Grid Intersections** | **Disabled** (use midi-qol's *Template Grid Snapping*). |
| **Auto-Target Tokens in Spell Templates** | **Disabled** (midi-qol targets templates itself). |
| **Rules-Accurate Cones on Square Grids** | **Disabled** (midi-qol targets cones from its own cone shape, which would not match the squares). |
| **Grid-Based Templates** | **Works**: midi-qol targets the grid-based template shape. |
| **Remove Instantaneous Templates on Turn Change** | **Works**. With midi-qol's *Auto remove instantaneous templates* on, midi-qol already deletes them right after the roll. |
| **Weapon Mastery Automation** | **Works** with midi-qol workflows: Sap, Slow and Vex are applied to the targets midi-qol says were hit, and Topple asks for its save when midi-qol applies the damage. If midi-qol's own Weapon Mastery automation (through CAT) is set up for a character, Sap, Slow, Topple and Vex step aside for that character, since midi-qol applies those masteries itself. |
| **No-Target Warning** | **Warning only**. midi-qol takes the targets when the activity is used, so targeting in the open dialog doesn't change the roll, and the warning doesn't say it would. The *Ask before rolling* choice falls back to the notification. To block rolls without a target, use midi-qol's *Requires Targets*. |
| **Brutal Strike Automation** | **Works** with midi-qol workflows. When midi-qol skips the attack dialog, the Reckless prompt offers **Reckless + Brutal Strike** and later attacks ask Yes / No. The extra damage is added whenever damage is rolled for the attack, also when midi-qol counted it as a miss. The effect goes to the target midi-qol hit, or to the attack's target when it hit none. Brutal Strike items automated by a midi-qol on-use macro or Chris's Premades are left to them. |
| **Reckless Attack Automation** | **Works** with midi-qol workflows. When midi-qol skips the attack dialog, the Yes / No prompt asks instead; when it shows the dialog (e.g. for thrown weapons), the checkbox is there. Advantage against a Reckless creature uses the workflow's target. A premade Reckless Attack item with its own effect counts as Reckless too. |
| **Conditional Damage Bonuses** | **Works** with midi-qol workflows. Great Weapon Fighting also applies to midi-qol's damage rolls (midi-qol has no automation of its own for it). Sneak Attack reads Advantage from midi-qol's attack roll (including its optional flanking rule) and checks only the targets midi-qol says were hit. Genie's Wrath works the same way as without midi-qol. midi-qol has no Sneak Attack automation of its own, but a premade Sneak Attack item from another module would add the damage a second time: turn one of them off. The Player's Handbook feature and spell bonuses (Divine Strike, Colossus Slayer, Eldritch Smite, Empowered Evocation, …) and Elemental Adept work the same way; Colossus Slayer checks the targets midi-qol says were hit. Premade automations of those features from other modules would also add their damage twice. Vorpal weapons ignoring Resistance to Slashing damage has **no effect**: midi-qol applies damage itself. Set it on the weapon's attack activity in midi-qol's *Ignore Traits* (Resistance: Slashing) instead. |
| **Prone Rules** | **Works** with midi-qol: attack rolls in midi-qol workflows get the same Advantage / Disadvantage, using the workflow's targets. Movement isn't affected by midi-qol. **Prone Attack Rolls** is switched off while midi-qol's optional *Condition Rules* are on. |
| **Condition Advantage & Disadvantage** | **Works** with midi-qol workflows, using the workflow's targets. Critical hits within 5 feet follow midi-qol's hit check and make the workflow critical; failed saves count as 0 in midi-qol's save check. Switched off while midi-qol's optional *Condition Rules* are on, which apply the same rules. **Blinded & Invisible** is also switched off while midi-qol's *Invisible Advantage* rule is on (its default), which checks token vision instead. |
| **Ranged Attacks in Close Combat** | **Works** with midi-qol workflows. Switched off while midi-qol's optional *Nearby Foe* rule is on, which applies the same rule. midi-qol's `flags.midi-qol.ignoreNearbyFoes` is honoured when set to true. |
| **Long Range Disadvantage** | **Works** with midi-qol workflows while midi-qol's *Check Range* is set to *None*. With any other setting midi-qol checks the range itself, and this feature is switched off. **Thrown Attack Mode** keeps working either way. midi-qol's `sharpShooter` flags are honoured when set to true. |
| **Indomitable Might Automation** | **Works** with midi-qol saves and checks: the raised total decides whether the save succeeds. |
| **Magic Resistance Automation** | **Works** with midi-qol save requests, covering Spell Resistance, Gnome Cunning and the Mantle of Spell Resistance, which midi-qol doesn't recognise. **Spell Resistance Damage** steps aside: use midi-qol's spell damage resistance (damage resistance *Spell*) instead. |
| **Guiding Bolt Automation** | **Compatible**. midi-qol attacks against a marked creature get Advantage and use the mark up. The mark comes from midi-qol's own effect application when it's on, otherwise from this feature. |
| **Combat Marks** | **Works** with midi-qol attacks and save requests, which go through the same roll hooks. midi-qol has no rules of its own for these markers. |
| **Thrown Weapon Removal Choice** | **Works**. midi-qol's own ammunition count for the throw is overridden unless the box is ticked; with midi-qol's fast-forwarded attacks the weapon is always kept. |
| **Pack Tactics** | **Works** with midi-qol attacks. midi-qol has no Pack Tactics rule. |
| **Condition Save Advantage** | **Works** with midi-qol save requests, using the workflow's activity. midi-qol has no rule for these traits. |
| **Target-Aware Activity Choice** | **Works**: the activity is picked before midi-qol's workflow starts. |
| **Circle of Power Automation** | **Works** with midi-qol: Advantage on save requests, and midi-qol's *Semi Super Saver* flag on the aura effect, so a successful save means no damage and a failed save still deals full damage. |
| **Holy Aura Automation** | **Works** with midi-qol attacks and save requests. The Fiend/Undead save is started as a midi-qol workflow targeting the attacker. |
| **Undead Fortitude Automation** | **Works** with midi-qol damage application, which has no Undead Fortitude handling of its own. Critical hits come from the midi-qol workflow. midi-qol's damage card may still show 0 HP for the creature while it is held at 1 HP. |
| **Damage Hooks** | **Works** with midi-qol damage application, which calls the same D&D 5e damage hooks. Items that midi-qol or CAT automate themselves (midi-qol's `maxHpDrain` flag, CAT macros) are left to them, and so are effects that DAE removes on damage (special duration *isDamaged*). Save results and hits come from the midi-qol workflow. |
| **Evasion Automation** | **Works** with midi-qol: creatures with Evasion count as its *Super Saver* on Dexterity saves, so midi-qol computes the damage. |
| **Death Ward Automation** | **Works** with midi-qol damage application, which has no Death Ward handling of its own. midi-qol's damage card may still show 0 HP for the creature. |
| **Retroactive Advantage / Disadvantage** | Not offered on midi-qol workflow cards, since midi-qol wouldn't re-check hits and saves. |
| **Mage Slayer Concentration** | **Fully compatible** with midi-qol damage workflows and its concentration checks. |
| **Chat Card Styling Improvements** | **Works** on midi-qol cards, including its merged card. midi-qol's Attack, Damage and Apply Effects buttons are color-coded to match. With midi-qol's *Colored Border Messages* on, the player's color keeps the card's left edge. Results midi-qol hides from players stay hidden. |
| **Detailed Roll Breakdown Overlay** | **Works** on midi-qol's combined card: the attack and damage totals show the detailed breakdown, with midi-qol's advantage and bonus notes kept at the top, and the formula shows the short labels (STR, PB, MGC). Rolls midi-qol hides from players stay hidden. |

### Automated Conditions 5e & Automated Masteries 5e
* **[Automated Conditions 5e](https://github.com/thatlonelybugbear/automated-conditions-5e)**: Advantage from Magic Resistance, Mage Slayer and Sap is picked up by AC5e's own calculation. AC5e handles Advantage and Disadvantage for Prone and the other conditions itself, so **Prone Attack Rolls**, **Condition Advantage & Disadvantage**, **Ranged Attacks in Close Combat** and **Long Range Disadvantage** are switched off; crawling and the cost of standing up keep working. **Roll Mode Highlight** follows the button AC5e recommends, so both modules highlight the same choice.
* **[Automated Masteries 5e](https://github.com/thatlonelybugbear/wm5e)**: wm5e automates all weapon masteries, so **Weapon Mastery Automation** (Sap, Slow, Topple & Vex) and the **Graze** damage prompt are switched off, and the **Cleave** toggle is removed from damage dialogs (wm5e already rolls the Cleave attack without the ability modifier).

### Other Supported Modules
* **libWrapper**: All method and property overrides across combat automation, canvas layers, sheet hooks, and UI components automatically register cooperatively via `libWrapper` when installed (preventing conflict warnings with modules like Monk's Combat Details), while maintaining zero-dependency standalone fallback wrapping.
* **Monk's Combat Details**: Seamless combat turn progression and target resolution compatibility.
* **Monk's Little Details**: Its "Alter Token HUD Status" changes are switched off while the **Token HUD Condition Palette** is on, so they don't clash.
* **Tidy 5e Sheets**: Full support for Classic & Quadrone sheets (including Compendium choice dialogs).
* **Carolingian UI**: With Nik's Foundry Tweaks' Carolingian UI Theme Harmony on, chat cards, the template and summoning HUDs and legendary action placeholders in the Combat Carousel follow the Carolingian theme too. **Retroactive Advantage** steps aside while Carolingian UI's own retroactive advantage buttons are on, and its default arrow style follows Carolingian's design (Carolingian UI by Caroline Rozendo, CC BY-NC 4.0; no code is used).
* **Simple Cover 5e**: **Armor Class on Hover** shows Simple Cover's cover icon next to the AC and sits next to Simple Cover's distance label when both are shown on the same side of the token.
* **Dice So Nice (DSN)**: Synchronized 3D dice rolling for retroactive advantage and damage prompts.

---

## 🌐 Languages

🇬🇧 English · 🇩🇪 Deutsch · 🇫🇷 Français (thanks Kameleau)

Translations into other languages by native speakers are welcome as an issue or pull request.

Features are recognized by the item's identifier, which is the same in every language, so automation works with translated items. Where an item has no identifier, its English name is used as a fallback; translated names aren't.

---

## 📦 Installation

### Via Foundry VTT Package Browser
1. In the Foundry setup menu, navigate to **Add-on Modules** > **Install Module**.
2. Search for **Nik's DnD5e Tweaks**.
3. Click **Install**.

### Via Manifest URL
Paste the following manifest URL into Foundry's **Manifest URL** field:
```
https://github.com/nschoenwald/niks-dnd5e-tweaks/releases/latest/download/module.json
```

### Requirements
* **Foundry VTT**: Version 14.371 or later (maximum 14)
* **[Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks)**: 14.0.0 or later (Foundry offers to install it along with this module)
* **DnD5e System**: Version 6.1.2 to 6.1.x (verified with 6.1.2)

---

## ❤️ Modules by Nik

### 🧩 Nik's Tweaks
* **[Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks)** – System-independent quality-of-life tweaks and the shared settings dashboard of Nik's Tweaks modules.

### 🎲 D&D 5e Specific
* **[Nik's DnD5e Tweaks](https://github.com/nschoenwald/niks-dnd5e-tweaks)** – Consolidated collection of quality-of-life enhancements and combat automation tweaks for DnD5e.
* **[Nik's NPC Weapon Masteries](https://github.com/nschoenwald/niks-npc-weapon-masteries)** – NPCs use the masteries of their weapons, optionally only from a minimum Challenge Rating.
* **[Nik's Give & Take](https://github.com/nschoenwald/niks-give-and-take)** – Players hand items and money to other characters and the party, and take them from the party's stash.

### ⚔️ Combat & Token Tools
* **[Nik's Action HUD](https://github.com/nschoenwald/niks-action-hud)** – Sleek, modern canvas-docked Action HUD for quick access to attacks, spells, inventory, and utility rolls.
* **[Nik's Effects Panel](https://github.com/nschoenwald/niks-effects-panel)** – Floating panel next to the sidebar that shows the selected token's active effects, to check, disable or remove them without opening the character sheet.
* **[Nik's Token Tags](https://github.com/nschoenwald/niks-token-tags)** – Automatically numbers duplicate combatant NPCs (A, B, C…) with color-coded letter overlays.
* **[Nik's Shared NPC Initiative](https://github.com/nschoenwald/niks-shared-npc-initiative)** – Groups NPCs of the same type in combat so they share a single initiative roll.
* **[Nik's Movement Control](https://github.com/nschoenwald/niks-movement-control)** – GM controls to toggle player movement and automatically restrict/allow movement on combat start and end.
* **[Nik's Token Motion](https://github.com/nschoenwald/niks-token-motion)** – Tokens hop square by square like miniatures, lift and set down like chess pieces, or glide smoothly, and long moves no longer crawl across the map.
* **[Nik's Tiny Change Logs](https://github.com/nschoenwald/niks-tiny-changelogs)** – Compact, single-line chat messages logging token HP and Temp HP changes.

### 🎨 Visuals & Display
* **[Nik's Dynamic Roll Area](https://github.com/nschoenwald/niks-dynamic-roll-area)** – Dynamically restricts Dice So Nice 3D dice rolling area to exclude the sidebar / chat log across all screen resolutions and window sizes.

### ⚙️ Utilities & System Management
* **[Nik's Settings Locks](https://github.com/nschoenwald/niks-settings-locks)** – Soft-lock and hard-lock client settings and keybindings across all connected players.
* **[Nik's Compendium Search Tweaks](https://github.com/nschoenwald/niks-compendium-search-tweaks)** – Configure which compendium packs are included or excluded from native sidebar search.
* **[Nik's Copy Environment](https://github.com/nschoenwald/niks-copy-environment)** – Copy the list of systems, modules, and versions, and export/import game and player settings.
* **[Nik's Show & Tell](https://github.com/nschoenwald/niks-show-and-tell)** – Share popout images to chat and paste image files directly into chat messages.
* **[Nik's Zoom / Pan Options](https://github.com/nschoenwald/niks-zoom-pan-options)** – Touchpad and scroll wheel pan/zoom controls and canvas navigation enhancements.
* **[Nik's Scene Transformations](https://github.com/nschoenwald/niks-scene-transformations)** – Rotate scenes or add playable space around them, with tokens, walls, lights, tiles and regions moved along so everything stays in place.
* **[Nik's Wall Height](https://github.com/nschoenwald/niks-wall-height)** – Give walls a bottom and top elevation, so tokens, lights and sounds above or below a wall ignore it.
* **[Nik's Scene Defaults](https://github.com/nschoenwald/niks-scene-defaults)** – Set your own defaults for new scenes (grid, vision, fog, lighting, background and more), so you don't have to change them on every scene.
