/**
 * Dashboard schema of Nik's DnD5e Tweaks: tabs → sections → settings.
 *
 * Registered with the shared dashboard of Nik's Foundry Tweaks (`core-integration.js`). Keys here are the module's
 * own setting keys; the registry qualifies them (and `parentKey` / `pairedWith`) with the module id. Tabs and
 * sections with the same id as core's are merged into core's (core's labels win); this module's own tabs set an
 * `order` (core: 0, 10, 20, 30, Utilities & Debug 100).
 *
 * Besides the setting's own data, entries carry dashboard metadata:
 * - `introduced`: module version that added the setting ("New" badges, taken from the git history).
 * - `pairedWith`: on a personal (client) setting, the world setting it belongs to.
 * - `docs`: README heading anchor of the feature.
 * - `keywords`: extra search terms (spell, feature or rule names).
 * - `parentKey`, `unavailableWith`, `requiresModule`, `list`, `statusPicker`.
 *
 * @introduced v14.69.0 (moved out of settings-app.js)
 * @updated v14.70.0 (system-independent entries moved to Nik's Foundry Tweaks; tab order, status picker condition check)
 * @updated v14.148.0 (every feature has a `kind`; Retroactive Advantage to Attack & Damage Rolls; Summons, Companions & Leveling and Fixes sections)
 * @updated v14.154.0 (list settings have type "Array" and array defaults)
 * @updated v14.171.0 (Short & Long Rests section)
 */
import { DEFAULT_HIDDEN_STATUSES, isSystemCondition } from "./features/canvas-tokens/condition-hud.js";
import { overrideSchemaChoices } from "./utils/personal-override.js";
import { TEMPLATE_EXCEPTIONS_DEFAULT } from "./features/combat-automation/remove-instantaneous-templates.js";
import { findLanguageKey, getLanguageGroups } from "./features/utilities/language-filter.js";
import { DEFAULT_SUMMON_INITIATIVE_ITEMS, DEFAULT_SHARED_TURN_ITEMS } from "./features/combat-automation/summon-initiative.js";

/**
 * @returns {object[]} The tabs of this module's dashboard schema.
 */
export function getSettingsSchema() {
    return [
        {
            id: "personalPreferences",
            label: "Personal Preferences",
            icon: "fa-solid fa-user-gear",
            description: "Settings for your own screen only. Turn prompts, auto-rolls and visual features on or off for yourself without affecting other players or the GM.",
            sections: [
                {
                    id: "clientWorkflow",
                    title: "Workflow & Action Prompts",
                    icon: "fa-solid fa-bolt",
                    settings: [
                        {
                            key: "clientSheetPlusCompendium",
                            introduced: "14.28.5",
                            pairedWith: "enableSheetPlusCompendium",
                            name: "Item/Spell Add: Choice Dialog",
                            hint: "When clicking '+' on character sheets, prompts to choose between creating an item or opening the Compendium Browser. Turn off to always create items directly. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientSpellSlotsLeftToRight",
                            introduced: "14.72.0",
                            pairedWith: "enableSpellSlotsLeftToRight",
                            name: "Spell Slots Expend Left to Right",
                            hint: "Expended spell slots fill up from the left, and clicking a slot expends it and every slot to its left. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAttackDamagePrompt",
                            introduced: "14.28.5",
                            pairedWith: "promptForAttackDamage",
                            unavailableWith: "midi",
                            name: "Prompt for Attack Damage",
                            hint: "Automatically opens the damage dialog when your player character's attack roll hits target AC (if enabled by the GM). Turn off to roll damage manually from the chat card.",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAutoRollAttackDamage",
                            introduced: "14.28.5",
                            pairedWith: "autoRollAttackDamage",
                            unavailableWith: "midi",
                            name: "Auto-Roll Attack Damage",
                            hint: "Automatically rolls damage immediately when your player character's attack roll hits target AC (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAutoRollSaveDamage",
                            introduced: "14.28.5",
                            pairedWith: "enableAutoRollSaveDamage",
                            unavailableWith: "midi",
                            name: "Auto-Open Damage for Saves",
                            hint: "Automatically opens the damage roll dialog when you use a Save-type activity with damage (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableConditionalDamage",
                            introduced: "14.45.0",
                            pairedWith: "enableConditionalDamage",
                            name: "Conditional Damage Bonuses",
                            hint: "Offers toggles in damage roll dialogs for Sneak Attack, Hex, Hunter's Mark, Great Weapon Master (2024), Brutal Strike, Charger (2024), Savage Attacker (2024), Boon of Irresistible Offense (2024), Genie's Wrath and the Cleave weapon mastery malus, plus Player's Handbook class features, species traits and spell bonuses (Colossus Slayer, Divine Strike, Primal Strike, Divine Fury, Frenzy, Dreadful Strikes, Dread Ambusher, Elemental Epitome, Fire's Burn, Frost's Chill, Celestial Revelation, Lunar Form, Psionic Strike, Hand of Harm, Eldritch Smite, Lifedrinker, Empowered Evocation, Radiant Soul) and from other official books (Pull of Death, Polar Strikes, Power from Pain, Ominous Strikes, Arcane Jolt, Lightning Launcher, Guided Precision, Arcane Firearm, Alchemical Savant, Arcane Conduit, Power from Beyond, Power Surge, Dreaded Necrosis, Perfect Poisoner, and World of Warcraft's Fury of the Small, Touch of the Grave, Death and Decay, Touch of the Void, Havoc, Rain of Fire, Combo Strikes). Alchemical Savant and Power from Beyond also add to healing. Features that cost uses, Focus Points or a Pact slot spend them when ticked. Great Weapon Fighting, Elemental Adept, Tavern Brawler, Clean Hits, Devourer, the Unholy Rune limit and vorpal weapons ignoring Resistance to Slashing damage apply automatically, remembering your choices across rolls (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableDiceRerolls",
                            introduced: "14.167.0",
                            pairedWith: "enableDiceRerolls",
                            name: "Dice Rerolls",
                            hint: "Shows the reroll entries in the right-click menu of chat cards (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableRecklessAttack",
                            introduced: "14.80.0",
                            pairedWith: "enableRecklessAttack",
                            name: "Reckless Attack Choice",
                            hint: "Offers the Reckless Attack choice (dialog checkbox or prompt) on your first attack of the turn (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAutoThrownMode",
                            introduced: "14.134.0",
                            pairedWith: "enableAutoThrownMode",
                            name: "Thrown Attack Mode",
                            hint: "Preselects the Thrown attack mode when your target is out of melee reach (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableProjectileTargeting",
                            introduced: "14.157.0",
                            pairedWith: "enableProjectileTargeting",
                            unavailableWith: "midi",
                            name: "Projectile Targeting",
                            hint: "After casting Magic Missile, Scorching Ray, Eldritch Blast and similar spells, click a creature for each dart, ray or beam (if enabled by the GM). Turn off to target and roll them yourself from the chat card.",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "projectileRollDialogs",
                            introduced: "14.157.0",
                            name: "Show Roll Dialogs",
                            hint: "Opens the attack and damage roll dialogs for each ray or dart target. When off, they are rolled without dialogs. Shift, Alt or Ctrl on the click skip the attack dialog either way, as everywhere in D&D 5e.",
                            type: "Boolean",
                            default: true,
                            scope: "client",
                            parentKey: "clientEnableProjectileTargeting"
                        },
                        {
                            key: "clientEnableNoTargetWarning",
                            introduced: "14.115.0",
                            pairedWith: "enableNoTargetWarning",
                            name: "No-Target Warning",
                            hint: "Warns in roll and spell dialogs when your attack, damage, healing or spell has no target, or when your healing is aimed only at enemies, and offers you and your allies to check for healing and spells aimed at friends (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "noTargetWarningSkipped",
                            introduced: "14.115.0",
                            name: "When the Dialog Is Skipped",
                            hint: "What happens when you roll or use something without the dialog (e.g. Shift-click) and nothing is targeted, or your healing is aimed only at enemies. Ask before rolling only applies to rolls and spells you start yourself, and lists you and your allies to pick from for healing and spells aimed at friends. Damage rolled automatically, and rolls with midi-qol, get the notification.",
                            type: "Select",
                            default: "notify",
                            choices: [
                                { value: "notify", label: "Notification" },
                                { value: "confirm", label: "Ask before rolling" },
                                { value: "none", label: "Nothing" }
                            ],
                            scope: "client",
                            parentKey: "clientEnableNoTargetWarning"
                        },
                        {
                            key: "clientEnableBrutalStrike",
                            introduced: "14.113.0",
                            pairedWith: "enableBrutalStrike",
                            name: "Brutal Strike Choice",
                            hint: "Offers Brutal Strike at the attack roll (dialog checkbox or prompt) and asks for its effect after a hit. When off, Brutal Strike stays a toggle in the damage roll dialog (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "brutalStrikeFollowPrompt",
                            introduced: "14.113.0",
                            name: "Prompt on Later Attacks",
                            hint: "When the attack roll dialog is skipped, asks before each later Strength attack of your turn whether to use Brutal Strike, while it is still unused.",
                            type: "Boolean",
                            default: true,
                            scope: "client",
                            parentKey: "clientEnableBrutalStrike"
                        },
                        {
                            key: "clientEnableInitiativePrompt",
                            introduced: "14.28.5",
                            pairedWith: "promptForInitiative",
                            name: "Prompt for Initiative",
                            hint: "Prompts you with the initiative roll dialog when your token is added to combat (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAutoRollInitiative",
                            introduced: "14.28.5",
                            pairedWith: "autoRollInitiative",
                            name: "Auto-Roll Initiative",
                            hint: "Automatically rolls initiative immediately when your token is added to combat (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAlertInitiativeSwap",
                            introduced: "14.136.0",
                            pairedWith: "enableAlertInitiativeSwap",
                            name: "Alert Initiative Swap",
                            hint: "After your creature with the Alert feat rolls initiative, whispers a card for swapping with an ally (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableSelfEffectApplication",
                            introduced: "14.28.5",
                            pairedWith: "enableSelfEffectApplication",
                            name: "Apply My Self Effects Automatically",
                            hint: "Applies the effects of your abilities that only affect you (e.g. Rage, Shield) as soon as you use them, if they are on the GM's Auto-Apply list (if enabled by the GM). When off, you apply them yourself from the chat card's effect tray.",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableHealerFeat",
                            introduced: "14.137.0",
                            pairedWith: "enableHealerFeat",
                            name: "Healer Feat Automation",
                            hint: "Battle Medic uses your target's Hit Point Die, and Healing Rerolls reroll 1s on your healing spells (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableLifeDomain",
                            introduced: "14.138.0",
                            pairedWith: "enableLifeDomain",
                            name: "Life Domain Automation",
                            hint: "Supreme Healing maximizes your healing spell dice, and Blessed Healer heals you after healing others (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableDeathSavePrompt",
                            introduced: "14.28.5",
                            pairedWith: "enableDeathSavePrompt",
                            name: "Prompt for Death Saves",
                            hint: "Automatically opens the death save roll dialog when you start your combat turn at 0 HP (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "suppressDamagePrompt",
                            introduced: "14.10.0",
                            pairedWith: "enablePlayerDamagePrompt",
                            name: "Suppress Damage Prompts",
                            hint: "Hide incoming player damage prompt whispers in chat for yourself.",
                            type: "Boolean",
                            default: false,
                            scope: "user"
                        },
                        {
                            key: "clientEnableAggregateShortRestRolls",
                            introduced: "14.41.0",
                            pairedWith: "enableAggregateShortRestRolls",
                            name: "Aggregate Short Rest Hit Dice Rolls",
                            hint: "Consolidate your short rest hit dice rolls into a single aggregated chat card and changelog (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        }
                    ]
                },
                {
                    id: "clientVisuals",
                    title: "Interface & Visual Enhancements",
                    icon: "fa-solid fa-wand-magic-sparkles",
                    settings: [
                        {
                            key: "clientCursorHints",
                            introduced: "14.28.5",
                            pairedWith: "enableCursorHints",
                            name: "Cursor Keyboard Hints",
                            hint: "Displays floating Alt/Shift/Ctrl modifier badges near your cursor. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientHiddenColumnIndicator",
                            introduced: "14.123.0",
                            pairedWith: "enableHiddenColumnIndicator",
                            name: "Hidden Column Indicator",
                            hint: "Shows a badge on sheet item lists when columns are hidden because the sheet is too narrow, and lists the hidden values in item tooltips. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientRollModeHighlight",
                            introduced: "14.28.5",
                            pairedWith: "enableRollModeHighlight",
                            name: "Roll Mode Highlight",
                            hint: "Highlights the recommended button in roll dialogs: Advantage, Normal or Disadvantage for d20 rolls, Critical or Normal for damage. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientChatCardStyling",
                            introduced: "14.28.5",
                            pairedWith: "enableChatCardStyling",
                            name: "Chat Card Styling Improvements",
                            hint: "Applies enhanced action buttons with text labels and ability shorthand (e.g. CON Save), roll badges, multi-die indicators, and color coding to chat cards on your screen. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableRollBreakdownDetails",
                            introduced: "14.43.0",
                            pairedWith: "enableRollBreakdownDetails",
                            name: "Detailed Roll Breakdown Overlay",
                            hint: "Displays the comprehensive breakdown showing the base die and modifier sources (e.g. +3 STR bonus, +2 PB, +1d4 Bless, -2 Exhaustion 1) when clicking roll totals (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableRetroactiveAdvantage",
                            introduced: "14.29.0",
                            pairedWith: "enableRetroactiveAdvantage",
                            name: "Retroactive Advantage/Disadvantage",
                            hint: "Display retroactive advantage/disadvantage buttons on d20 rolls (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientCompendiumBrowserColumns",
                            introduced: "14.83.0",
                            pairedWith: "enableCompendiumBrowserColumns",
                            name: "Compendium Browser Columns",
                            hint: "Extra sortable columns in the Compendium Browser results. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientItemSheetAttunementTag",
                            introduced: "14.33.0",
                            pairedWith: "enableItemSheetAttunementTag",
                            name: "Item Sheet Attunement Tag",
                            hint: "Shows the attunement tag on magic item sheets. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        }
                    ]
                },
                {
                    id: "clientCanvas",
                    title: "Canvas & Templates",
                    icon: "fa-solid fa-shapes",
                    settings: [
                        {
                            key: "clientEnableTemplateTargeting",
                            introduced: "14.28.5",
                            pairedWith: "enableTemplateTargeting",
                            unavailableWith: "midi",
                            name: "Auto-Target Tokens in Spell Templates",
                            hint: "Automatically targets tokens inside spell templates placed by you (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableTemplateGridSnap",
                            introduced: "14.28.5",
                            pairedWith: "enableTemplateGridSnap",
                            unavailableWith: "midi",
                            name: "Snap Templates to Grid Intersections",
                            hint: "Snaps circle and square spell templates to grid intersections when placed by you (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientTemplateControlsHUD",
                            introduced: "14.35.0",
                            pairedWith: "enableTemplateControlsHUD",
                            name: "Template Placement Controls HUD & Scroll Rotation",
                            hint: "Shows a floating HUD banner with key controls and inverts wheel scrolling during template placement so scrolling rotates the template and Shift + scroll zooms the canvas. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableAutoAttachSelfEmanations",
                            introduced: "14.37.0",
                            pairedWith: "enableAutoAttachSelfEmanations",
                            name: "Auto-Attach Self Emanation Templates",
                            hint: "Automatically attaches self-targeted emanation templates (e.g. Spirit Guardians, Paladin auras) directly to your token without requiring manual canvas placement (if enabled by the GM).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "clientSummonControlsHUD",
                            introduced: "14.36.0",
                            pairedWith: "enableSummonControlsHUD",
                            name: "Summoning Placement Controls HUD",
                            hint: "Shows a floating HUD banner with key controls, live distance vs. max range badge, and canvas range ring during summoning placement. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        },
                        {
                            key: "clientEnableHoverArmorClass",
                            introduced: "14.133.0",
                            pairedWith: "enableHoverArmorClass",
                            name: "Armor Class on Hover",
                            hint: "Shows a token's Armor Class when you hover it (if enabled by the GM and you may see it).",
                            type: "Boolean",
                            default: true,
                            scope: "client"
                        },
                        {
                            key: "hoverArmorClassPosition",
                            introduced: "14.133.0",
                            name: "Armor Class Label Position",
                            hint: "Where the Armor Class label appears. Pick the same side as the Label Position of Nik's DnD5e Cover (or Simple Cover 5e) to show both labels next to each other.",
                            type: "Select",
                            default: "above",
                            choices: [
                                { value: "above", label: "Above the token" },
                                { value: "on", label: "Centered on the token" },
                                { value: "below", label: "Below the token" }
                            ],
                            scope: "client",
                            parentKey: "clientEnableHoverArmorClass"
                        },
                        {
                            key: "clientConditionHud",
                            introduced: "14.63.0",
                            pairedWith: "enableConditionHud",
                            name: "Token HUD Condition Palette",
                            hint: "Shows the Token HUD's status palette as a labelled, grouped list. Turn off for the original icon grid. Use World Setting follows the GM.",
                            type: "Select",
                            default: "world",
                            choices: overrideSchemaChoices(),
                            overridesWorld: true,
                            scope: "client"
                        }
                    ]
                }
            ]
        },
        {
            id: "uiVisuals",
            label: "UI & Visuals",
            icon: "fa-solid fa-palette",
            description: "The interface: sidebar, sheets, roll dialogs, chat log and compendiums.",
            sections: [
                {
                    id: "uiGeneral",
                    title: "General Interface",
                    icon: "fa-solid fa-desktop",
                    settings: [
                        {
                            key: "enableCursorHints",
                            kind: "interface",
                            introduced: "14.0.0",
                            docs: "cursor-keyboard-hints",
                            keywords: ["modifier keys", "Shift", "Alt", "Ctrl", "fast forward"],
                            name: "Cursor Keyboard Hints",
                            hint: "Displays small floating icons near the mouse cursor when modifier keys configured in the DnD5e system (such as Skip Dialog, Advantage, or Disadvantage) are held down.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableBloodDropIcon",
                            kind: "interface",
                            introduced: "14.1.0",
                            docs: "blood-drop-bloodied-icon",
                            keywords: ["bloodied", "icon"],
                            name: "Blood Drop Bloodied Icon",
                            hint: "Replaces the default DnD5e \"bloodied\" condition icon with a red blood drop icon.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            requiresReload: true
                        }
                    ]
                },
                {
                    id: "uiSheets",
                    title: "Sheets & Items",
                    icon: "fa-solid fa-file-lines",
                    settings: [
                        {
                            key: "actorItemDragBehavior",
                            offValue: "copy",
                            kind: "workflow",
                            introduced: "14.53.0",
                            docs: "dragging-items-between-actors",
                            keywords: ["drag and drop", "loot", "transfer", "give item", "inventory", "trade"],
                            name: "Dragging Items Between Actors",
                            hint: "What happens when you drag an inventory item from one actor's sheet to another, e.g. from a character to a group. \"Always Move\" removes it from the original actor. \"Move, but Copy from NPCs\" leaves NPCs' gear in place so you can loot without changing their stat blocks. \"Always Copy\" keeps the D&D 5e default. Hold Shift to force a move or Ctrl to force a copy. Items are copied whenever you aren't allowed to remove them from the original actor. Spells, features and classes are always copied.",
                            type: "Select",
                            default: "move",
                            choices: [
                                { value: "move", label: "Always Move" },
                                { value: "moveExceptNPC", label: "Move, but Copy from NPCs" },
                                { value: "copy", label: "Always Copy (D&D 5e Default)" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "enableLanguageFilter",
                            kind: "workflow",
                            introduced: "14.99.0",
                            docs: "world-language-filter",
                            keywords: ["languages", "setting", "campaign", "homebrew", "hide", "species", "background", "advancement", "Thieves' Cant", "Druidic"],
                            name: "World Language Filter",
                            hint: "Limits the languages offered in the actor Languages dialog and in species, background and class advancements (e.g. \"choose one Standard language\") to the ones used in your world. Languages an actor already has are kept, and monsters keep the languages in their statblocks.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        },
                        {
                            key: "languageFilterMode",
                            introduced: "14.99.0",
                            name: "Filter Mode",
                            hint: "Hide the listed languages, or offer only the listed languages.",
                            type: "Select",
                            default: "hide",
                            choices: [
                                { value: "hide", label: "Hide Listed Languages" },
                                { value: "allow", label: "Offer Only Listed Languages" }
                            ],
                            scope: "world",
                            parentKey: "enableLanguageFilter"
                        },
                        {
                            key: "languageFilterList",
                            introduced: "14.99.0",
                            name: "Languages",
                            list: true,
                            choicePicker: {
                                getGroups: getLanguageGroups,
                                normalize: findLanguageKey,
                                noun: "languages",
                                resetTitle: "Uncheck all languages",
                                // Eye icons when hiding, checkboxes when listing the only languages offered
                                mode: (readValue) => (readValue("languageFilterMode") === "allow" ? "select" : "hide")
                            },
                            hint: "The languages to hide, or the only ones offered, depending on Filter Mode. Picking a category (All Standard Languages) or a language with dialects (Primordial) covers everything under it. Nothing picked filters nothing.",
                            type: "Array",
                            default: [],
                            scope: "world",
                            parentKey: "enableLanguageFilter"
                        },
                        {
                            key: "enableUnlinkCompendiumSource",
                            kind: "interface",
                            introduced: "14.175.0",
                            docs: "unlink-compendium-source",
                            keywords: ["original source", "configure source", "compendium", "imported", "link", "source book"],
                            name: "Unlink Compendium Source",
                            hint: "Adds a button to the Configure Source dialog of actors and items that removes the link to the compendium entry they were imported from (Original Source). The link is only a record of origin: neither document updates the other.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSpellScrollImage",
                            kind: "interface",
                            introduced: "14.176.0",
                            docs: "official-spell-scroll-image",
                            keywords: ["spell scroll", "create scroll", "dungeon master's guide", "dmg", "icon", "artwork"],
                            name: "Official Spell Scroll Image",
                            hint: "Newly created spell scrolls use the spell scroll art of the official Dungeon Master's Guide (2024) module. Has no effect when that module isn't installed. Existing scrolls keep their image.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableItemSheetAttunementTag",
                            kind: "interface",
                            introduced: "14.33.0",
                            docs: "item-sheet-attunement-tag",
                            keywords: ["magic item", "attuned"],
                            name: "Item Sheet Attunement Tag",
                            hint: "Adds a clear 'Attunement Required' or 'No Attunement Required' tag to magic item sheets. Clicking an attunement badge on an owned item allows quickly toggling the attuned state.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "itemSheetAttunementTag_placement",
                            introduced: "14.33.0",
                            name: "Attunement Tag Placement",
                            hint: "Where to display the attunement tag on item sheets: both header and description pills, header badge only, description pills only, or header subtitle line only.",
                            type: "Select",
                            default: "both",
                            choices: [
                                { value: "both", label: "Header & Description Pills" },
                                { value: "header", label: "Header Badge Only" },
                                { value: "description", label: "Description Pills Only" },
                                { value: "subtitle", label: "Header Subtitle Only" }
                            ],
                            scope: "world",
                            parentKey: "enableItemSheetAttunementTag"
                        },
                        {
                            key: "itemSheetAttunementTag_tooltip",
                            introduced: "14.33.0",
                            name: "Show in Item Tooltips",
                            hint: "Also displays the Attunement Required or No Attunement Required pill in rich item tooltips (e.g. when hovering over items in actor sheets, compendiums, or chat links).",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableItemSheetAttunementTag"
                        },
                        {
                            key: "enableSheetPlusCompendium",
                            kind: "workflow",
                            introduced: "14.14.0",
                            docs: "item--spell--feature-add-choice-dialog",
                            keywords: ["add item", "plus button", "compendium browser"],
                            name: "Item/Spell/Feature Add: Choice Dialog",
                            hint: "When clicking the '+' button on character sheets, prompts to choose between creating a new document or opening the pre-filtered Compendium Browser.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSpellSlotsLeftToRight",
                            kind: "interface",
                            introduced: "14.72.0",
                            docs: "spell-slots-expend-left-to-right",
                            keywords: ["spell slot", "pips", "expend", "spellbook", "left to right"],
                            name: "Spell Slots Expend Left to Right",
                            hint: "On actor sheets, expended spell slots fill up from the left, and clicking a slot expends it and every slot to its left. Clicking the right-most expended slot restores it. D&D 5e itself expends from the right, so clicking the 1st slot expends all the others. Temporary slots keep the D&D 5e behaviour.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableHiddenColumnIndicator",
                            kind: "interface",
                            introduced: "14.123.0",
                            docs: "hidden-column-indicator",
                            keywords: ["columns", "inventory", "spellbook", "weight", "price", "narrow", "sheet width", "resize"],
                            name: "Hidden Column Indicator",
                            hint: "D&D 5e hides item list columns (weight, price, range, uses…) when a sheet is too narrow. A badge in the section header then shows how many are hidden and names them, clicking it widens the sheet just enough to show them, and the item tooltip lists the hidden values.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableNpcHpScaling",
                            kind: "workflow",
                            introduced: "14.21.1",
                            docs: "npc-hit-point-scaling-buttons",
                            keywords: ["hit dice", "monster", "HP formula"],
                            name: "NPC Hit Points Scaling Buttons",
                            hint: "Adds plus and minus buttons to the NPC Hit Points configuration dialog to easily scale hit dice and recalculate average HP and formula.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableNpcSpellcastingBuilder",
                            kind: "workflow",
                            introduced: "14.98.0",
                            docs: "npc-spellcasting-builder",
                            keywords: ["monster", "spellcasting", "innate", "at will", "per day", "cast activity", "statblock"],
                            name: "NPC Spellcasting Builder",
                            hint: "Adds a Spellcasting Builder to the header menu of NPC sheets and Spellcasting features. Pick spells per frequency (At Will, 3/Day, 2/Day, 1/Day) and it creates the Spellcasting feature in the 2024 Monster Manual format: one Cast activity per spell and the matching description.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutomationSection",
                            kind: "workflow",
                            introduced: "14.179.0",
                            docs: "automation-section",
                            keywords: ["homebrew", "flags", "custom", "projectiles", "lifesteal", "evasion", "magic resistance", "recognized", "identifier"],
                            name: "Automation Section",
                            hint: "An Automation section on the Details tab of item, feature, spell and effect sheets, for GMs. It shows which of this module's automations apply and why, and gives your homebrew the same automations by picking them from a list. Turning this off only hides the section: automations you set keep working.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSpellListManager",
                            kind: "workflow",
                            introduced: "14.177.0",
                            docs: "spell-list-manager",
                            keywords: ["spell list", "class spells", "homebrew", "custom spells", "journal", "compendium browser", "wizard", "cleric"],
                            name: "Spell List Manager",
                            hint: "Put custom spells on class and other spell lists: in a Spell Lists section on the Details tab of spell sheets, or many at once in the Spell List Manager (Open button here, Spell Lists button in the Items sidebar, or a spell compendium's context menu). Changes apply without a reload. Turning this off takes the managed lists out of the game until you turn it on again.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "rollDialogs",
                    title: "Roll Dialogs",
                    icon: "fa-solid fa-dice-d20",
                    settings: [
                        {
                            key: "enableRollModeHighlight",
                            kind: "interface",
                            introduced: "14.25.0",
                            docs: "roll-mode-highlight",
                            keywords: ["advantage", "disadvantage", "critical", "damage", "recommended"],
                            name: "Roll Mode Highlight",
                            hint: "Persistently highlights the button the system recommends in roll dialogs, so it stays visible after interacting with other fields: Advantage, Normal or Disadvantage for d20 rolls (e.g. Advantage for War Caster, Disadvantage from a condition), and Critical or Normal for damage rolls (Critical after a critical hit). Follows Automated Conditions 5e's recommendation when active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "rollModeHighlightStyle",
                            introduced: "14.25.0",
                            name: "Highlight Style",
                            hint: "Glow: pulsing gold/blue box-shadow. Border: coloured inset border. Badge: small \"Recommended\" label above the button. Fill: translucent background fill.",
                            type: "Select",
                            default: "glow",
                            choices: [
                                { value: "glow",   label: "Glow (pulsing shadow)" },
                                { value: "border", label: "Border (inset outline)" },
                                { value: "badge",  label: "Badge (Recommended label)" },
                                { value: "fill",   label: "Fill (background)" },
                                { value: "none",   label: "None" }
                            ],
                            scope: "world",
                            parentKey: "enableRollModeHighlight"
                        },
                        {
                            key: "rollModeHighlightColor",
                            introduced: "14.25.0",
                            name: "Highlight Color",
                            hint: "Custom color for the calculated roll mode highlight. Overrides the per-mode default colors. Reset to #c9a227 to restore the default gold tone.",
                            type: "Color",
                            default: "#c9a227",
                            scope: "world",
                            parentKey: "enableRollModeHighlight"
                        }
                    ]
                },
                {
                    id: "chatLog",
                    title: "Chat Log",
                    icon: "fa-solid fa-comments",
                    settings: [
                        {
                            key: "enableChatCardStyling",
                            kind: "interface",
                            introduced: "14.28.0",
                            docs: "chat-card-styling-improvements",
                            keywords: ["buttons", "colors"],
                            name: "Chat Card Styling Improvements",
                            hint: "Enhances DnD5e chat cards with improved visuals, such as making action buttons (Attack, Damage, Save with ability shorthand like CON Save, Check, Heal) larger, clearer, and color-coded with text labels in both light and dark themes.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableRollBreakdownDetails",
                            kind: "interface",
                            introduced: "14.43.0",
                            docs: "detailed-roll-breakdown-overlay",
                            keywords: ["tooltip", "modifiers", "bonus", "roll total"],
                            name: "Detailed Roll Breakdown Overlay",
                            hint: "Replaces the unlabeled numbers in the roll total popover with a comprehensive breakdown showing the base die, dice rolls, and where every bonus/penalty originates (e.g. +3 STR bonus, +2 PB, +1d4 Bless, -2 Exhaustion 1).",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoCollapseHostileDamageTrays",
                            kind: "interface",
                            introduced: "14.31.0",
                            docs: "auto-collapse-hostile--unowned-damage--healing-trays",
                            keywords: ["damage tray", "apply damage"],
                            name: "Auto-Collapse Hostile Damage Trays for GM",
                            hint: "Automatically collapses damage and healing application trays for the GM when rolls from hostile NPCs, or healing and temporary HP rolls from anyone, target only player characters whose players are connected, and DnD5e's 'Allow Players to Apply Damage' setting is enabled. With DnD5e's 'Allow Players to Apply Effects' enabled, a card's effect tray also collapses when all its targets belong to connected players, who apply the effects themselves.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoCollapsePlayerDamageTrays",
                            kind: "interface",
                            introduced: "14.38.0",
                            docs: "auto-collapse-hostile--unowned-damage--healing-trays",
                            keywords: ["damage tray", "apply damage"],
                            name: "Auto-Collapse Unowned Damage Trays for Players",
                            hint: "Automatically collapses damage application trays for players when no targeted tokens are owned by them (such as damage rolls targeting NPCs). For healing or temporary HP rolls aimed at enemies, the tray is not collapsed and starts on selected tokens.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAggregateShortRestRolls",
                            kind: "interface",
                            introduced: "14.41.0",
                            docs: "aggregate-short-rest-hit-dice-rolls",
                            keywords: ["hit dice", "short rest", "changelog"],
                            name: "Aggregate Short Rest Hit Dice Rolls",
                            hint: "Aggregates all hit dice rolls made during a short rest into a single chat card and consolidates changelogs into two summary entries (HP & Hit Dice) when niks-tiny-changelogs is used. Rolls 3D dice per click for the active player without chat spam.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "compendiumSidebar",
                    title: "Compendiums",
                    icon: "fa-solid fa-book-bookmark",
                    settings: [
                        {
                            key: "enableForceCompendiumBrowser",
                            kind: "workflow",
                            introduced: "14.0.0",
                            docs: "force-compendium-browser",
                            keywords: ["compendium packs"],
                            name: "Force Compendium Browser",
                            hint: "Forces non-GM users to open the DnD5e Compendium Browser when clicking the Compendium sidebar tab.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "allowShiftClickCompendiumSidebar",
                            introduced: "14.11.21",
                            name: "Allow Shift-Click to Bypass",
                            hint: "Players can hold Shift while clicking the Compendium tab to open the standard pack list.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableForceCompendiumBrowser"
                        },
                        {
                            key: "enableCompendiumBrowserColumns",
                            kind: "interface",
                            introduced: "14.83.0",
                            docs: "compendium-browser-columns",
                            keywords: ["compendium browser", "sort", "columns", "spell level", "rarity", "price", "challenge rating", "background"],
                            name: "Compendium Browser Columns",
                            hint: "Adds columns that fit the current tab to the Compendium Browser results and makes every column header click-to-sort (click again to reverse). Spells: level, school, concentration/ritual. Items: rarity (with attunement), price, weight. Monsters: CR, type. Feats: category, level. Classes: hit die, spellcasting, primary ability. Subclasses: class. Backgrounds: ability scores, feat. Vehicles: vehicle type.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                }
            ]
        },
        {
            id: "canvasTokens",
            label: "Canvas & Tokens",
            icon: "fa-solid fa-map",
            description: "Tokens, the Token HUD, and placing templates, summons and teleports on the canvas.",
            sections: [
                {
                    id: "tokens",
                    title: "Tokens & Token HUD",
                    icon: "fa-solid fa-chess-knight",
                    settings: [
                        {
                            key: "enableConditionHud",
                            kind: "interface",
                            introduced: "14.63.0",
                            docs: "token-hud-condition-palette",
                            keywords: ["status effects", "conditions", "exhaustion", "icons", "labels"],
                            name: "Token HUD Condition Palette",
                            hint: "Shows the Token HUD's status palette as a labelled list: conditions and other effects in separate groups, active ones highlighted with their level (e.g. Exhaustion 2) or an overlay mark, and the number of active statuses on the palette button. Hidden statuses are left out unless the token has them.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "hudHiddenStatuses",
                            introduced: "14.63.0",
                            name: "Hidden Statuses",
                            list: true,
                            statusPicker: { isCondition: isSystemCondition },
                            hint: "Statuses left out of the Token HUD palette for everyone. A hidden status still shows while a token has it, so it can be removed.",
                            type: "Array",
                            default: DEFAULT_HIDDEN_STATUSES,
                            scope: "world",
                            parentKey: "enableConditionHud"
                        },
                        {
                            key: "enableHoverArmorClass",
                            kind: "interface",
                            introduced: "14.133.0",
                            docs: "armor-class-on-hover",
                            keywords: ["AC", "armor class", "hover", "label", "Simple Cover", "Nik's DnD5e Cover", "cover", "distance"],
                            name: "Armor Class on Hover",
                            hint: "Hovering a token shows its Armor Class in a label above the token, styled like the ruler's distance labels. With Nik's DnD5e Cover (or Simple Cover 5e), its cover icon moves into the AC label, and its distance label sits next to the AC label when both are on the same side.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "hoverArmorClassVisibility",
                            introduced: "14.133.0",
                            name: "Who Sees Other Creatures' AC",
                            hint: "The GM always sees every AC, and players always see the AC of their own tokens. This decides whether players also see the AC of other creatures. Follow D&D 5e uses the system's Attack Roll Visibility setting: only when it shows everything, including the target's AC.",
                            type: "Select",
                            default: "system",
                            choices: [
                                { value: "system", label: "Follow D&D 5e (Attack Roll Visibility)" },
                                { value: "all", label: "Players see every AC" },
                                { value: "owned", label: "Players see only their own tokens" },
                                { value: "gm", label: "Only the GM" }
                            ],
                            scope: "world",
                            parentKey: "enableHoverArmorClass"
                        },
                        {
                            key: "enableFastestMovementAction",
                            kind: "rules",
                            introduced: "14.112.0",
                            docs: "fastest-movement-action",
                            keywords: ["movement action", "fly", "flying", "swim", "burrow", "climb", "speed", "default", "token hud"],
                            name: "Fastest Movement Action",
                            hint: "Tokens whose movement action is left on Default use the actor's fastest way of moving: Fly when it flies faster than it walks, or Swim, Climb or Burrow for a creature without a walking speed. Follows the actor when it gains or loses a speed (e.g. the Fly spell ends) or a condition stops it flying. An action picked on the Token HUD or token sheet is kept.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "templates",
                    title: "Templates & Placement",
                    icon: "fa-solid fa-shapes",
                    settings: [
                        {
                            key: "enableTemplateTargeting",
                            kind: "workflow",
                            introduced: "14.18.0",
                            docs: "auto-target-tokens-in-spell-templates",
                            keywords: ["AoE", "area of effect", "measured template", "targets"],
                            unavailableWith: "midi",
                            name: "Auto-Target Tokens in Spell Templates",
                            hint: "When a spell or ability template is placed on the canvas, automatically targets all tokens within the template area in real time.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "templateTargetingSculptSpells",
                            introduced: "14.135.0",
                            keywords: ["evoker", "evocation", "wizard", "sculpt spells", "allies"],
                            name: "Sculpt Spells",
                            hint: "When a wizard with Sculpt Spells casts an Evocation spell with a saving throw, up to 1 + the spell's level of their allies in the area are not targeted: player characters first, then those closest to the caster. A notification names them.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableTemplateTargeting"
                        },
                        {
                            key: "enableTemplateGridSnap",
                            kind: "workflow",
                            introduced: "14.4.0",
                            docs: "snap-templates-to-grid-intersections",
                            keywords: ["AoE", "area of effect", "measured template"],
                            unavailableWith: "midi",
                            name: "Snap Templates to Grid Intersections",
                            hint: "Forces circle and square/cube spell templates to snap to grid intersections instead of cell centers during placement. Hold Shift to override. Disabled while midi-qol is active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableGridConeRules",
                            kind: "rules",
                            introduced: "14.67.0",
                            docs: "rules-accurate-cones-on-square-grids",
                            keywords: ["AoE", "area of effect", "measured template", "cone", "grid", "Burning Hands", "Cone of Cold", "breath weapon"],
                            unavailableWith: "midi",
                            name: "Rules-Accurate Cones on Square Grids",
                            hint: "Cone templates on square grids cover whole squares as in the D&D grid rules: exactly 1, 2, 3, 4 … squares at 5, 10, 15, 20 … ft from a grid intersection, in one of 8 wedges between grid directions. Applies to every player. Disabled while midi-qol is active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableGridBasedTemplates",
                            kind: "rules",
                            introduced: "14.68.0",
                            docs: "grid-based-templates",
                            keywords: ["AoE", "area of effect", "measured template", "grid", "region", "sphere", "square", "diagonals", "Fireball"],
                            name: "Grid-Based Templates",
                            hint: "New templates of the chosen types are measured with the scene's grid rules instead of as round shapes: on a 5/5/5 square grid a 20 ft sphere covers a square, on hex grids round shapes follow the hexes. Existing templates keep their shape. Applies to every player.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "gridBasedTemplatesCircle",
                            introduced: "14.68.0",
                            name: "Circles and Spheres",
                            hint: "Circle, sphere and cylinder templates (and ellipses drawn with Foundry's template tools).",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "gridBasedTemplatesCone",
                            introduced: "14.68.0",
                            name: "Cones",
                            hint: "Cone templates. On square grids, Rules-Accurate Cones takes precedence when it is on.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "gridBasedTemplatesRectangle",
                            introduced: "14.68.0",
                            name: "Cubes and Squares",
                            hint: "Cube and square templates.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "gridBasedTemplatesLine",
                            introduced: "14.68.0",
                            name: "Lines",
                            hint: "Line templates: the length is measured along the grid.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "gridBasedTemplatesRing",
                            introduced: "14.68.0",
                            name: "Rings",
                            hint: "Ring templates.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "gridBasedTemplatesEmanation",
                            introduced: "14.68.0",
                            name: "Emanations",
                            hint: "Emanation templates around a creature.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableGridBasedTemplates"
                        },
                        {
                            key: "enableRemoveInstantaneousTemplates",
                            kind: "workflow",
                            introduced: "14.74.0",
                            docs: "remove-instantaneous-templates-on-turn-change",
                            keywords: ["AoE", "area of effect", "measured template", "delete", "cleanup", "Fireball", "combat", "turn", "Ice Storm", "Plant Growth", "keep", "exception", "Faerie Fire", "Slow", "Hypnotic Pattern", "snapshot"],
                            name: "Remove Instantaneous Templates on Turn Change",
                            hint: "In combat, deletes the templates of spells and abilities with an instantaneous duration (e.g. Fireball, Burning Hands, breath weapons) when the turn changes, and when the combat ends. Templates of lasting spells and hand-drawn templates stay.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "removeInstantaneousTemplatesKeep",
                            introduced: "14.90.0",
                            name: "Template Exceptions",
                            list: true,
                            listChoices: [
                                { value: "never", label: "Keep (remove by hand)" },
                                { value: "turnChange", label: "Next turn change" },
                                { value: "casterTurnStart", label: "Start of the caster's next turn" },
                                { value: "casterTurnEnd", label: "End of the caster's next turn" },
                                { value: "combatEnd", label: "When combat ends" }
                            ],
                            listChoiceDefault: "never",
                            hint: "By identifier or name, pick when a spell's template is removed. Instantaneous spells whose area lasts (e.g. Ice Storm's Difficult Terrain) stay longer. Spells with a duration whose area only picks the targets when cast (e.g. Faerie Fire, Slow) are removed too; other spells with a duration keep their templates.",
                            type: "Array",
                            default: TEMPLATE_EXCEPTIONS_DEFAULT,
                            scope: "world",
                            parentKey: "enableRemoveInstantaneousTemplates"
                        },
                        {
                            key: "enableTemplateControlsHUD",
                            kind: "interface",
                            introduced: "14.35.0",
                            docs: "template-placement-controls-hud--scroll-rotation",
                            keywords: ["rotate", "mouse wheel", "AoE"],
                            name: "Template Placement Controls HUD & Scroll Rotation",
                            hint: "Displays a floating HUD banner with key controls whenever placing a spell or item template on the canvas, and inverts wheel scrolling so that scrolling rotates the template and Shift + scroll zooms the canvas.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoAttachSelfEmanations",
                            kind: "workflow",
                            introduced: "14.37.0",
                            docs: "auto-attach-self-emanation-templates",
                            keywords: ["Spirit Guardians", "aura", "AoE"],
                            name: "Auto-Attach Self Emanation Templates",
                            hint: "When an actor uses an ability with an emanation template targeting Self (e.g. Spirit Guardians, Paladin auras), automatically attaches the template directly to the caster's token and skips manual canvas placement.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSummonControlsHUD",
                            kind: "interface",
                            introduced: "14.36.0",
                            docs: "enhanced-summoning-placement-hud--range-preview",
                            keywords: ["summon", "conjure", "range"],
                            name: "Summoning Placement Controls HUD",
                            hint: "Displays a floating HUD banner with key controls, live distance vs. max range badge, and canvas range boundary ring during summoning placement.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSummonPermissionNotice",
                            kind: "interface",
                            introduced: "14.103.0",
                            docs: "summoning-permission-notice",
                            keywords: ["summon", "permission", "Create Tokens", "Create Actors", "Allow Summoning", "player"],
                            name: "Summoning Permission Notice",
                            hint: "When a player uses a summoning spell or feature but isn't allowed to summon, a chat message whispered to them and the GMs names what's missing: the core permissions Create Tokens or Create Actors, the D&D 5e setting Allow Summoning, or ownership of the creature. At most once a day per player.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                }
            ]
        },
        {
            id: "combatFlow",
            label: "Combat Flow",
            icon: "fa-solid fa-flag-checkered",
            description: "Starting an encounter, initiative and turns, dropping to 0 HP, and wrapping up.",
            sections: [
                {
                    id: "combatSetup",
                    title: "Combat Setup & Initiative",
                    icon: "fa-solid fa-flag-checkered",
                    settings: [
                        {
                            key: "promptForInitiative",
                            kind: "workflow",
                            introduced: "14.18.0",
                            docs: "prompt--auto-roll-initiative",
                            keywords: ["combat start", "roll initiative"],
                            name: "Prompt for Initiative",
                            hint: "Prompts connected players (or GM for NPCs) with the initiative dialog when added to active combat.",
                            type: "Select",
                            default: "players",
                            choices: [
                                { value: "all", label: "For All" },
                                { value: "players", label: "For Players" },
                                { value: "npcs", label: "For NPCs" },
                                { value: "none", label: "For None" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "autoRollInitiative",
                            kind: "workflow",
                            introduced: "14.18.0",
                            docs: "prompt--auto-roll-initiative",
                            keywords: ["combat start", "roll initiative"],
                            name: "Auto-Roll Initiative",
                            hint: "Automatically rolls initiative immediately without showing a dialog when added to active combat.",
                            type: "Select",
                            default: "none",
                            choices: [
                                { value: "all", label: "For All" },
                                { value: "players", label: "For Players" },
                                { value: "npcs", label: "For NPCs" },
                                { value: "none", label: "For None" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "enableSummonInitiative",
                            kind: "rules",
                            introduced: "14.110.0",
                            docs: "summon-initiative",
                            keywords: ["summon", "companion", "Primal Companion", "Steel Defender", "Find Steed", "turn order", "combat tracker"],
                            name: "Summon Initiative",
                            hint: "Summoned creatures that act with their summoner use the summoner's initiative, take their turn right after them and don't roll their own, whether summoned during combat or already on the scene. Typing another number in the tracker releases a creature until its initiative is reset.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "summonInitiativeItems",
                            introduced: "14.110.0",
                            name: "Summons That Follow",
                            list: true,
                            hint: "Identifiers of the spells, features and items whose summoned creatures follow their summoner. Add homebrew summons here.",
                            type: "Array",
                            default: DEFAULT_SUMMON_INITIATIVE_ITEMS,
                            scope: "world",
                            parentKey: "enableSummonInitiative"
                        },
                        {
                            key: "enableSharedCompanionTurns",
                            introduced: "14.111.0",
                            docs: "summon-initiative",
                            keywords: ["Beast Master", "Primal Companion", "Steel Defender", "shared turn", "combat tracker"],
                            name: "Shared Companion Turns",
                            hint: "Companions whose rules say they act during your turn share it instead of getting their own: one Next Turn moves past both, and both show the turn marker. If the summoner is defeated, the companion gets its own turn.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableSummonInitiative"
                        },
                        {
                            key: "sharedTurnItems",
                            introduced: "14.111.0",
                            name: "Companions That Share a Turn",
                            list: true,
                            hint: "Identifiers of the features whose summoned creatures act during their summoner's turn. Add homebrew companions here.",
                            type: "Array",
                            default: DEFAULT_SHARED_TURN_ITEMS,
                            scope: "world",
                            parentKey: "enableSharedCompanionTurns"
                        },
                        {
                            key: "enableAlertInitiativeSwap",
                            kind: "workflow",
                            introduced: "14.136.0",
                            docs: "alert-initiative-swap",
                            keywords: ["Alert", "feat", "swap", "initiative", "combat tracker"],
                            name: "Alert Initiative Swap",
                            hint: "After a creature with the 2024 Alert feat rolls initiative, a card whispered to its owners lets it swap initiative with an ally in the same combat who isn't Incapacitated, until the first round has passed. Also in the combat tracker's right-click menu.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableInitiativeRecovery",
                            kind: "rules",
                            introduced: "14.145.0",
                            docs: "initiative-recovery",
                            keywords: ["Superior Inspiration", "Perfect Focus", "Perfect Self", "Persistent Rage", "Uncanny Metabolism", "Ever-Ready Shot", "initiative", "regain", "uses"],
                            name: "Initiative Recovery",
                            hint: "Features that give back uses when their owner rolls Initiative do so: Superior Inspiration, Perfect Self / Perfect Focus, Ever-Ready Shot and Soul Shatter automatically, Persistent Rage and Uncanny Metabolism when the owner chooses to. A whispered card lists what was regained.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "initiativeRecoveryPrompt",
                            introduced: "14.151.0",
                            name: "Optional Recovery Features",
                            hint: "How the owner chooses to use Persistent Rage or Uncanny Metabolism after rolling Initiative: a button on the whispered card, usable until the creature's Initiative changes or the combat ends, or a pop-up that asks right away.",
                            type: "Select",
                            default: "chat",
                            choices: [
                                { value: "chat", label: "Button in Chat" },
                                { value: "dialog", label: "Pop-up" }
                            ],
                            scope: "world",
                            parentKey: "enableInitiativeRecovery"
                        },
                        {
                            key: "enableLegendaryActionPlaceholders",
                            kind: "workflow",
                            introduced: "14.3.0",
                            docs: "legendary-action-placeholders",
                            keywords: ["boss", "legendary actions", "combat tracker"],
                            name: "Legendary Action Placeholders",
                            hint: "Inserts placeholder turns in the combat tracker after creatures' turns when legendary creatures are present, so legendary actions can be tracked. Player characters count as legendary too if they have a feature with a Legendary Action activation.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "showLegendaryActionPlaceholders",
                            introduced: "14.4.0",
                            name: "Show Placeholders to Players",
                            hint: "Make legendary action placeholder turns visible in the combat tracker to players.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableLegendaryActionPlaceholders"
                        },
                        {
                            key: "legendaryActionPlaceholderIcon",
                            introduced: "14.11.22",
                            name: "Placeholder Icon",
                            hint: "Select an icon for legendary action initiative placeholders.",
                            type: "FilePicker",
                            filePicker: "image",
                            default: "icons/svg/combat.svg",
                            scope: "world",
                            parentKey: "enableLegendaryActionPlaceholders"
                        },
                        {
                            key: "legendaryActionPlaceholderPlacement",
                            introduced: "14.81.0",
                            name: "Placeholder Placement",
                            hint: "After Every Creature's Turn: a placeholder follows every creature, except the turn of a legendary creature that is the only one in the fight. After Opposing Creatures' Turns: friendly legendary creatures only get placeholders after hostile creatures and hostile ones after friendly creatures (by token disposition); neutral and secret legendary creatures still get them after every creature. Applies to combats started afterwards.",
                            type: "Select",
                            default: "all",
                            choices: [
                                { value: "all", label: "After Every Creature's Turn" },
                                { value: "opposing", label: "After Opposing Creatures' Turns Only" }
                            ],
                            scope: "world",
                            parentKey: "enableLegendaryActionPlaceholders"
                        },
                        {
                            key: "autoSkipEmptyLegendaryPlaceholders",
                            introduced: "14.46.6",
                            name: "Auto-Skip When No Uses Left",
                            hint: "Automatically skip legendary action placeholder turns in the combat tracker when none of the legendary creatures that could act at that point has uses remaining, or the creature before it is defeated.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableLegendaryActionPlaceholders"
                        },
                        {
                            key: "enableEncounterDifficulty",
                            kind: "interface",
                            introduced: "14.166.0",
                            docs: "encounter-difficulty",
                            keywords: ["XP", "budget", "challenge rating", "CR", "combat tracker", "low", "moderate", "high", "2024"],
                            name: "Encounter Difficulty",
                            hint: "Shows the GM the encounter's difficulty in the combat tracker (Low, Moderate, High), by the XP budget of the 2024 rules. Hover it for the budgets and creatures.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "hitPoints",
                    title: "Hit Points, Death & Dying",
                    icon: "fa-solid fa-heart-crack",
                    settings: [
                        {
                            key: "enableAutoStatusZeroHP",
                            kind: "rules",
                            introduced: "14.7.0",
                            docs: "auto-apply-status-at-0-hp",
                            keywords: ["dead", "unconscious", "defeated", "downed", "0 HP"],
                            name: "Auto-Apply Status at 0 HP",
                            hint: "Automatically applies an overlay status condition to tokens when reaching 0 HP. Overrides DnD5e's native Downed Status Automation (autoApplyDowned). Defers to midi-qol's Add Dead/Unconscious when that is on.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        },
                        {
                            key: "autoStatusZeroHP_playerStatus",
                            introduced: "14.7.0",
                            name: "Player Token Status at 0 HP",
                            hint: "Overlay condition for player-owned tokens at 0 HP.",
                            type: "Select",
                            default: "unconscious",
                            choices: [
                                { value: "unconscious", label: "Unconscious" },
                                { value: "dead", label: "Dead" },
                                { value: "none", label: "None (disabled)" }
                            ],
                            scope: "world",
                            parentKey: "enableAutoStatusZeroHP"
                        },
                        {
                            key: "autoStatusZeroHP_npcStatus",
                            introduced: "14.7.0",
                            name: "NPC Token Status at 0 HP",
                            hint: "Overlay condition for GM/NPC tokens at 0 HP. Important NPCs fall unconscious instead so they can roll death saves.",
                            type: "Select",
                            default: "dead",
                            choices: [
                                { value: "unconscious", label: "Unconscious" },
                                { value: "dead", label: "Dead" },
                                { value: "none", label: "None (disabled)" }
                            ],
                            scope: "world",
                            parentKey: "enableAutoStatusZeroHP"
                        },
                        {
                            key: "autoStatusZeroHP_playerCombat",
                            introduced: "14.7.0",
                            name: "Player Token Combat Action at 0 HP",
                            hint: "Action in the combat tracker when player drops to 0 HP.",
                            type: "Select",
                            default: "none",
                            choices: [
                                { value: "defeated", label: "Mark Defeated" },
                                { value: "remove", label: "Remove from Combat" },
                                { value: "none", label: "None (do nothing)" }
                            ],
                            scope: "world",
                            parentKey: "enableAutoStatusZeroHP"
                        },
                        {
                            key: "autoStatusZeroHP_npcCombat",
                            introduced: "14.7.0",
                            name: "NPC Token Combat Action at 0 HP",
                            hint: "Action in the combat tracker when NPC drops to 0 HP. Important NPCs are never removed or marked defeated.",
                            type: "Select",
                            default: "defeated",
                            choices: [
                                { value: "defeated", label: "Mark Defeated" },
                                { value: "remove", label: "Remove from Combat" },
                                { value: "none", label: "None (do nothing)" }
                            ],
                            scope: "world",
                            parentKey: "enableAutoStatusZeroHP"
                        },
                        {
                            key: "enableDeathSavePrompt",
                            kind: "workflow",
                            introduced: "14.0.0",
                            docs: "prompt-for-death-saves",
                            keywords: ["death saving throw", "dying", "0 HP"],
                            name: "Prompt for Death Saves",
                            hint: "Whispers a Death Saving Throw button when a player starts their combat turn at 0 HP.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSecretDeathSaves",
                            kind: "rules",
                            introduced: "14.172.0",
                            docs: "secret-death-saves",
                            keywords: ["death saving throw", "blind", "private", "GM roll", "hidden", "stable", "dying", "0 HP"],
                            name: "Secret Death Saves",
                            hint: "Death saving throws of player characters are always rolled as Blind or Private GM Rolls, and a stabilized character keeps its three successes.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        },
                        {
                            key: "secretDeathSaves_mode",
                            introduced: "14.172.0",
                            name: "Death Save Roll Mode",
                            hint: "Blind: only the GM sees the roll and its result, and players don't see the successes and failures on the sheet. Private: the roller sees them too.",
                            type: "Select",
                            default: "blind",
                            choices: [
                                { value: "blind", label: "Blind GM Roll" },
                                { value: "private", label: "Private GM Roll" }
                            ],
                            scope: "world",
                            parentKey: "enableSecretDeathSaves"
                        },
                        {
                            key: "secretDeathSaves_npcs",
                            introduced: "14.172.0",
                            name: "Include NPCs",
                            hint: "Also applies to the death saves of NPCs (important NPCs).",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableSecretDeathSaves"
                        },
                        {
                            key: "enableDamageAtZeroHP",
                            kind: "rules",
                            introduced: "14.178.0",
                            docs: "damage-at-0-hit-points",
                            keywords: ["death save", "failure", "dying", "unconscious", "0 HP", "critical hit", "massive damage", "instant death"],
                            name: "Damage at 0 Hit Points",
                            hint: "Damage taken at 0 Hit Points adds a failed death save, two from a critical hit. For characters and important NPCs. Leaves it to midi-qol where that adds the failures itself.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "damageAtZeroHPMassive",
                            introduced: "14.178.0",
                            name: "Massive Damage",
                            hint: "Damage that equals or exceeds the Hit Point maximum kills outright: at 0 Hit Points, or when that much is left over after dropping to 0.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableDamageAtZeroHP"
                        },
                        {
                            key: "enableUndeadFortitude",
                            kind: "rules",
                            introduced: "14.65.0",
                            docs: "undead-fortitude-automation",
                            keywords: ["zombie", "undead", "0 HP", "Constitution save", "radiant", "critical hit"],
                            name: "Undead Fortitude Automation",
                            hint: "When damage would reduce a creature with Undead Fortitude to 0 HP, it rolls a Constitution save (DC 5 + the damage taken) and stays at 1 HP on a success. Radiant damage and critical hits skip the save. Also works with midi-qol damage.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "undeadFortitudeFastForward",
                            introduced: "14.65.0",
                            name: "Roll Without Dialog",
                            hint: "Roll the save straight away. When off, the roll dialog opens so you can add bonuses first.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableUndeadFortitude"
                        },
                        {
                            key: "enableDeathBursts",
                            kind: "rules",
                            introduced: "14.178.0",
                            docs: "death-bursts",
                            keywords: ["Death Burst", "Death Throes", "explode", "explosion", "mephit", "Balor", "magmin", "dies", "0 HP"],
                            name: "Death Bursts",
                            hint: "When a creature that explodes on death dies (mephits, magmins, the Balor and others), the GM gets a whispered card with the creatures in the area and a button that asks them for their saving throws.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableMaxHpReduction",
                            kind: "rules",
                            introduced: "14.146.0",
                            docs: "damage-hooks",
                            keywords: ["Life Drain", "Hit Point maximum", "Wight", "Wraith", "Specter", "Vampire", "Harm", "necrotic", "tempmax"],
                            name: "Hit Point Maximum Reduction",
                            hint: "Damage from Life Drain, the Vampire's Bite, Harm and the other attacks and spells that lower the target's Hit Point maximum by the damage taken lowers it with an Active Effect, which ends on a Long Rest (or delete it, e.g. for Greater Restoration). Several drains add up in one effect.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAbilityDrain",
                            kind: "rules",
                            introduced: "14.181.0",
                            docs: "ability-score-drain",
                            keywords: ["Shadow", "Strength Drain", "Draining Swipe", "ability score", "Strength", "stack", "combine"],
                            name: "Ability Score Drain",
                            hint: "Effects that lower an ability score, such as a Shadow's Strength Drain, add up in one effect when applied from the chat card again. Without this, only the latest one counts.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableLifesteal",
                            kind: "rules",
                            introduced: "14.146.0",
                            docs: "damage-hooks",
                            keywords: ["Vampiric Touch", "lifesteal", "regain Hit Points", "Vampire", "Enervation", "Sword of Life Stealing", "Temporary Hit Points"],
                            name: "Lifesteal",
                            hint: "When damage from Vampiric Touch, the Vampire's Bite or another attack or spell that heals its user by the damage dealt is applied, a healing roll for the attacker is prompted or posted (Temporary Hit Points where the rules say so), to apply from its card's tray.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableRetaliationDamage",
                            kind: "rules",
                            introduced: "14.146.0",
                            docs: "damage-hooks",
                            keywords: ["Armor of Agathys", "Fire Shield", "retaliation", "melee", "cold", "fire"],
                            name: "Retaliation Damage",
                            hint: "When a melee attack hits a creature protected by Armor of Agathys (while it has the spell's Temporary Hit Points) or Fire Shield (from within 5 feet), a roll of the spell's damage against the attacker is prompted or posted, to apply from its card's tray.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "damageHooksRollMode",
                            kind: "rules",
                            introduced: "14.146.0",
                            docs: "damage-hooks",
                            name: "Lifesteal and Retaliation Rolls",
                            hint: "How the healing roll of Lifesteal and the damage roll of Retaliation Damage are made: a card whispered to the roller's owners with a Roll button that opens the roll dialog, rolled automatically, or rolled and applied automatically. The roll card targets the creature that gains the healing or takes the damage; unless it was applied automatically, apply it from its tray.",
                            type: "Select",
                            default: "prompt",
                            choices: [
                                { value: "prompt", label: "Prompt for the Roll" },
                                { value: "auto", label: "Roll Automatically" },
                                { value: "autoApply", label: "Roll and Apply Automatically" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "enableEndOnDamage",
                            kind: "rules",
                            introduced: "14.146.0",
                            docs: "damage-hooks",
                            keywords: ["Sleep", "Hypnotic Pattern", "Catnap", "Friends", "Drow Poison", "wake up", "takes damage", "Unconscious"],
                            name: "Effects That End on Damage",
                            hint: "When a creature takes damage, effects that end then are removed: Sleep, Hypnotic Pattern, Catnap, Friends, Sleep Breath and similar. Poisons and abilities that only knock it out (Drow Poison, Oil of Taggit, the Pseudodragon's Sting) remove just the Unconscious condition.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "rests",
                    title: "Short & Long Rests",
                    icon: "fa-solid fa-campground",
                    settings: [
                        {
                            key: "enableHitDieBonuses",
                            kind: "rules",
                            introduced: "14.171.0",
                            unavailableWith: "restRecovery",
                            docs: "hit-point-die-bonuses",
                            keywords: ["hit dice", "Hit Point Dice", "Periapt of Wound Closure", "Blessing of Wound Closure", "Durable", "Black Blood Healing", "Verdan", "special traits", "advantage", "maximize", "short rest"],
                            name: "Hit Point Die Bonuses",
                            hint: "Hit Point Die rolls follow the items that change them: a worn Periapt of Wound Closure or the Blessing of Wound Closure doubles the Hit Points regained, Durable (2014) makes the minimum twice the Constitution modifier, Black Blood Healing rerolls a 1 or 2. Characters get Special Traits for a Hit Point Die bonus, advantage and maximized Hit Point Dice. Changing this setting reloads the page.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            requiresReload: true
                        },
                        {
                            key: "enableShortRestDice",
                            kind: "rules",
                            introduced: "14.171.0",
                            unavailableWith: "restRecovery",
                            docs: "song-of-rest--chef",
                            keywords: ["Song of Rest", "Bard", "Chef", "Cook's Utensils", "Replenishing Meal", "short rest", "hit dice"],
                            name: "Song of Rest & Chef",
                            hint: "A creature that spends Hit Point Dice during a Short Rest regains the extra Hit Points of a bard's Song of Rest and of a Chef's food, if a conscious party member has the feature (the Chef also needs Cook's Utensils). The dice are rolled with the rest and shown on its chat card.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSlotRecovery",
                            kind: "rules",
                            introduced: "14.171.0",
                            unavailableWith: "restRecovery",
                            docs: "arcane-recovery--natural-recovery",
                            keywords: ["Arcane Recovery", "Natural Recovery", "Wizard", "Druid", "Circle of the Land", "Arcane Grimoire", "spell slots", "short rest"],
                            name: "Arcane Recovery & Natural Recovery",
                            hint: "The Short Rest dialog of a wizard or Circle of the Land druid with a use of Arcane Recovery or Natural Recovery left lists their expended spell slots. Picked slots, up to the feature's combined level and level 5, are recovered when the rest ends, and the use is spent.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableResourceful",
                            kind: "rules",
                            introduced: "14.171.0",
                            unavailableWith: "restRecovery",
                            docs: "resourceful",
                            keywords: ["Resourceful", "Human", "Heroic Inspiration", "Inspiration", "long rest"],
                            name: "Resourceful",
                            hint: "Characters with Resourceful (2024 Human) gain Heroic Inspiration when they finish a Long Rest.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "encounterEnd",
                    title: "Encounter End",
                    icon: "fa-solid fa-trophy",
                    settings: [
                        {
                            key: "enableCombatExpTracker",
                            kind: "workflow",
                            introduced: "14.10.0",
                            docs: "combat-experience-tracker",
                            keywords: ["XP", "experience", "award", "level up"],
                            name: "Combat Experience Tracker",
                            hint: "Whispers an encounter summary to the GM tallying hostile NPC XP with a one-click button to distribute XP evenly to participating PCs.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        },
                        {
                            key: "enableAmmunitionRecovery",
                            kind: "workflow",
                            introduced: "14.145.0",
                            docs: "ammunition-recovery",
                            keywords: ["ammunition", "arrows", "bolts", "recover", "half", "after combat"],
                            name: "Ammunition Recovery",
                            hint: "Counts the ammunition each player character spends during a combat. When the combat ends, a card whispered to its owners offers to recover half of it (rounded down).",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "summonsCompanions",
                    title: "Summons, Companions & Leveling",
                    icon: "fa-solid fa-paw",
                    settings: [
                        {
                            key: "enableCompanionLevelSync",
                            kind: "rules",
                            introduced: "14.87.0",
                            docs: "companion-level-sync",
                            keywords: ["summon", "Primal Companion", "Beast Master", "level up", "hit points"],
                            name: "Companion Level Sync",
                            hint: "When a character levels up or changes an ability score, their companions summoned by class features (Primal Companion, …) update their AC, hit points, Hit Dice, proficiency and attack and damage bonuses. Damage already taken stays. Works for companions that keep one actor between summons; spell summons aren't changed.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableLevelChangeResources",
                            kind: "rules",
                            introduced: "14.109.0",
                            docs: "level-change-resources",
                            keywords: ["level up", "level down", "spell slots", "Pact Magic", "hit points", "Hit Dice", "uses", "Constitution", "Tough", "advancement"],
                            name: "Level Change Resources",
                            hint: "When a character gains or loses levels, new spell slots are ready to use, HP gained from the level, Constitution or Tough is added to current HP, and spent resources stay spent. Lost levels remove spent slots, Hit Dice and uses first, keep damage taken and never drop a conscious character to 0 HP.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSummonFullHp",
                            kind: "rules",
                            introduced: "14.87.0",
                            docs: "summon-at-full-hp",
                            keywords: ["summon", "Primal Companion", "Find Steed", "hit points", "heal"],
                            name: "Summon at Full HP",
                            hint: "Companions that keep one actor between summons (Primal Companion, Find Steed, …) arrive at full hit points, including the HP their summon adds, and lose Dead and Unconscious. Without it they keep their current HP: a Primal Companion's first summon shows 5 / 20 HP, and a re-summoned one keeps its old damage.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                }
            ]
        },
        {
            id: "rollsDamage",
            order: 40,
            label: "Rolls & Damage",
            icon: "fa-solid fa-burst",
            description: "Attack and damage rolls, applying damage and healing, and weapon masteries.",
            sections: [
                {
                    id: "attackDamage",
                    title: "Attack & Damage Rolls",
                    icon: "fa-solid fa-bullseye",
                    settings: [
                        {
                            key: "promptForAttackDamage",
                            kind: "workflow",
                            introduced: "14.19.0",
                            docs: "prompt--auto-roll-attack-damage",
                            keywords: ["damage roll", "hit"],
                            unavailableWith: "midi",
                            name: "Prompt for Attack Damage",
                            hint: "Opens the damage roll dialog automatically when an attack roll hits the target's AC. Disabled while midi-qol is active.",
                            type: "Select",
                            default: "all",
                            choices: [
                                { value: "all", label: "For All" },
                                { value: "players", label: "For Players" },
                                { value: "npcs", label: "For NPCs" },
                                { value: "none", label: "For None" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "autoRollStaticDamage",
                            introduced: "14.32.3",
                            name: "Auto-Roll Flat / Static Damage & Healing",
                            hint: "Automatically rolls damage or healing immediately without showing a dialog if the formula contains only static or derived values (no dice).",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "promptForAttackDamage"
                        },
                        {
                            key: "autoRollAttackDamage",
                            kind: "workflow",
                            introduced: "14.19.0",
                            docs: "prompt--auto-roll-attack-damage",
                            keywords: ["damage roll", "hit", "fast forward"],
                            unavailableWith: "midi",
                            name: "Auto-Roll Attack Damage",
                            hint: "Automatically rolls damage without dialog when an attack roll hits target AC. Takes precedence over Prompt. Disabled while midi-qol is active.",
                            type: "Select",
                            default: "none",
                            choices: [
                                { value: "all", label: "For All" },
                                { value: "players", label: "For Players" },
                                { value: "npcs", label: "For NPCs" },
                                { value: "none", label: "For None" }
                            ],
                            scope: "world"
                        },
                        {
                            key: "enableAutoRollSaveDamage",
                            kind: "workflow",
                            introduced: "14.7.0",
                            docs: "auto-open-damage-dialog-for-saves",
                            keywords: ["Fireball", "save damage"],
                            unavailableWith: "midi",
                            name: "Auto-Open Damage Dialog for Saves",
                            hint: "Automatically opens the damage roll dialog when a Save-type activity that includes damage (e.g. Fireball) is used.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enablePlayersRollOwnSaves",
                            kind: "workflow",
                            introduced: "14.93.0",
                            docs: "players-roll-their-own-saves",
                            keywords: ["Fireball", "saving throw", "save button", "ability check", "allies", "player characters", "roll dialog"],
                            unavailableWith: "midi",
                            name: "Players Roll Their Own Saves",
                            hint: "The GM's Save and Check buttons on a chat card skip player characters whose player is online (marked with a person icon in the card's target list): their players roll. Players can't roll for a token that isn't a target. Switch the card's target list to Selected tokens to roll for anyone.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "playersRollOwnSavesOffline",
                            introduced: "14.93.0",
                            name: "GM Rolls for Offline Players",
                            hint: "The GM still rolls for player characters whose player isn't logged in. When off, the GM never rolls for player characters from the card.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enablePlayersRollOwnSaves"
                        },
                        {
                            key: "enableRecklessAttack",
                            kind: "rules",
                            introduced: "14.80.0",
                            docs: "reckless-attack-automation",
                            keywords: ["Reckless Attack", "Barbarian", "advantage", "reckless"],
                            name: "Reckless Attack Automation",
                            hint: "A creature with Reckless Attack decides on its first attack roll of its turn, without using the feature: a checkbox in the attack roll dialog, or a Yes / No prompt when the dialog is skipped (e.g. midi-qol fast-forward). Attacking recklessly gives Advantage and makes the creature Reckless until the start of its next turn: attacks against it have Advantage, and its Strength attacks keep Advantage (2014 rules: melee weapon attacks, this turn only; 2024 rules: until its next turn). Follows the feature's 2014 / 2024 rules.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableProjectileTargeting",
                            kind: "workflow",
                            introduced: "14.157.0",
                            docs: "projectile-targeting",
                            keywords: ["Magic Missile", "Scorching Ray", "Eldritch Blast", "Spellfire Flare", "Steel Wind Strike", "Chromatic Orb", "leap", "dart", "ray", "beam", "projectile", "target", "upcast"],
                            unavailableWith: "midi",
                            name: "Projectile Targeting",
                            hint: "Spells that split darts, rays or beams between targets (Magic Missile, Scorching Ray, Eldritch Blast, Spellfire Flare, Steel Wind Strike, Chromatic Orb) skip the normal targeting: after casting, the canvas shows how many there are for the spell level and you click a creature for each one, within range. Each ray's attack is rolled against the creature clicked, with its damage on a hit; Magic Missile's darts are placed first and rolled together. Chromatic Orb (2024 rules) leaps on when its damage dice show a match: you click the next creature within 30 ft. Every target gets its own damage card. Esc stops; a Continue button on the chat card picks up the rest. Disabled while midi-qol is active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "projectileAggregateDamage",
                            introduced: "14.157.0",
                            name: "One Damage Roll per Target",
                            hint: "Several darts on the same creature are rolled as one roll: two Magic Missile darts deal 2d4 + 2 instead of two rolls of 1d4 + 1.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableProjectileTargeting"
                        },
                        {
                            key: "enableNoTargetWarning",
                            kind: "interface",
                            introduced: "14.115.0",
                            docs: "no-target-warning",
                            keywords: ["target", "no target", "warning", "attack", "damage", "healing", "roll dialog", "AC", "spell", "Bless", "allies", "theater of the mind", "enemy", "wrong target", "Lay on Hands"],
                            name: "No-Target Warning",
                            hint: "Warns in the attack, damage / healing and spell dialogs when nothing is targeted, and when healing or an effect meant for allies has only enemies targeted. Targeting a token while the dialog is open removes the warning, and the roll or chat card then uses that target (its AC for the hit check, and the card's targets). Healing and spells aimed at friends (Bless, Aid) list you and your allies to check, also on scenes without tokens, where the chat card then targets the characters themselves. When the dialog is skipped, a notification or, by personal choice, a question takes its place. Activities that affect Self are skipped. With midi-qol only the warning is shown: midi takes the targets when the activity is used, and has its own Requires Targets option. Changing it reloads the game.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            requiresReload: true
                        },
                        {
                            key: "noTargetWarningAttack",
                            introduced: "14.115.0",
                            name: "Attack Rolls",
                            hint: "Warn on attack rolls without a target.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "noTargetWarningDamage",
                            introduced: "14.115.0",
                            name: "Damage Rolls",
                            hint: "Warn on damage rolls without a target.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "noTargetWarningHealing",
                            introduced: "14.115.0",
                            name: "Healing Rolls",
                            hint: "Warn on healing rolls without a target, with you and your allies to check. Healing that only affects Self (e.g. Second Wind) never warns.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "noTargetWarningEffects",
                            introduced: "14.155.0",
                            name: "Spells and Features Without Rolls",
                            hint: "Warn in the spell slot / usage dialog of spells and features that target someone but roll neither attack nor damage: effects such as Bless or Aid (with you and your allies to check), and saves or checks such as Hold Person. Skipped: Self, area templates and Always Treat as Self items.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "noTargetWarningEnemies",
                            introduced: "14.165.0",
                            name: "Healing Aimed at Enemies",
                            hint: "Also warn when healing (e.g. Lay on Hands, Cure Wounds) or an effect meant for allies has only enemies targeted, typically the target left over from an attack. The warning lists you and your allies; checking one untargets the enemies. Enemies are tokens on the other side of the caster (Friendly against Hostile). Works whether or not the warnings for missing targets are on.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "noTargetWarningScene",
                            introduced: "14.115.0",
                            name: "When",
                            hint: "Always, only when the scene has tokens (keeps theatre-of-the-mind scenes quiet), or only during combat. The list of you and your allies still shows for healing and spells aimed at friends, without the warning.",
                            type: "Select",
                            default: "tokens",
                            choices: [
                                { value: "always", label: "Always" },
                                { value: "tokens", label: "When the scene has tokens" },
                                { value: "combat", label: "Only in combat" }
                            ],
                            scope: "world",
                            parentKey: "enableNoTargetWarning"
                        },
                        {
                            key: "enableBrutalStrike",
                            kind: "rules",
                            introduced: "14.113.0",
                            docs: "brutal-strike-automation",
                            keywords: ["Brutal Strike", "Improved Brutal Strike", "Barbarian", "Reckless Attack", "Forceful Blow", "Hamstring Blow", "Staggering Blow", "Sundering Blow"],
                            name: "Brutal Strike Automation",
                            hint: "A Barbarian with Brutal Strike (2024 rules) chooses it at the attack roll, next to Reckless Attack: the roll forgoes Advantage, a hit adds the extra damage (1d10, 2d10 at level 17) of the weapon's type, and the player (the GM when the player is offline) picks the effect: Forceful Blow (a chat reminder, tokens are moved by hand), Hamstring Blow, and from level 13 Staggering Blow and Sundering Blow; two different ones at level 17. Replaces the Brutal Strike toggle in the damage roll dialog. Also works with midi-qol. Changing it reloads the game.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            requiresReload: true
                        },
                        {
                            key: "enableIndomitableMight",
                            kind: "rules",
                            introduced: "14.102.0",
                            docs: "indomitable-might-automation",
                            keywords: ["Indomitable Might", "Barbarian", "Strength", "saving throw", "ability check", "minimum"],
                            name: "Indomitable Might Automation",
                            hint: "A creature with Indomitable Might (Barbarian level 18) uses its Strength score in place of the total of a Strength check or Strength saving throw when the total is lower. The chat card names the feature when it applies. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableBladesongBladework",
                            kind: "rules",
                            introduced: "14.94.0",
                            docs: "intelligence-for-weapon-attacks-bladesong--battle-ready",
                            keywords: ["Bladesong", "Bladesinger", "Bladework", "Intelligence", "Wizard", "attack ability", "Battle Ready", "Battle Smith", "Artificer", "Arcane Empowerment", "magic weapon"],
                            name: "Intelligence for Weapon Attacks (Bladesong & Battle Ready)",
                            hint: "Weapon attacks that may use Intelligence instead of Strength or Dexterity use it whenever its modifier is higher, for the attack and the damage: a Bladesinger's weapons they're proficient with while Bladesong is active (2024 rules), and a Battle Smith's magic weapons (Battle Ready). The attack roll dialog offers Intelligence too.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableConditionalDamage",
                            kind: "workflow",
                            introduced: "14.45.0",
                            docs: "conditional-damage-bonuses-sneak-attack-hex-hunters-mark-great-weapon-master-brutal-strike-charger-savage-attacker-boon-of-irresistible-offense--cleave",
                            keywords: ["Sneak Attack", "Hex", "Hunter's Mark", "GWM", "Great Weapon Master", "Brutal Strike", "Charger", "Savage Attacker", "Cleave", "Genie's Wrath", "Genie", "damage bonus", "Colossus Slayer", "Hunter's Prey", "Divine Strike", "Primal Strike", "Divine Fury", "Frenzy", "Dreadful Strikes", "Dread Ambusher", "Elemental Epitome", "Fire's Burn", "Frost's Chill", "Celestial Revelation", "Lunar Form", "Psionic Strike", "Hand of Harm", "Eldritch Smite", "Lifedrinker", "Empowered Evocation", "Radiant Soul", "Elemental Adept", "Foe Slayer", "Assassinate", "Pull of Death", "Circle of Mortality", "Polar Strikes", "Frigid Explorer", "Power from Pain", "Boon of Bloodshed", "Ominous Strikes", "Ancient Might", "Arcane Jolt", "Lightning Launcher", "Guided Precision", "Arcane Firearm", "Alchemical Savant", "Arcane Conduit", "Power from Beyond", "Empowered Channeling", "Power Surge", "Arcane Overload", "Dreaded Necrosis", "Grave Touched", "Perfect Poisoner", "Boon of Poison Mastery", "healing bonus", "World of Warcraft", "Fury of the Small", "Touch of the Grave", "Death and Decay", "Entropic Embrace", "Touch of the Void", "Metamorphosis", "Havoc", "Devourer", "Rain of Fire", "Fists of Fury", "Combo Strikes", "Clean Hits", "Unholy Rune", "Tavern Brawler", "Vorpal", "Vorpal Sword", "resistance"],
                            name: "Conditional Damage Bonuses",
                            hint: "Offers toggles in damage roll dialogs for Sneak Attack, Hex, Hunter's Mark, Great Weapon Master (2024), Brutal Strike, Charger (2024), Savage Attacker (2024), Boon of Irresistible Offense (2024), Genie's Wrath and the Cleave weapon mastery malus, plus Player's Handbook class features, species traits and spell bonuses (Colossus Slayer, Divine Strike, Primal Strike, Divine Fury, Frenzy, Dreadful Strikes, Dread Ambusher, Elemental Epitome, Fire's Burn, Frost's Chill, Celestial Revelation, Lunar Form, Psionic Strike, Hand of Harm, Eldritch Smite, Lifedrinker, Empowered Evocation, Radiant Soul) and from other official books (Pull of Death, Polar Strikes, Power from Pain, Ominous Strikes, Arcane Jolt, Lightning Launcher, Guided Precision, Arcane Firearm, Alchemical Savant, Arcane Conduit, Power from Beyond, Power Surge, Dreaded Necrosis, Perfect Poisoner, and World of Warcraft's Fury of the Small, Touch of the Grave, Death and Decay, Touch of the Void, Havoc, Rain of Fire, Combo Strikes). Alchemical Savant and Power from Beyond also add to healing. Features that cost uses, Focus Points or a Pact slot spend them when ticked. Great Weapon Fighting, Elemental Adept, Tavern Brawler, Clean Hits, Devourer, the Unholy Rune limit and vorpal weapons ignoring Resistance to Slashing damage apply automatically.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enablePreventGroupActorRolls",
                            kind: "workflow",
                            introduced: "14.40.0",
                            docs: "prevent-rolling-as-group-actors",
                            keywords: ["party", "group sheet"],
                            name: "Prevent Rolling as Group Actors",
                            hint: "Prevents players from making rolls as group actors (such as when controlling a party exploration token or interacting with a party sheet). The roll automatically falls back to their assigned player character actor instead.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoThrownMode",
                            kind: "workflow",
                            introduced: "14.134.0",
                            docs: "thrown-attack-mode",
                            keywords: ["thrown", "attack mode", "javelin", "dagger", "handaxe", "spear", "reach", "melee"],
                            name: "Thrown Attack Mode",
                            hint: "A weapon with the Thrown property starts in the Thrown attack mode when its target is out of melee reach, and in a melee mode when the target is within reach. You can still change the mode in the roll dialog. Single target only.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableThrownWeaponRemoval",
                            kind: "workflow",
                            introduced: "14.145.0",
                            docs: "thrown-weapon-removal-choice",
                            keywords: ["thrown", "dagger", "javelin", "handaxe", "quantity", "inventory", "remove", "checkbox"],
                            name: "Thrown Weapon Removal Choice",
                            hint: "dnd5e removes a thrown weapon from the inventory with every throw. With this on, the attack roll dialog has a Remove Thrown Weapon checkbox in the Thrown attack mode, off by default: the weapon stays in the inventory unless you tick it. Rolls without the dialog keep it too. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableRetroactiveAdvantage",
                            kind: "workflow",
                            introduced: "14.29.0",
                            docs: "retroactive-advantage--disadvantage",
                            keywords: ["reroll", "change roll mode", "forgot advantage"],
                            name: "Retroactive Advantage/Disadvantage",
                            hint: "Allows changing a d20 roll between Normal, Advantage, and Disadvantage after it has been rolled, preserving original die results and automatically updating attack targets and the combat tracker's initiative. Not offered on midi-qol workflow cards. Players who can't change a roll see its buttons as an indicator only. Paused while Carolingian UI shows its own retroactive advantage buttons.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            unavailableWith: "retroAdvantage"
                        },
                        {
                            key: "retroactiveAdvantageStyle",
                            introduced: "14.149.0",
                            name: "Button Style",
                            hint: "Arrows beside the total: an up arrow (Advantage) left of the roll's total and a down arrow (Disadvantage) right of it, as in Carolingian UI; the active one is highlighted, and clicking it again returns to a normal roll. Bar below the roll: Advantage, Normal and Disadvantage buttons in a row under the roll. Rolls shown with a full formula (not as a compact total) always use the bar.",
                            type: "Select",
                            default: "arrows",
                            choices: [
                                { value: "arrows", label: "Arrows beside the total" },
                                { value: "bar", label: "Bar below the roll" }
                            ],
                            scope: "world",
                            parentKey: "enableRetroactiveAdvantage"
                        },
                        {
                            key: "retroactiveAdvantageHoverOnly",
                            introduced: "14.29.0",
                            name: "Show Only on Hover",
                            hint: "Only display the retroactive advantage buttons when hovering over the chat card. The button of Retroactive Critical Hit stays visible, faded, until you hover over the card.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableRetroactiveAdvantage"
                        },
                        {
                            key: "enableRetroactiveCritical",
                            kind: "workflow",
                            introduced: "14.169.0",
                            docs: "retroactive-critical-hit",
                            keywords: ["critical", "crit", "normal", "damage", "forgot", "change roll", "Paralyzed", "Unconscious"],
                            name: "Retroactive Critical Hit",
                            hint: "Adds a button beside the total of an attack's damage card that changes the damage to a critical hit or back to a normal one. The dice already rolled stay; only the extra critical dice are rolled, once. The button is highlighted when the attack roll was changed afterwards and no longer fits the damage. Damage that was already applied isn't changed, but the card shows the difference. For the GM, the roller and the creature's owners (other players see the button as an indicator only); a GM has to be connected. Not offered on midi-qol cards.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableDiceRerolls",
                            kind: "workflow",
                            introduced: "14.167.0",
                            docs: "dice-rerolls",
                            keywords: ["reroll", "re-roll", "Piercer", "Puncture", "Empowered Spell", "Metamagic", "Heroic Inspiration", "Inspiration", "Indomitable", "Disciplined Survivor", "Diamond Soul", "Fanatical Focus", "Living Legend", "Boon of Fortune's Favor", "Hypervigilance", "Survivor", "initiative", "dice", "d20", "save", "attack", "death save"],
                            name: "Dice Rerolls",
                            hint: "Rerolls chosen dice of a finished roll: right-click the chat card and pick Piercer or Empowered Spell (damage), Indomitable, Disciplined Survivor / Diamond Soul, Fanatical Focus, Living Legend or Boon of Fortune's Favor (failed saving throws), Hypervigilance (initiative) or Heroic Inspiration (any die of your latest roll, 2024 rules). The combat tracker follows a rerolled initiative. A dialog lets you choose the dice, the most useful ones preselected. Limits and costs are checked by the GM's client, which also rolls the new dice and posts a chat message that players can't delete. Needs a connected GM. Not offered on midi-qol cards.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "manualRerollAccess",
                            introduced: "14.167.0",
                            name: "Reroll Any Dice",
                            hint: "Who gets the Reroll Dice entry in the same menu, which rerolls any dice of a roll without a limit or cost. Every reroll is logged in chat.",
                            type: "Select",
                            default: "gm",
                            choices: [
                                { value: "gm", label: "GM only" },
                                { value: "owners", label: "GM and the creature's owners" },
                                { value: "off", label: "Nobody" }
                            ],
                            scope: "world",
                            parentKey: "enableDiceRerolls"
                        },
                        {
                            key: "enablePiercerCritical",
                            kind: "rules",
                            introduced: "14.167.0",
                            docs: "dice-rerolls",
                            keywords: ["Piercer", "critical", "Enhanced Critical", "feat"],
                            name: "Piercer's Extra Critical Die",
                            hint: "The Piercer feat adds one more damage die to critical hits of attacks that deal Piercing damage.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableDamageFeats",
                            kind: "rules",
                            introduced: "14.169.0",
                            docs: "crusher--slasher",
                            keywords: ["Crusher", "Slasher", "Hamstring", "Push", "Enhanced Critical", "Crushed", "Slashed", "bludgeoning", "slashing", "critical", "feat", "forced movement"],
                            name: "Crusher & Slasher",
                            hint: "Slasher: once per turn, a hit with Slashing damage lowers the creature's Speed by 10 ft, and a critical hit gives it Disadvantage on attack rolls. Crusher: once per turn, a button on the damage card of a hit with Bludgeoning damage pushes the creature 5 ft, and after a critical hit attack rolls against it have Advantage (needs Combat Marks). The effects end at the start of the attacker's next turn. Works with midi-qol, except for the push.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "applyDamage",
                    title: "Applying Damage & Healing",
                    icon: "fa-solid fa-heart-pulse",
                    settings: [
                        {
                            key: "enablePlayerDamagePrompt",
                            kind: "workflow",
                            introduced: "14.10.0",
                            docs: "player-damage-prompt",
                            keywords: ["apply damage", "resistance", "immunity", "whisper"],
                            name: "Player Damage Prompt",
                            hint: "Whispers a chat card with breakdown (resistances, immunities) and one-click Apply button when damage is rolled against a player.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        },
                        {
                            key: "damagePromptVisibility",
                            introduced: "14.10.0",
                            name: "Damage Prompt Whisper Visibility",
                            hint: "Controls who receives the damage prompt whisper.",
                            type: "Select",
                            default: "gmAndPlayer",
                            choices: [
                                { value: "gmAndPlayer", label: "GM & Player" },
                                { value: "playerOnly", label: "Player Only" }
                            ],
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "enableGmDamagePrompt",
                            introduced: "14.10.0",
                            name: "GM Damage Prompt for Player Attacks",
                            hint: "Whispers a damage prompt with breakdown to the GM when players roll attack damage against NPCs.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "enableNonAttackDamagePrompt",
                            introduced: "14.11.11",
                            name: "Non-Attack Damage Prompts",
                            hint: "Sends damage prompts for non-attack activities (saving throws with Full/Half buttons, utility abilities).",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "damagePromptLayout",
                            introduced: "14.11.19",
                            name: "Damage Prompt Layout",
                            hint: "Visual layout style: Structured (detailed breakdown table) or Classic (condensed text).",
                            type: "Select",
                            default: "structured",
                            choices: [
                                { value: "structured", label: "Structured (Table)" },
                                { value: "classic", label: "Classic (Text)" }
                            ],
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "waitForDiceSoNice",
                            introduced: "14.11.17",
                            name: "Wait for Dice So Nice",
                            hint: "Delays damage prompt whispers until Dice So Nice 3D dice finish rolling.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "enableGrazeDamagePrompt",
                            introduced: "14.26.2",
                            name: "Graze Damage Prompts (Always On)",
                            hint: "When enabled, Graze weapon mastery damage prompts are sent even if the Player Damage Prompt feature is disabled. This lets you use Graze prompts independently of all other player damage prompts. Skipped while Automated Masteries 5e is active.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enablePlayerDamagePrompt"
                        },
                        {
                            key: "enableHealerFeat",
                            kind: "rules",
                            introduced: "14.137.0",
                            docs: "healer-feat-automation",
                            keywords: ["Healer", "feat", "Battle Medic", "Healer's Kit", "Hit Point Dice", "Hit Dice", "reroll"],
                            name: "Healer Feat Automation",
                            hint: "Using the 2024 Healer feat opens a Battle Medic dialog: pick a player character or player-owned creature and which of its Hit Point Dice to spend. The healing is then rolled and applied, and the die and a use of the Healer's Kit are spent automatically.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "healerFeatHealingRerolls",
                            introduced: "14.137.0",
                            name: "Healing Rerolls for Spells",
                            hint: "Healing spells cast by a creature with the 2024 Healer feat reroll 1s on their healing dice.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableHealerFeat"
                        },
                        {
                            key: "enableLifeDomain",
                            kind: "rules",
                            introduced: "14.138.0",
                            docs: "life-domain-automation",
                            keywords: ["Cleric", "Life Domain", "Supreme Healing", "Blessed Healer", "healing", "maximize"],
                            name: "Life Domain Automation",
                            hint: "Automates the Life Domain Cleric's Supreme Healing and Blessed Healer. Disciple of Life is a Conditional Damage Bonus.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "lifeDomainSupremeHealing",
                            introduced: "14.138.0",
                            name: "Supreme Healing",
                            hint: "Healing dice of spells cast with a spell slot by a creature with Supreme Healing roll their highest number.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableLifeDomain"
                        },
                        {
                            key: "lifeDomainBlessedHealer",
                            introduced: "14.138.0",
                            name: "Blessed Healer",
                            hint: "After casting a healing spell with a spell slot that targets another creature, the cleric regains 2 + the slot's level Hit Points, with a short chat card.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableLifeDomain"
                        },
                        {
                            key: "enableArcaneWard",
                            kind: "rules",
                            introduced: "14.139.0",
                            docs: "arcane-ward-automation",
                            keywords: ["Wizard", "Abjurer", "Abjuration", "Arcane Ward", "Projected Ward", "absorb"],
                            name: "Arcane Ward Automation",
                            hint: "The Abjurer's Arcane Ward is created and recharged by Abjuration spells cast with a spell slot and absorbs the wizard's damage (after resistances, before temporary Hit Points).",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "arcaneWardProjectedPrompt",
                            introduced: "14.139.0",
                            name: "Projected Ward Prompt",
                            hint: "When a creature within 30 feet of an Abjurer with Projected Ward takes damage, the wizard gets a whispered card to absorb it with the ward, using their Reaction until their next turn.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableArcaneWard"
                        },
                        {
                            key: "enableHealingContextMenu",
                            kind: "interface",
                            introduced: "14.7.0",
                            docs: "healing-roll-context-menu",
                            keywords: ["temp HP", "temporary hit points", "right-click"],
                            name: "Healing Roll Context Menu",
                            hint: "Adds Apply Damage / Apply Healing / Apply Temp HP right-click options to healing roll chat cards.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            requiresReload: true
                        }
                    ]
                },
                {
                    id: "weaponMastery",
                    title: "Weapon Mastery",
                    icon: "fa-solid fa-khanda",
                    settings: [
                        {
                            key: "enableWeaponMasteries",
                            kind: "rules",
                            introduced: "14.42.0",
                            docs: "weapon-mastery-automation",
                            keywords: ["Slow", "Sap", "Topple", "Graze", "Cleave", "Vex", "Push", "Nick"],
                            unavailableWith: "wm5e",
                            name: "Weapon Mastery Automation",
                            hint: "Automatically applies weapon masteries to targets when hit by player character attacks (and by NPCs that Nik's NPC Weapon Masteries gives masteries to). Automates Slow (reducing speed by 10 ft), Sap (disadvantage on the creature's next attack roll), Topple (a Constitution save when the damage is applied, Prone on a failure) and Vex (Advantage on your next attack roll against the creature). Works with midi-qol. Disabled while Automated Masteries 5e is active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "masteryToppleSaveMode",
                            introduced: "14.60.0",
                            unavailableWith: "wm5e",
                            name: "Topple Saving Throw",
                            hint: "How the Constitution saving throw against Topple is made when the damage is applied: a prompt card whispered to the creature's owners that also opens the roll dialog for its player (or the GM if no owner is online, as with concentration saves), the prompt card only, or rolled automatically.",
                            type: "Select",
                            default: "promptDialog",
                            choices: [
                                { value: "promptDialog", label: "Prompt and Open the Roll Dialog" },
                                { value: "prompt", label: "Prompt Card Only" },
                                { value: "auto", label: "Roll Automatically" }
                            ],
                            scope: "world",
                            parentKey: "enableWeaponMasteries"
                        },
                        {
                            key: "masterySapIcon",
                            introduced: "14.42.0",
                            unavailableWith: "wm5e",
                            name: "Sap Effect Icon",
                            hint: "Select an icon for the Sap weapon mastery active effect.",
                            type: "FilePicker",
                            filePicker: "image",
                            default: "icons/skills/melee/sword-damaged-broken-glow-red.webp",
                            scope: "world",
                            parentKey: "enableWeaponMasteries"
                        },
                        {
                            key: "masterySlowIcon",
                            introduced: "14.42.0",
                            unavailableWith: "wm5e",
                            name: "Slow Effect Icon",
                            hint: "Select an icon for the Slow weapon mastery active effect.",
                            type: "FilePicker",
                            filePicker: "image",
                            default: "icons/creatures/invertebrates/snail-movement-green.webp",
                            scope: "world",
                            parentKey: "enableWeaponMasteries"
                        },
                        {
                            key: "masteryVexIcon",
                            introduced: "14.86.0",
                            unavailableWith: "wm5e",
                            name: "Vex Effect Icon",
                            hint: "Select an icon for the Vex weapon mastery active effect on the attacker.",
                            type: "FilePicker",
                            filePicker: "image",
                            default: "icons/magic/control/fear-fright-mask-yellow.webp",
                            scope: "world",
                            parentKey: "enableWeaponMasteries"
                        }
                    ]
                }
            ]
        },
        {
            id: "conditionsEffects",
            order: 50,
            label: "Conditions & Effects",
            icon: "fa-solid fa-person-falling-burst",
            description: "Conditions, concentration, spell areas and Active Effects.",
            sections: [
                {
                    id: "conditions",
                    title: "Conditions",
                    icon: "fa-solid fa-person-falling",
                    settings: [
                        {
                            key: "enableProneRules",
                            kind: "rules",
                            introduced: "14.63.0",
                            docs: "prone-rules",
                            keywords: ["crawl", "stand up", "standing up", "knocked down", "advantage", "disadvantage", "movement"],
                            name: "Prone Rules",
                            hint: "Automates the movement and attack rules of the Prone condition that the system leaves to the table. Choose the rules below.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "proneCrawlMovement",
                            introduced: "14.63.0",
                            name: "Crawl While Prone",
                            hint: "Prone tokens switch to the Crawl movement action (and back when they stand up), and walking while Prone costs 1 extra foot per foot, like crawling. Follows the system's Movement Automation setting.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableProneRules"
                        },
                        {
                            key: "proneStandUpCost",
                            introduced: "14.63.0",
                            name: "Standing Up Costs Half Speed",
                            hint: "Ending Prone on the creature's own turn in combat costs half its Speed, or 5 feet with the Athlete feat. The cost is added to its first step after standing up, so it shows in the ruler and counts toward its movement this turn. Players can't stand up without enough movement left; the GM gets a warning instead.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableProneRules"
                        },
                        {
                            key: "proneAttackRolls",
                            introduced: "14.63.0",
                            unavailableWith: "conditionRolls",
                            name: "Prone Attack Rolls",
                            hint: "A Prone attacker has Disadvantage. An attack against a Prone creature has Advantage if the attacker is within 5 feet, and Disadvantage otherwise (single target only). Works with midi-qol. Disabled while Automated Conditions 5e or midi-qol's optional Condition Rules are active.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableProneRules"
                        },
                        {
                            key: "enablePackTactics",
                            kind: "rules",
                            introduced: "14.145.0",
                            docs: "pack-tactics",
                            keywords: ["Pack Tactics", "wolf", "kobold", "advantage", "ally", "monster"],
                            name: "Pack Tactics",
                            hint: "Creatures with Pack Tactics have Advantage on an attack roll when one of their allies who isn't Incapacitated is within 5 feet of the target. Needs a single target. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableBloodiedAdvantage",
                            kind: "rules",
                            introduced: "14.178.0",
                            docs: "bloodied-fury--blood-frenzy",
                            keywords: ["Bloodied Fury", "Bloodied Frenzy", "Blood Frenzy", "boar", "berserker", "sahuagin", "shark", "advantage", "monster"],
                            name: "Bloodied Fury & Blood Frenzy",
                            hint: "Creatures with Bloodied Fury or Bloodied Frenzy have Advantage on attack rolls while Bloodied (Bloodied Frenzy also on saving throws). Creatures with Blood Frenzy have Advantage against a target that is missing Hit Points. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableDodgingExpiry",
                            kind: "rules",
                            introduced: "14.153.0",
                            docs: "dodging-ends-on-your-turn",
                            keywords: ["dodging", "dodge", "duration", "expiry", "start of turn", "token HUD", "status"],
                            name: "Dodging Ends on Your Turn",
                            hint: "Dodging ends at the start of the dodging creature's next turn, also when it was turned on in the token HUD (which otherwise lasts until removed) or applied by another creature's feature. Out of combat it ends when game time passes.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableConditionSaveAdvantage",
                            kind: "rules",
                            introduced: "14.145.0",
                            docs: "condition-save-advantage",
                            keywords: ["Brave", "Fey Ancestry", "Dwarven Resilience", "Psychic Defenses", "Antitoxin", "Protection from Poison", "Aura of Purity", "charmed", "frightened", "poisoned", "saving throw", "advantage"],
                            name: "Condition Save Advantage",
                            hint: "Traits, features, items and spells that give Advantage on saving throws to avoid or end a condition apply it: Brave, Fey Ancestry, Dwarven Resilience, Psychic Defenses, Beguiling Twist, Poison Tolerant, Necklace of Adaptation, Antitoxin, Protection from Poison, Aura of Purity and more. The conditions come from the effects the save's spell or feature applies. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableConditionRollModes",
                            kind: "rules",
                            introduced: "14.80.0",
                            docs: "condition-advantage--disadvantage",
                            keywords: ["blinded", "invisible", "restrained", "paralyzed", "petrified", "stunned", "unconscious", "poisoned", "frightened", "grappled", "dodging", "dodge", "advantage", "disadvantage", "attack rolls", "conditions", "critical hit", "crit", "auto-fail", "saving throws"],
                            unavailableWith: "conditionRolls",
                            name: "Condition Advantage & Disadvantage",
                            hint: "Applies the Advantage and Disadvantage that conditions give to attack rolls (and Frightened to ability checks), plus critical hits against Paralyzed or Unconscious creatures and failed Strength / Dexterity saves, which the system leaves to the table. Rules that depend on the target need a single target. Choose the conditions below; Prone is under Prone Rules. Works with midi-qol. Disabled while Automated Conditions 5e or midi-qol's optional Condition Rules are active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "condRollsBlindedInvisible",
                            introduced: "14.80.0",
                            unavailableWith: "conditionVision",
                            name: "Blinded & Invisible",
                            hint: "A creature that can't see its target attacks with Disadvantage, and attacks against a creature that can't see the attacker have Advantage. Blindsight, Truesight and See Invisibility let a creature see through Blinded or Invisible within their range. Walls and light aren't checked, except for the Gloom Stalker's Umbral Sight with Nik's Vision 5e. Disabled while midi-qol's Invisible Advantage rule is on, which handles this.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsRestrained",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Restrained",
                            hint: "A Restrained creature attacks with Disadvantage, and attacks against it have Advantage.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsHelpless",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Paralyzed, Petrified, Stunned & Unconscious",
                            hint: "Attacks against a Paralyzed, Petrified, Stunned or Unconscious creature have Advantage.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsPoisoned",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Poisoned, Exhaustion & Encumbrance",
                            hint: "A Poisoned creature attacks with Disadvantage. The system lists this (with 2014 exhaustion level 3, and Heavily Encumbered for Strength, Dexterity and Constitution attacks) but only applies it to ability checks.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsFrightened",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Frightened",
                            hint: "A Frightened creature has Disadvantage on attack rolls and ability checks, including skills, tools and initiative. Applies whether or not the source of its fear is in sight.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsGrappled",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Grappled (2024)",
                            hint: "With the 2024 rules, a Grappled creature has Disadvantage on attacks against anyone but its grappler. The grappler is the creature whose item or effect applied Grappled; a Grappled status set by hand is skipped.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsDodging",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Dodging",
                            hint: "Attacks against a Dodging creature have Disadvantage if it can see the attacker. Dodging ends while it is Incapacitated or can't move, as in the system.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsAutoCrit",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Critical Hits Within 5 Feet",
                            hint: "A hit against a Paralyzed or Unconscious creature is a critical hit if the attacker is within 5 feet of it. A miss stays a miss. Single target only. With midi-qol, the workflow's hit check decides.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "condRollsAutoFailSaves",
                            introduced: "14.80.0",
                            unavailableWith: "conditionRolls",
                            name: "Failed Strength & Dexterity Saves",
                            hint: "Paralyzed, Petrified, Stunned and Unconscious creatures fail Strength and Dexterity saving throws automatically: the dice are still rolled, but the total counts as 0 and the chat card says why.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConditionRollModes"
                        },
                        {
                            key: "enableRangedCloseCombat",
                            kind: "rules",
                            introduced: "14.106.0",
                            docs: "ranged-attacks-in-close-combat",
                            keywords: ["ranged", "melee", "adjacent", "nearby foe", "enemy", "close combat", "disadvantage", "crossbow expert", "sharpshooter", "spell sniper", "gunner"],
                            unavailableWith: "nearbyFoe",
                            name: "Ranged Attacks in Close Combat",
                            hint: "A ranged attack roll (weapon, thrown weapon or spell) has Disadvantage while the attacker is within 5 feet of an enemy who can see it and isn't Incapacitated. Enemies are tokens with the opposite disposition; hidden tokens don't count. Crossbow Expert, Sharpshooter, Spell Sniper (2024) and Gunner lift it where they apply. Works with midi-qol. Disabled while Automated Conditions 5e or midi-qol's optional Nearby Foe rule are active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableLongRangeDisadvantage",
                            kind: "rules",
                            introduced: "14.134.0",
                            docs: "long-range-disadvantage",
                            keywords: ["ranged", "thrown", "long range", "normal range", "distance", "disadvantage", "sharpshooter", "bow"],
                            unavailableWith: "longRange",
                            name: "Long Range Disadvantage",
                            hint: "An attack with a ranged weapon or in the Thrown attack mode has Disadvantage when its target is beyond the weapon's normal range but within its long range. Single target only. Sharpshooter lifts it. Works with midi-qol. Disabled while Automated Conditions 5e or midi-qol's range check are active.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableProneRotation",
                            kind: "interface",
                            introduced: "14.0.0",
                            docs: "auto-rotate-prone--unconscious--dead-tokens",
                            keywords: ["rotate", "tilt", "unconscious", "dead"],
                            name: "Auto-Rotate Prone Tokens",
                            hint: "Rotates a token when it gets the Prone, Unconscious or Dead condition, and turns it back upright when the last of them ends. Rotations you set by hand are left alone.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "proneRotationAngle",
                            introduced: "14.163.0",
                            name: "Prone & Unconscious Rotation",
                            hint: "Which way a Prone or Unconscious token tilts.",
                            type: "Select",
                            default: "90",
                            choices: [
                                { value: "90", label: "90° Clockwise" },
                                { value: "270", label: "90° Counter-Clockwise" }
                            ],
                            scope: "world",
                            parentKey: "enableProneRotation"
                        },
                        {
                            key: "deadRotationAngle",
                            introduced: "14.163.0",
                            name: "Dead Rotation",
                            hint: "Which way a Dead token tilts. Dead wins over Prone and Unconscious.",
                            type: "Select",
                            default: "90",
                            choices: [
                                { value: "90", label: "90° Clockwise" },
                                { value: "270", label: "90° Counter-Clockwise" }
                            ],
                            scope: "world",
                            parentKey: "enableProneRotation"
                        },
                        {
                            key: "enableConditionImmunityNotice",
                            kind: "interface",
                            introduced: "14.174.0",
                            docs: "condition-immunity-notice",
                            keywords: ["immune", "immunity", "condition immunities", "status", "notification"],
                            name: "Condition Immunity Notice",
                            hint: "When you apply a condition to a creature that is immune to it, a notification says so. The system keeps the condition on the creature without effect and doesn't tell you.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "concentration",
                    title: "Concentration & Incapacitation",
                    icon: "fa-solid fa-brain",
                    settings: [
                        {
                            key: "enableAutoRollConcentration",
                            kind: "workflow",
                            introduced: "14.12.0",
                            docs: "auto-roll--prompt-concentration-saves",
                            keywords: ["concentration check", "CON save", "Constitution"],
                            name: "Auto-Roll Concentration Saves",
                            hint: "Automatically rolls a Constitution save for concentration when taking damage. Skipped while midi-qol rolls concentration saves itself.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "autoRollConcentrationFastForward",
                            introduced: "14.12.0",
                            name: "Fast-Forward Concentration Rolls",
                            hint: "When to skip the roll dialog and roll immediately.",
                            type: "Select",
                            default: "npcsOnly",
                            choices: [
                                { value: "npcsOnly", label: "NPCs Only" },
                                { value: "all", label: "All Actors" },
                                { value: "playersOnly", label: "Players Only" },
                                { value: "none", label: "Never (always show dialog)" }
                            ],
                            scope: "world",
                            parentKey: "enableAutoRollConcentration"
                        },
                        {
                            key: "autoEndConcentrationOnFailure",
                            introduced: "14.12.0",
                            name: "Auto-End Concentration on Save Failure",
                            hint: "Automatically terminates concentration effects on failed save.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableAutoRollConcentration"
                        },
                        {
                            key: "enableMageSlayerConcentration",
                            kind: "rules",
                            introduced: "14.12.1",
                            docs: "mage-slayer-concentration-disadvantage",
                            keywords: ["feat", "concentration"],
                            name: "Mage Slayer: Disadvantage on Concentration",
                            hint: "Targets damaged by a Mage Slayer make concentration saves with Disadvantage.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoEndConcentration",
                            kind: "rules",
                            introduced: "14.11.0",
                            docs: "auto-end-concentration--class-features",
                            keywords: ["incapacitated", "stunned", "unconscious"],
                            name: "Auto-End Concentration on Incapacitation",
                            hint: "Automatically terminates concentration when incapacitated, unconscious, dead, paralyzed, petrified, or stunned.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAutoEndRage",
                            kind: "rules",
                            introduced: "14.11.4",
                            docs: "auto-end-concentration--class-features",
                            keywords: ["Rage", "Wrath of the Sea", "Starry Form", "Bladesong", "Cloak of Shadows", "Superior Defense", "Unbreakable Majesty", "Elemental Attunement", "Draconic Flight", "Divine Sense", "Animated Shield", "Form of Dread", "Wrath of the Wild", "Eerie Token", "Bright Sun", "Shadowform", "incapacitated"],
                            name: "Auto-End Class Features",
                            hint: "Automatically ends Rage, Bladesong, Starry Form, Cloak of Shadows, Draconic Flight and other self-buffs on incapacitation.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                },
                {
                    id: "spellsMagic",
                    title: "Class Features & Spells",
                    icon: "fa-solid fa-hat-wizard",
                    settings: [
                        {
                            key: "enableMagicResistance",
                            kind: "rules",
                            introduced: "14.50.0",
                            docs: "magic-resistance-automation",
                            keywords: ["advantage", "saving throw", "Gnome Cunning", "Mantle of Spell Resistance"],
                            name: "Magic Resistance Automation",
                            hint: "Creatures with Magic Resistance, Spell Resistance, Gnome Cunning (2014) or an equipped Mantle of Spell Resistance roll saves against spells and magical effects with Advantage. Also works with midi-qol save requests.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "magicResistanceScope",
                            introduced: "14.50.0",
                            name: "What Counts as Magical",
                            hint: "Spells always count. Magic items: items with the Magical property, potions, scrolls, wands and rods. Magical features: features with the Magical property.",
                            type: "Select",
                            default: "all",
                            choices: [
                                { value: "spells", label: "Spells Only" },
                                { value: "items", label: "Spells & Magic Items" },
                                { value: "all", label: "Spells, Magic Items & Magical Features" }
                            ],
                            scope: "world",
                            parentKey: "enableMagicResistance"
                        },
                        {
                            key: "magicResistanceSpellDamage",
                            introduced: "14.139.0",
                            name: "Spell Resistance Damage",
                            hint: "Creatures with the Abjurer's Spell Resistance also resist the damage of spells, in the damage tray and when damage is applied. midi-qol has its own spell damage resistance.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableMagicResistance"
                        },
                        {
                            key: "enableGuidingBolt",
                            kind: "rules",
                            introduced: "14.140.0",
                            docs: "guiding-bolt-automation",
                            keywords: ["Guiding Bolt", "Cleric", "Advantage", "next attack", "Marked"],
                            name: "Guiding Bolt Automation",
                            hint: "The next attack roll against a creature hit by Guiding Bolt has Advantage and uses up the effect, until the end of the caster's next turn. The target gets the spell's effect when its damage is applied, if Apply Attack Effects with Damage or midi-qol doesn't apply it already.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableCombatMarks",
                            kind: "rules",
                            introduced: "14.145.0",
                            docs: "combat-marks",
                            keywords: ["Faerie Fire", "Vow of Enmity", "Vicious Mockery", "Goading Attack", "Compelled Duel", "Blur", "Protection from Evil and Good", "Protection", "Distracting Strike", "Feinting Attack", "Eldritch Strike", "Crusher", "marker", "mark", "advantage", "disadvantage", "Outlined", "Mocked", "Goaded"],
                            name: "Combat Marks",
                            hint: "Effects that only mark a creature in the official content get their Advantage and Disadvantage: Faerie Fire, Vow of Enmity, Vicious Mockery, Goading Attack, Compelled Duel, Blur, Protection from Evil and Good, Protection, Distracting Strike, Feinting Attack, Eldritch Strike and more. Marks the rules use up after one roll are removed by it. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableTargetActivityChoice",
                            kind: "workflow",
                            introduced: "14.145.0",
                            docs: "target-aware-activity-choice",
                            keywords: ["Toll the Dead", "activity", "choice", "dialog", "damaged", "target"],
                            name: "Target-Aware Activity Choice",
                            hint: "Toll the Dead picks its activity from the target instead of asking: the d12 damage against a creature missing any Hit Points, the d8 damage against one at full Hit Points. Needs a single target; otherwise the choice dialog opens as usual.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableLastChargeRoll",
                            kind: "rules",
                            introduced: "14.145.0",
                            docs: "last-charge-roll",
                            keywords: ["wand", "staff", "rod", "charges", "destroyed", "Staff of Power", "Staff of the Magi", "last charge"],
                            name: "Last Charge Roll",
                            hint: "When a wand, staff or rod spends its last charge, the d20 from its description is rolled and the outcome posted to chat: on a 1 it crumbles or loses its magic (left to the table to apply), and the Staff of Power and Staff of the Magi regain charges on a 20.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableCircleOfPower",
                            kind: "rules",
                            introduced: "14.105.0",
                            docs: "circle-of-power-automation",
                            keywords: ["Paladin", "aura", "advantage", "saving throw", "half damage", "spell"],
                            name: "Circle of Power Automation",
                            hint: "Creatures inside a Circle of Power aura roll saves against spells and magical effects with Advantage, and take no damage instead of half when they succeed. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableHolyAura",
                            kind: "rules",
                            introduced: "14.105.0",
                            docs: "holy-aura-automation",
                            keywords: ["Cleric", "aura", "advantage", "disadvantage", "Blinded", "Fiend", "Undead", "spell"],
                            name: "Holy Aura Automation",
                            hint: "Creatures protected by Holy Aura have Advantage on all saves while inside the aura, and attacks against them have Disadvantage. A Fiend or Undead hitting them in melee must make the spell's save or be Blinded. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableEvasion",
                            kind: "rules",
                            introduced: "14.108.0",
                            docs: "evasion-automation",
                            keywords: ["Rogue", "Monk", "Dexterity", "save", "half damage", "no damage", "Super Saver"],
                            name: "Evasion Automation",
                            hint: "Creatures with Evasion take no damage on a successful Dexterity save against damage a save halves, and half damage on a failed one. Not while Incapacitated. Also works with midi-qol.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableDeathWard",
                            kind: "rules",
                            introduced: "14.66.0",
                            docs: "death-ward-automation",
                            keywords: ["0 HP", "1 HP", "Protection from Death", "spell"],
                            name: "Death Ward Automation",
                            hint: "The first time a creature under Death Ward would drop to 0 HP, it drops to 1 HP instead and the spell's effect is removed. Also works with midi-qol damage.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableDamageEmanation",
                            kind: "rules",
                            introduced: "14.54.0",
                            docs: "area-spell-automation",
                            keywords: ["damage emanation", "emanation", "Spirit Guardians", "Moonbeam", "Cloudkill", "Web", "Wall of Fire", "Forbiddance", "aura", "zone", "area of effect", "AoE"],
                            name: "Area Spell Automation",
                            hint: "Spirit Guardians, Moonbeam, Web, Wall of Fire and similar spell areas trigger their save and/or damage when a creature enters, the area moves onto a creature, or a creature starts or ends its turn inside, as the spell says. Once per creature per turn. Creatures inside at casting are left to the cast. The area is removed when concentration ends.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "damageEmanationMode",
                            introduced: "14.54.0",
                            name: "Trigger Mode",
                            hint: "Prompt the caster (and GM), prompt only the GM, or trigger the save automatically. Saves at the start of a creature's turn are always rolled straight away.",
                            type: "Select",
                            default: "promptCaster",
                            choices: [
                                { value: "promptCaster", label: "Prompt Caster" },
                                { value: "promptGM", label: "Prompt GM Only" },
                                { value: "automatic", label: "Automatic" }
                            ],
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationSpells",
                            introduced: "14.54.0",
                            name: "Area Spells",
                            list: true,
                            hint: "Spell identifiers (or names) that get the automation. Other spells can add \"Area Spell Trigger\" in an activity's Behaviors tab or to a region by hand.",
                            type: "Array",
                            default: [
                                "black-tentacles", "blade-barrier", "cacophonic-shield", "cloud-of-daggers",
                                "cloudkill", "conjure-woodland-beings", "control-water", "dirge", "doomtide",
                                "forbiddance", "grease", "gust-of-wind", "incendiary-cloud", "insect-plague",
                                "moonbeam", "sleet-storm", "spirit-guardians", "stinking-cloud", "storm-of-radiance",
                                "wall-of-fire", "wall-of-thorns", "web", "yolandes-regal-presence", "lightning-ring",
                                "grave-ground", "spellfire-storm", "hunger-of-hadar", "cordon-of-arrows",
                                "consecration", "hand-of-guldan", "rain-of-fire", "starfall"
                            ],
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationCombatOnly",
                            introduced: "14.54.0",
                            name: "Only During Combat",
                            hint: "Only trigger spell areas while a combat encounter is running on the scene.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationExcludeAllies",
                            introduced: "14.54.0",
                            name: "Exclude Allies",
                            hint: "Creatures with the caster's token disposition are never affected by emanations centered on the caster or spells that let the caster choose, including D&D 5e's area effects (Spirit Guardians' halved speed). Placed areas (Moonbeam, Cloudkill) affect everyone inside.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationRequireSight",
                            introduced: "14.54.0",
                            name: "Respect \"Creature You Can See\"",
                            hint: "Conjure Woodland Beings and Yolande's Regal Presence skip hidden and invisible creatures.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationDrift",
                            introduced: "14.58.0",
                            name: "Move Drifting Areas",
                            hint: "Cloudkill, Doomtide and Incendiary Cloud move 10 ft away from the caster at the start of each of the caster's turns.",
                            type: "Boolean",
                            default: false,
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "damageEmanationRememberDamageType",
                            introduced: "14.54.0",
                            name: "Remember Damage Type",
                            hint: "Spirit Guardians keeps the damage type (Radiant or Necrotic) chosen for its first roll.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableDamageEmanation"
                        },
                        {
                            key: "enableConcentrationAreas",
                            kind: "rules",
                            introduced: "14.142.0",
                            docs: "remove-areas-when-concentration-ends",
                            keywords: ["concentration", "area", "region", "template", "Fog Cloud", "Darkness", "Silence", "restore", "undo"],
                            name: "Remove Areas When Concentration Ends",
                            hint: "When a creature stops concentrating on a spell, the spell's placed areas (Fog Cloud, Darkness, Silence, Moonbeam…) are removed from every scene.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "concentrationAreasCard",
                            introduced: "14.142.0",
                            name: "Restore Card",
                            hint: "Whisper a chat card to the caster's owners and the GM with a Restore button that brings back the areas, the concentration and the effects that ended with it, in case concentration was ended by accident.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableConcentrationAreas"
                        }
                    ]
                },
                {
                    id: "activeEffects",
                    title: "Active Effects",
                    icon: "fa-solid fa-wand-magic-sparkles",
                    settings: [
                        {
                            key: "enableSelfEffectApplication",
                            kind: "workflow",
                            introduced: "14.13.0",
                            docs: "self-effect-application",
                            keywords: ["Rage", "Mirror Image", "Shield", "buff", "apply effect", "effect tray", "self"],
                            name: "Self Effect Application",
                            hint: "Abilities that only affect their user (e.g. Rage, Shield, Mirror Image): the chat card's effect tray applies their effects to the user, shows which are applied with an Undo button, and is shown to the player even when D&D 5e's \"Allow Player Effect Application\" is off. Effects on the Auto-Apply list are applied as soon as the ability is used.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "selfEffectAlwaysPromptFeatures",
                            introduced: "14.14.11",
                            name: "Always Treat as Self",
                            list: true,
                            hint: "Items that can also target others but are usually used on yourself (e.g. Mage Armor), by name or identifier. Their effects on the Auto-Apply list are applied to the user, and the effect tray shows which are applied. The tray still applies to the creatures targeted.",
                            type: "Array",
                            default: ["Mage Armor"],
                            scope: "world",
                            parentKey: "enableSelfEffectApplication"
                        },
                        {
                            key: "selfEffectAutoApply",
                            introduced: "14.107.0",
                            name: "Automatically Apply Effects",
                            hint: "Applies the effects in the Auto-Apply Effects list as soon as their ability is used. When off, they are applied from the chat card's effect tray like the others.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableSelfEffectApplication"
                        },
                        {
                            key: "selfEffectAutoApplyEffects",
                            introduced: "14.49.1",
                            name: "Auto-Apply Effects",
                            list: true,
                            hint: "Effects applied as soon as their ability is used (e.g. Rage, Bladesong). The effect tray shows them as applied, with an Undo button. An ability without a target and with range Self also counts as affecting only its user when one of its effects is listed here (e.g. potions, monsters' copies of spells). Punctuation and capitalization are ignored when names are compared.",
                            type: "Array",
                            default: [
                                "+2 AC", "+2 AC Bonus", "+3 AC", "Active Contingency", "Air Bubble",
                                "Alchemical Mind Reading", "Altered Appearance", "Ambusher's Leap", "Animated Shield",
                                "Antitoxin", "Antitoxin Protection", "Apotheosis Benefits", "Aura Light",
                                "Avenging Angel", "Bestial Communication", "Bladesong", "Blessed with Heroism", "Blur",
                                "Climber", "Cloak of Shadows", "Cloaked", "Comprehend Languages", "Comprehension",
                                "Condition Immunities", "Damage Immunity (Bloodied)", "Damage Resistance (Bloodied)",
                                "Darkvision", "Dashing", "Dazzling Light", "Deception Advantage", "Defensive Duelist",
                                "Detection", "Devourer", "Disengaged", "Disguised", "Dispelling Evil and Good",
                                "Divine Favor", "Divine Foreknowledge", "Divine Sense", "Dodging", "Doom Winds",
                                "Draconic Flight", "Drunken Technique", "Duplicate A", "Duplicate B", "Duplicate C",
                                "Elminster's Elusion", "Enlarged", "Expeditious Retreat", "False Life", "Fly Speed",
                                "Fly Speed 60 Ft.", "Flyer", "Form of Dread", "Form of Dread (Necrotic Husk)",
                                "Full of Vitality", "Ghost Walk", "Giant Stature", "Giant Stature (Perfected, Huge)",
                                "Giant Stature (Perfected, Large)", "Glib", "Greater Comprehension", "Halo", "Hastened",
                                "Havoc", "Heavenly Wings", "Hide in Plain Sight", "Hood Up: Invisible",
                                "Ignore Difficult Terrain", "Immunity: All Damage", "Imperceptible Barrier",
                                "Influence over Lord Soth", "Innate Sorcery", "Invisibility", "Invisible",
                                "Invisible Passage", "Invulnerability", "Jump", "Ki: Empty Body",
                                "Killer's Fortune (Attack Advantage)", "Large Form", "Living Legend: Charismatic",
                                "Mage Armor", "Magical Augmentation: Speed Increase", "Majestic Presence",
                                "Melded into Stone", "Merged with Shadows", "Metal Shell", "Mindless Rage",
                                "Mirror Image 1", "Mirror Image 2", "Mirror Image 3", "Misleading", "Moonlight Step",
                                "Natural Weapon", "Noble Scion", "Orbiting Spheres", "Partially Frozen",
                                "Patient Defense (Focus Point)", "Peerless Athlete",
                                "Power from Pain (Bloodied Damage)", "Primordial Bond", "Psi-Powered Leap", "Rage",
                                "Rage of the Bear", "Rage of the Falcon", "Rage of the Gods", "Rage of the Wolf",
                                "Reckless", "Resistant", "Sacrificial Resistance", "See Invisibility", "Seeing",
                                "Semi-Incorporeal Form", "Shadowy Energy", "Shield", "Shifted: Beasthide",
                                "Shifted: Swiftstride", "Speak with Animals", "Speed +30 Ft.", "Speed is 0",
                                "Speed: -20 ft.", "Speed: Wolf Form", "Spells Enhanced", "Spirit Lantern",
                                "Stonecunning", "STR Score 25", "Strengthened Attack or Check", "Superior Defense",
                                "Suppressed Condition: Deafened", "Syluné's Viper", "Tireless", "Trance of Order",
                                "Tree Form", "Truesight 60 ft.", "Unearthly Appearance", "Vampiric Blood", "Veiled",
                                "Vengeance", "Vigilant", "Water Breather", "Winged", "Wondrous Alteration",
                                "Wreathed in Light", "X-Ray Vision"
                            ],
                            scope: "world",
                            parentKey: "enableSelfEffectApplication"
                        },
                        {
                            key: "enableSaveGatedEffects",
                            kind: "rules",
                            introduced: "14.91.0",
                            docs: "effects-only-on-failed-saves",
                            keywords: ["Faerie Fire", "save", "failed save", "Always Apply", "effect tray", "apply effect"],
                            unavailableWith: "midi",
                            name: "Effects Only on Failed Saves",
                            hint: "The effect tray of a Save activity's chat card skips targets that succeeded on the save, unless the effect has the activity's \"Always Apply\" option (e.g. Faerie Fire only outlines creatures that failed). Targets that haven't rolled yet still get the effect.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableAttackEffectsOnDamage",
                            kind: "rules",
                            introduced: "14.129.0",
                            docs: "apply-attack-effects-with-damage",
                            keywords: ["Giant Centipede", "Wolf", "Poisoned", "Prone", "attack", "effect tray", "apply effect", "apply damage"],
                            unavailableWith: "midi",
                            name: "Apply Attack Effects with Damage",
                            hint: "Applying the damage of an attack also applies the attack's effect to the same creatures (e.g. a Giant Centipede's Bite poisons, a Wolf's Bite knocks Prone). The effect tray of these attacks starts collapsed. Conditions in the description are checked (target size, Critical Hit only, 0 HP, creature type, required condition), the Slaads' d4 effect is rolled, and misses, ×0 damage and healing apply nothing. Attacks where the creature picks an effect, or that need a charge first, leave it to the effect tray, which stays open.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "attackEffectsOnDamageCard",
                            introduced: "14.131.0",
                            docs: "apply-attack-effects-with-damage",
                            keywords: ["undo", "chat card", "don't apply again"],
                            unavailableWith: "midi",
                            name: "Notification Card",
                            hint: "Whispers a chat card to the GM and the target's owners for each application, with an Undo button. After undoing, \"Don't Apply Again\" stops this effect from this creature's attack being applied to the target again (the GM can also choose every target); \"Allow Again\" lifts it.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableAttackEffectsOnDamage"
                        },
                        {
                            key: "enableRepeatSaves",
                            kind: "rules",
                            introduced: "14.141.0",
                            docs: "repeat-saves-at-end-of-turn",
                            keywords: ["Hold Person", "Hold Monster", "Slow", "Confusion", "Blindness/Deafness", "Tasha's Hideous Laughter", "repeat save", "end of turn", "saving throw"],
                            name: "Repeat Saves at End of Turn",
                            hint: "At the end of a creature's turn in combat, each effect it repeats a save against (Hold Person, Slow, Confusion, Blindness/Deafness, monster abilities worded the same way…) gets a save prompt with the effect's DC. A success, or a Legendary Resistance, ends the effect.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "repeatSavesMode",
                            introduced: "14.141.0",
                            name: "Repeated Saving Throw",
                            hint: "How the repeated save is made: a prompt card whispered to the creature's owners that also opens the roll dialog for its player (or the GM if no owner is online), the prompt card only, or rolled automatically.",
                            type: "Select",
                            default: "promptDialog",
                            choices: [
                                { value: "promptDialog", label: "Prompt and Open the Roll Dialog" },
                                { value: "prompt", label: "Prompt Card Only" },
                                { value: "auto", label: "Roll Automatically" }
                            ],
                            scope: "world",
                            parentKey: "enableRepeatSaves"
                        },
                        {
                            key: "enableSelfTargetCorrection",
                            kind: "workflow",
                            introduced: "14.73.0",
                            docs: "self-targeted-activities-target-self",
                            keywords: ["Second Wind", "target", "self", "wrong target"],
                            unavailableWith: "midi",
                            name: "Self-Targeted Activities Target Self",
                            hint: "Abilities that only affect their user (e.g. Second Wind, Rage) target the user's own token on their chat cards, even if an enemy is still targeted. The user's own targets stay as they are. Disabled while midi-qol is active (midi-qol already does this).",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "selfTargetCorrectionNotify",
                            introduced: "14.73.0",
                            name: "Show Notification",
                            hint: "Tells the user when their targets were replaced with their own token.",
                            type: "Boolean",
                            default: true,
                            scope: "world",
                            parentKey: "enableSelfTargetCorrection"
                        },
                        {
                            key: "disableActiveEffectExpiry",
                            kind: "rules",
                            introduced: "14.27.0",
                            docs: "disable-active-effect-expiry",
                            keywords: ["duration", "expire", "expiration"],
                            name: "Disable Active Effect Expiry",
                            hint: "Completely disables and suppresses the automatic expiration and deletion of Active Effects introduced by DnD5e (out of combat, at combat end, on rest, and turn-based special expiries). Effects remain active until manually toggled or removed.",
                            type: "Boolean",
                            default: false,
                            scope: "world"
                        }
                    ]
                }
            ]
        },
        {
            id: "utilities",
            sections: [
                {
                    id: "fixes",
                    title: "Fixes",
                    icon: "fa-solid fa-screwdriver-wrench",
                    settings: [
                        {
                            key: "enablePactSpellFormulaScaling",
                            kind: "fix",
                            introduced: "14.46.0",
                            docs: "pact-magic-formula-scaling-fix",
                            keywords: ["warlock", "pact magic"],
                            name: "Fix Pact Magic Formula Scaling",
                            hint: "Displays scaled damage and healing formulas for Pact Magic spells in the Formula column and activity rows of character sheets based on the caster's pact slot level.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        },
                        {
                            key: "enableSuppressBloodiedWhileDead",
                            kind: "fix",
                            introduced: "14.31.0",
                            docs: "suppress-bloodied-condition-on-dead-tokens",
                            keywords: ["bloodied", "dead"],
                            name: "Suppress Bloodied Condition on Dead Tokens",
                            hint: "Removes and suppresses the Bloodied condition from tokens that have the Dead condition, preventing both the dead and bloodied status icons from displaying at the same time.",
                            type: "Boolean",
                            default: true,
                            scope: "world"
                        }
                    ]
                }
            ]
        }
    ];
}
