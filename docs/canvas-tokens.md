## Tokens & Token HUD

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
Hovering a token shows its Armor Class ("AC 15") in a small label above it. It uses a text tag rather than a shield icon, so it isn't mistaken for the half-cover icon. The label looks like the ruler's distance labels and the hover label of Nik's DnD5e Cover.
* **Who sees it** (*Who Sees Other Creatures' AC*): the GM always sees every AC, and players always see the AC of their own tokens. For other creatures, **Follow D&D 5e** (default) shows the AC to players only when D&D 5e's *Attack Roll Visibility* is set to show everything, including the target's AC. The other choices are **Players see every AC**, **Players see only their own tokens** and **Only the GM**.
* **Position** (personal): above (default), centered on or below the token. Above and below, the label sits close to the token's edge, just outside its border.
* **With Nik's DnD5e Cover or Simple Cover 5e**: The cover icon of their hover label moves into the AC label, right after the number (*AC 15* followed by the half-cover shield), since cover raises the AC. Their label keeps the distance. When it shows on the same side (its *Label Position* matches), the two labels sit next to each other, AC on the left, centered on the token together; both then sit close to the token, and the cover label's X and Y offsets move both. On different sides, each label keeps its own place. With the hover label set to cover only, the cover icon shows in the AC label and the cover module's own label disappears.
* **Cover bonus**: When cover raises the AC, the label shows the AC without cover and the bonus: *AC 17+2* for Half Cover, *AC 17+5* for Three-Quarters Cover. With Nik's DnD5e Cover (14.1.3 or newer) the bonus follows the cover its hover label shows against your selected token. Otherwise it comes from a cover condition on the creature. Total Cover adds nothing (the creature can't be targeted directly), and an AC set by an override is shown as it is.
* The label updates when the AC changes while you hover, e.g. when *Shield* is cast, an effect ends or a shield is put away.
* Personal switch: **Armor Class on Hover** under Personal Preferences turns the label off for yourself.

### Fastest Movement Action
Tokens whose movement action is left on **Default** (token sheet or Token HUD) move the way the creature moves fastest:
* **Fly** when its flying speed is faster than its walking speed. A tie stays on Walk.
* **Swim, Climb or Burrow** only for a creature without a walking speed, e.g. a shark swims. A crocodile on a land map keeps walking even though it swims faster.
* **Follows the actor**: When the creature gains a faster speed (the *Fly* spell, a magic item, Wild Shape), its tokens switch to it, and they go back to walking when the speed is gone. Conditions that take away the flying speed (Grappled, Restrained, Prone) also switch back to walking, and to flying once they end.
* **Your choice is kept**: An action picked on the Token HUD or token sheet stays until you pick Default again (or click the active action on the Token HUD). The token sheet shows the current choice as *Default (Fly)*.
* Works with **Prone Rules**: a Prone token crawls, and returns to its fastest action when it stands up.
* Works with **Boss Loot FX**: its *Fly* and *Gaseous Form* animations switch the token to Fly and set it back when the effect ends. For a token on Default, the token stays on Default instead, so it flies while the spell lasts and walks again once the flying speed is gone, also when the spell simply runs out.
* Nothing is saved on the token, so turning the setting off returns every Default token to walking.

### Multi-Token Status: Exhaustion & Concentration
The D&D 5e side of Nik's Foundry Tweaks' *Multi-Token Status & Movement* (Token HUD changes apply to all selected tokens). Exhaustion goes up one level on every selected token with a left-click and down one level with a right-click, the same change as on the HUD's token. Clicking Concentrating only affects the HUD's token, since it ends that creature's concentration. Switched by that setting; needs Nik's Foundry Tweaks 14.27.0.

### Hide NPC Token Ring Flash
The D&D 5e side of Nik's Foundry Tweaks' *Hide NPC Damage & Healing Numbers*. When it hides the numbers on a token no player owns, players also don't see that token's dynamic token ring flash for damage, healing or temporary hit points, whose color would give the same thing away. The targeting flash still shows. Switched by that setting (including its choice of damage, healing or both); needs Nik's Foundry Tweaks 14.26.0.

### Duplicate Token Warning: Place Members
The D&D 5e side of Nik's Foundry Tweaks' *Duplicate Token Warning*. The **Place Members** button of groups and encounters asks before you place the tokens if a player character or linked NPC among the members already has a token on the scene:
* **Keep New**: you place the members, then the existing tokens of those you placed are removed. A member you skip while placing keeps its existing token. The new token takes over the old one's place in combat and its initiative. If an encounter adds its tokens to combat itself (D&D 5e's encounter placement setting), they join as new combatants instead.
* **Keep Both**: you place the members, nothing is removed.
* **Cancel**: nothing is placed.

Unlinked members, such as a group of goblins, never ask. It is switched by the *Duplicate Token Warning* setting and needs Nik's Foundry Tweaks 14.42.0.

## Templates & Placement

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
