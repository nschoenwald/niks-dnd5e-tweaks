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
> **Requires [Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks)** (14.32.0 or newer). The system-independent tweaks (Readable Text Size, Sheet Pop-out Button, Context Menu Styling, Clear Targets, Toolbar Limitation, the teleport UI and more) and the settings dashboard moved there, so they work in any game system. Your settings for them are copied over automatically.

> [!TIP]
> **Modular by Design**: Every single tweak can be toggled independently. GMs configure global world defaults, while players customize prompts, auto-rolls, and visuals for their own screen right inside each feature (**On your screen**).

> [!TIP]
> **Documentation: [nschoenwald.github.io/tweaks](https://nschoenwald.github.io/tweaks/)**. Every feature of Nik's Foundry Tweaks and Nik's DnD5e Tweaks, grouped like the settings dashboard, with search. Flags that give the rules to homebrew creatures, items and effects: [Homebrew Flags](https://nschoenwald.github.io/tweaks/conditions-effects/#homebrew-flags).

---

## 📊 Features

Each name opens its description in the docs. *Category* is the page and the tab of the settings dashboard it's in.

| Feature | Category | Default | Player Preference? |
|---|---|:---:|:---:|
| **[Detailed Roll Breakdown Overlay](https://nschoenwald.github.io/tweaks/ui-visuals/#detailed-roll-breakdown-overlay)** | UI & Visuals | ✅ Enabled | Yes |
| **[Chat Card Styling Improvements](https://nschoenwald.github.io/tweaks/ui-visuals/#chat-card-styling-improvements)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Item Sheet Attunement Tag](https://nschoenwald.github.io/tweaks/ui-visuals/#item-sheet-attunement-tag)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Item / Spell Add: Choice Dialog](https://nschoenwald.github.io/tweaks/ui-visuals/#item--spell--feature-add-choice-dialog)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Roll Mode Highlight](https://nschoenwald.github.io/tweaks/ui-visuals/#roll-mode-highlight)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Dragging Items Between Actors](https://nschoenwald.github.io/tweaks/ui-visuals/#dragging-items-between-actors)** | UI & Visuals | ✅ Always Move | No |
| **[World Language Filter](https://nschoenwald.github.io/tweaks/ui-visuals/#world-language-filter)** | UI & Visuals | ❌ Disabled | No |
| **[Unlink Compendium Source](https://nschoenwald.github.io/tweaks/ui-visuals/#unlink-compendium-source)** | UI & Visuals | ✅ Enabled | No |
| **[Official Spell Scroll Image](https://nschoenwald.github.io/tweaks/ui-visuals/#official-spell-scroll-image)** | UI & Visuals | ✅ Enabled | No |
| **[Cursor Keyboard Hints](https://nschoenwald.github.io/tweaks/ui-visuals/#cursor-keyboard-hints)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Blood Drop Bloodied Icon](https://nschoenwald.github.io/tweaks/ui-visuals/#blood-drop-bloodied-icon)** | UI & Visuals | ✅ Enabled | No |
| **[Spell Slots Expend Left to Right](https://nschoenwald.github.io/tweaks/ui-visuals/#spell-slots-expend-left-to-right)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Hidden Column Indicator](https://nschoenwald.github.io/tweaks/ui-visuals/#hidden-column-indicator)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[NPC Hit Point Scaling Buttons](https://nschoenwald.github.io/tweaks/ui-visuals/#npc-hit-point-scaling-buttons)** | UI & Visuals | ✅ Enabled | No |
| **[NPC Spellcasting Builder](https://nschoenwald.github.io/tweaks/ui-visuals/#npc-spellcasting-builder)** | UI & Visuals | ✅ Enabled | No |
| **[Automation Section](https://nschoenwald.github.io/tweaks/ui-visuals/#automation-section)** | UI & Visuals | ✅ Enabled | No |
| **[Spell List Manager](https://nschoenwald.github.io/tweaks/ui-visuals/#spell-list-manager)** | UI & Visuals | ✅ Enabled | No |
| **[Auto-Collapse Hostile Damage Trays (GM)](https://nschoenwald.github.io/tweaks/ui-visuals/#auto-collapse-hostile--unowned-damage--healing-trays)** | UI & Visuals | ✅ Enabled | No |
| **[Auto-Collapse Unowned Damage Trays (Players)](https://nschoenwald.github.io/tweaks/ui-visuals/#auto-collapse-hostile--unowned-damage--healing-trays)** | UI & Visuals | ✅ Enabled | No |
| **[Aggregate Short Rest Hit Dice Rolls](https://nschoenwald.github.io/tweaks/ui-visuals/#aggregate-short-rest-hit-dice-rolls)** | UI & Visuals | ✅ Enabled | Yes |
| **[Force Compendium Browser](https://nschoenwald.github.io/tweaks/ui-visuals/#force-compendium-browser)** | UI & Visuals | ✅ Enabled | No |
| **[Compendium Browser Columns](https://nschoenwald.github.io/tweaks/ui-visuals/#compendium-browser-columns)** | UI & Visuals | ✅ Enabled | Yes, on or off¹ |
| **[Template Placement Controls HUD](https://nschoenwald.github.io/tweaks/canvas-tokens/#template-placement-controls-hud--scroll-rotation)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Auto-Target Tokens in Spell Templates](https://nschoenwald.github.io/tweaks/canvas-tokens/#auto-target-tokens-in-spell-templates)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Enhanced Summoning Placement HUD](https://nschoenwald.github.io/tweaks/canvas-tokens/#enhanced-summoning-placement-hud--range-preview)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Summoning Permission Notice](https://nschoenwald.github.io/tweaks/canvas-tokens/#summoning-permission-notice)** | Canvas & Tokens | ✅ Enabled | No |
| **[Duplicate Token Warning: Place Members](https://nschoenwald.github.io/tweaks/canvas-tokens/#duplicate-token-warning-place-members)** | Canvas & Tokens | ✅ Enabled (Nik's Foundry Tweaks setting) | Yes (Nik's Foundry Tweaks setting) |
| **[Teleport Targeting](https://nschoenwald.github.io/tweaks/canvas-tokens/#teleport-targeting)** | Canvas & Tokens | ✅ Enabled (Nik's Foundry Tweaks setting) | Yes (Nik's Foundry Tweaks setting) |
| **[Hide NPC Token Ring Flash](https://nschoenwald.github.io/tweaks/canvas-tokens/#hide-npc-token-ring-flash)** | Canvas & Tokens | ❌ Disabled (Nik's Foundry Tweaks setting) | No |
| **[Multi-Token Status: Exhaustion & Concentration](https://nschoenwald.github.io/tweaks/canvas-tokens/#multi-token-status-exhaustion--concentration)** | Canvas & Tokens | ✅ Enabled (Nik's Foundry Tweaks setting) | No |
| **[Token HUD Condition Palette](https://nschoenwald.github.io/tweaks/canvas-tokens/#token-hud-condition-palette)** | Canvas & Tokens | ✅ Enabled | Yes, on or off¹ |
| **[Fastest Movement Action](https://nschoenwald.github.io/tweaks/canvas-tokens/#fastest-movement-action)** | Canvas & Tokens | ✅ Enabled | No |
| **[Armor Class on Hover](https://nschoenwald.github.io/tweaks/canvas-tokens/#armor-class-on-hover)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Snap Templates to Grid Intersections](https://nschoenwald.github.io/tweaks/canvas-tokens/#snap-templates-to-grid-intersections)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Rules-Accurate Cones on Square Grids](https://nschoenwald.github.io/tweaks/canvas-tokens/#rules-accurate-cones-on-square-grids)** | Canvas & Tokens | ✅ Enabled | No |
| **[Grid-Based Templates](https://nschoenwald.github.io/tweaks/canvas-tokens/#grid-based-templates)** | Canvas & Tokens | ✅ Enabled | No |
| **[Auto-Attach Self Emanation Templates](https://nschoenwald.github.io/tweaks/canvas-tokens/#auto-attach-self-emanation-templates)** | Canvas & Tokens | ✅ Enabled | Yes |
| **[Remove Instantaneous Templates on Turn Change](https://nschoenwald.github.io/tweaks/canvas-tokens/#remove-instantaneous-templates-on-turn-change)** | Canvas & Tokens | ✅ Enabled | No |
| **[Prompt for Initiative](https://nschoenwald.github.io/tweaks/combat-flow/#prompt--auto-roll-initiative)** | Combat Flow | ✅ Players | Yes |
| **[Auto-Roll Initiative](https://nschoenwald.github.io/tweaks/combat-flow/#prompt--auto-roll-initiative)** | Combat Flow | ❌ Disabled | Yes |
| **[Summon Initiative](https://nschoenwald.github.io/tweaks/combat-flow/#summon-initiative)** | Combat Flow | ✅ Enabled | No |
| **[Alert Initiative Swap](https://nschoenwald.github.io/tweaks/combat-flow/#alert-initiative-swap)** | Combat Flow | ✅ Enabled | Yes |
| **[Initiative Recovery](https://nschoenwald.github.io/tweaks/combat-flow/#initiative-recovery)** | Combat Flow | ✅ Enabled | No |
| **[Prompt for Death Saves](https://nschoenwald.github.io/tweaks/combat-flow/#prompt-for-death-saves)** | Combat Flow | ✅ Enabled | Yes |
| **[Secret Death Saves](https://nschoenwald.github.io/tweaks/combat-flow/#secret-death-saves)** | Combat Flow | ❌ Disabled | No |
| **[Legendary Action Placeholders](https://nschoenwald.github.io/tweaks/combat-flow/#legendary-action-placeholders)** | Combat Flow | ✅ Enabled | No |
| **[Encounter Difficulty](https://nschoenwald.github.io/tweaks/combat-flow/#encounter-difficulty)** | Combat Flow | ✅ Enabled | No |
| **[Damage at 0 Hit Points](https://nschoenwald.github.io/tweaks/combat-flow/#damage-at-0-hit-points)** | Combat Flow | ✅ Enabled | No |
| **[Death Bursts](https://nschoenwald.github.io/tweaks/combat-flow/#death-bursts)** | Combat Flow | ✅ Enabled | No |
| **[Undead Fortitude Automation](https://nschoenwald.github.io/tweaks/combat-flow/#undead-fortitude-automation)** | Combat Flow | ✅ Enabled | No |
| **[Hit Point Die Bonuses](https://nschoenwald.github.io/tweaks/combat-flow/#hit-point-die-bonuses)** | Combat Flow | ✅ Enabled | No |
| **[Song of Rest & Chef](https://nschoenwald.github.io/tweaks/combat-flow/#song-of-rest--chef)** | Combat Flow | ✅ Enabled | No |
| **[Arcane Recovery & Natural Recovery](https://nschoenwald.github.io/tweaks/combat-flow/#arcane-recovery--natural-recovery)** | Combat Flow | ✅ Enabled | No |
| **[Resourceful](https://nschoenwald.github.io/tweaks/combat-flow/#resourceful)** | Combat Flow | ✅ Enabled | No |
| **[Hit Point Maximum Reduction](https://nschoenwald.github.io/tweaks/combat-flow/#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Ability Score Drain](https://nschoenwald.github.io/tweaks/combat-flow/#ability-score-drain)** | Combat Flow | ✅ Enabled | No |
| **[Lifesteal](https://nschoenwald.github.io/tweaks/combat-flow/#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Retaliation Damage](https://nschoenwald.github.io/tweaks/combat-flow/#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Effects That End on Damage](https://nschoenwald.github.io/tweaks/combat-flow/#damage-hooks)** | Combat Flow | ✅ Enabled | No |
| **[Auto-Apply Status at 0 HP](https://nschoenwald.github.io/tweaks/combat-flow/#auto-apply-status-at-0-hp)** | Combat Flow | ❌ Disabled | No |
| **[Combat Experience Tracker](https://nschoenwald.github.io/tweaks/combat-flow/#combat-experience-tracker)** | Combat Flow | ❌ Disabled | No |
| **[Ammunition Recovery](https://nschoenwald.github.io/tweaks/combat-flow/#ammunition-recovery)** | Combat Flow | ✅ Enabled | No |
| **[Companion Level Sync](https://nschoenwald.github.io/tweaks/combat-flow/#companion-level-sync)** | Combat Flow | ✅ Enabled | No |
| **[Level Change Resources](https://nschoenwald.github.io/tweaks/combat-flow/#level-change-resources)** | Combat Flow | ✅ Enabled | No |
| **[Summon at Full HP](https://nschoenwald.github.io/tweaks/combat-flow/#summon-at-full-hp)** | Combat Flow | ✅ Enabled | No |
| **[Retroactive Advantage / Disadvantage](https://nschoenwald.github.io/tweaks/rolls-damage/#retroactive-advantage--disadvantage)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Retroactive Critical Hit](https://nschoenwald.github.io/tweaks/rolls-damage/#retroactive-critical-hit)** | Rolls & Damage | ✅ Enabled | No |
| **[Dice Rerolls (Heroic Inspiration, Indomitable, Piercer and more)](https://nschoenwald.github.io/tweaks/rolls-damage/#dice-rerolls)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Crusher & Slasher](https://nschoenwald.github.io/tweaks/rolls-damage/#crusher--slasher)** | Rolls & Damage | ✅ Enabled | No |
| **[Prompt for Attack Damage](https://nschoenwald.github.io/tweaks/rolls-damage/#prompt--auto-roll-attack-damage)** | Rolls & Damage | ✅ For All | Yes |
| **[Auto-Roll Attack Damage](https://nschoenwald.github.io/tweaks/rolls-damage/#prompt--auto-roll-attack-damage)** | Rolls & Damage | ❌ Disabled | Yes |
| **[Auto-Open Damage Dialog for Saves](https://nschoenwald.github.io/tweaks/rolls-damage/#auto-open-damage-dialog-for-saves)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Players Roll Their Own Saves](https://nschoenwald.github.io/tweaks/rolls-damage/#players-roll-their-own-saves)** | Rolls & Damage | ✅ Enabled | No |
| **[Conditional Damage Bonuses (Hex, Hunter's Mark, Sneak Attack, GWM, Charger, Savage Attacker, Boon of Irresistible Offense, Genie's Wrath, Cleave & Player's Handbook class features)](https://nschoenwald.github.io/tweaks/rolls-damage/#conditional-damage-bonuses-sneak-attack-hex-hunters-mark-great-weapon-master-brutal-strike-charger-savage-attacker-boon-of-irresistible-offense--cleave)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Reckless Attack Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#reckless-attack-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Brutal Strike Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#brutal-strike-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[No-Target Warning](https://nschoenwald.github.io/tweaks/rolls-damage/#no-target-warning)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Projectile Targeting](https://nschoenwald.github.io/tweaks/rolls-damage/#projectile-targeting)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Indomitable Might Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#indomitable-might-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Intelligence for Weapon Attacks (Bladesong & Battle Ready)](https://nschoenwald.github.io/tweaks/rolls-damage/#intelligence-for-weapon-attacks-bladesong--battle-ready)** | Rolls & Damage | ✅ Enabled | No |
| **[Weapon Mastery Automation (Slow, Sap, Topple & Vex)](https://nschoenwald.github.io/tweaks/rolls-damage/#weapon-mastery-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Prevent Rolling as Group Actors](https://nschoenwald.github.io/tweaks/rolls-damage/#prevent-rolling-as-group-actors)** | Rolls & Damage | ✅ Enabled | No |
| **[Player Damage Prompt](https://nschoenwald.github.io/tweaks/rolls-damage/#player-damage-prompt)** | Rolls & Damage | ❌ Disabled | Yes |
| **[Thrown Attack Mode](https://nschoenwald.github.io/tweaks/rolls-damage/#thrown-attack-mode)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Thrown Weapon Removal Choice](https://nschoenwald.github.io/tweaks/rolls-damage/#thrown-weapon-removal-choice)** | Rolls & Damage | ✅ Enabled | No |
| **[Healing Roll Context Menu](https://nschoenwald.github.io/tweaks/rolls-damage/#healing-roll-context-menu)** | Rolls & Damage | ✅ Enabled | No |
| **[Healer Feat Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#healer-feat-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Life Domain Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#life-domain-automation)** | Rolls & Damage | ✅ Enabled | Yes |
| **[Arcane Ward Automation](https://nschoenwald.github.io/tweaks/rolls-damage/#arcane-ward-automation)** | Rolls & Damage | ✅ Enabled | No |
| **[Auto-Rotate Prone / Unconscious / Dead Tokens](https://nschoenwald.github.io/tweaks/conditions-effects/#auto-rotate-prone--unconscious--dead-tokens)** | Conditions & Effects | ✅ Enabled | No |
| **[Prone Rules (Crawling, Standing Up & Attacks)](https://nschoenwald.github.io/tweaks/conditions-effects/#prone-rules)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Condition Advantage & Disadvantage](https://nschoenwald.github.io/tweaks/conditions-effects/#condition-advantage--disadvantage)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Pack Tactics](https://nschoenwald.github.io/tweaks/conditions-effects/#pack-tactics)** | Conditions & Effects | ✅ Enabled | No |
| **[Bloodied Fury & Blood Frenzy](https://nschoenwald.github.io/tweaks/conditions-effects/#bloodied-fury--blood-frenzy)** | Conditions & Effects | ✅ Enabled | No |
| **[Dodging Ends on Your Turn](https://nschoenwald.github.io/tweaks/conditions-effects/#dodging-ends-on-your-turn)** | Conditions & Effects | ✅ Enabled | No |
| **[Condition Save Advantage](https://nschoenwald.github.io/tweaks/conditions-effects/#condition-save-advantage)** | Conditions & Effects | ✅ Enabled | No |
| **[Ranged Attacks in Close Combat](https://nschoenwald.github.io/tweaks/conditions-effects/#ranged-attacks-in-close-combat)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Long Range Disadvantage](https://nschoenwald.github.io/tweaks/conditions-effects/#long-range-disadvantage)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Auto-Roll / Prompt Concentration Saves](https://nschoenwald.github.io/tweaks/conditions-effects/#auto-roll--prompt-concentration-saves)** | Conditions & Effects | ✅ NPCs Only | No |
| **[Mage Slayer: Concentration Disadvantage](https://nschoenwald.github.io/tweaks/conditions-effects/#mage-slayer-concentration-disadvantage)** | Conditions & Effects | ✅ Enabled | No |
| **[Magic Resistance Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#magic-resistance-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Guiding Bolt Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#guiding-bolt-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Combat Marks](https://nschoenwald.github.io/tweaks/conditions-effects/#combat-marks)** | Conditions & Effects | ✅ Enabled | No |
| **[Target-Aware Activity Choice](https://nschoenwald.github.io/tweaks/conditions-effects/#target-aware-activity-choice)** | Conditions & Effects | ✅ Enabled | No |
| **[Last Charge Roll](https://nschoenwald.github.io/tweaks/conditions-effects/#last-charge-roll)** | Conditions & Effects | ✅ Enabled | No |
| **[Circle of Power Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#circle-of-power-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Holy Aura Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#holy-aura-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Evasion Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#evasion-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Death Ward Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#death-ward-automation)** | Conditions & Effects | ✅ Enabled | No |
| **[Auto-End Concentration](https://nschoenwald.github.io/tweaks/conditions-effects/#auto-end-concentration--class-features)** | Conditions & Effects | ✅ Enabled | No |
| **[Area Spell Automation](https://nschoenwald.github.io/tweaks/conditions-effects/#area-spell-automation)** | Conditions & Effects | ✅ Prompt Caster | No |
| **[Remove Areas When Concentration Ends](https://nschoenwald.github.io/tweaks/conditions-effects/#remove-areas-when-concentration-ends)** | Conditions & Effects | ✅ Enabled | No |
| **[Auto-End Class Features (Rage, etc.)](https://nschoenwald.github.io/tweaks/conditions-effects/#auto-end-concentration--class-features)** | Conditions & Effects | ✅ Enabled | No |
| **[Effects Only on Failed Saves](https://nschoenwald.github.io/tweaks/conditions-effects/#effects-only-on-failed-saves)** | Conditions & Effects | ✅ Enabled | No |
| **[Apply Attack Effects with Damage](https://nschoenwald.github.io/tweaks/conditions-effects/#apply-attack-effects-with-damage)** | Conditions & Effects | ✅ Enabled | No |
| **[Repeat Saves at End of Turn](https://nschoenwald.github.io/tweaks/conditions-effects/#repeat-saves-at-end-of-turn)** | Conditions & Effects | ✅ Enabled | No |
| **[Self Effect Application](https://nschoenwald.github.io/tweaks/conditions-effects/#self-effect-application)** | Conditions & Effects | ✅ Enabled | Yes |
| **[Self-Targeted Activities Target Self](https://nschoenwald.github.io/tweaks/conditions-effects/#self-targeted-activities-target-self)** | Conditions & Effects | ✅ Enabled | No |
| **[Disable Active Effect Expiry](https://nschoenwald.github.io/tweaks/conditions-effects/#disable-active-effect-expiry)** | Conditions & Effects | ❌ Disabled | No |
| **[Pact Magic Formula Scaling Fix](https://nschoenwald.github.io/tweaks/utilities/#pact-magic-formula-scaling-fix)** | Utilities & Fixes | ✅ Enabled | No |
| **[Suppress Bloodied Condition on Dead Tokens](https://nschoenwald.github.io/tweaks/utilities/#suppress-bloodied-condition-on-dead-tokens)** | Utilities & Fixes | ✅ Enabled | No |

---

¹ *Yes*: players can turn the feature off for themselves when the GM has it on. *Yes, on or off*: these only change what a player sees or how they work on their own screen, so each player can also turn them on when the GM left them off (**Use World Setting** / **On** / **Off**).

---

## 📚 More in the Docs

* **[Settings Dashboard](https://nschoenwald.github.io/tweaks/dashboard/)**: search, filters, presets, personal choices, export and import.
* **[Silent Patches](https://nschoenwald.github.io/tweaks/patches/)**: always-on fixes for bugs in the D&D 5e system.

---

## 🤝 Module Compatibility

Works alongside midi-qol: features that would do the same job as midi-qol step back, the others keep working inside its workflows. Automated Conditions 5e, Automated Masteries 5e, Carolingian UI, Tidy 5e Sheets, Nik's DnD5e Cover, Nik's DnD Content Manager, Simple Cover 5e, Dice So Nice, Monk's modules and libWrapper are supported too. Details, including the midi-qol matrix: **[Module Compatibility](https://nschoenwald.github.io/tweaks/compatibility/)**.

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
* **[Nik's Foundry Tweaks](https://github.com/nschoenwald/niks-foundry-tweaks)**: 14.32.0 or later (Foundry offers to install it along with this module)
* **DnD5e System**: Version 6.1.2 to 6.1.x (verified with 6.1.2)

### Recommended
Foundry also offers these when you install or update this module. Both are optional, so untick them if you don't want them:
* **[Nik's DnD5e Cover](https://github.com/nschoenwald/niks-dnd5e-cover)**: Works out cover for attacks and Dexterity saves. **Armor Class on Hover** shows its cover icon next to the AC.
* **[Nik's DnD Content Manager](https://github.com/nschoenwald/niks-dnd5e-content-manager)**: Choose which options your players can pick. The **Spell List Manager** includes its spell lists and warns about spells it hides from players.

---

## ❤️ Modules by Nik

All modules by Nik, with what they do: **[nschoenwald.github.io](https://nschoenwald.github.io/)**
