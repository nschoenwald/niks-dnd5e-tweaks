/**
 * Feature: Legendary Action Placeholders
 * Description: Inserts placeholder turns in the combat tracker after creatures' turns to track legendary action usage when legendary creatures are present.
 *
 * @introduced v14.3.1
 * @updated v14.46.6 (Auto-skip placeholders when no combatant has legendary action uses remaining)
 * @updated v14.48.0 (Native core combat turn marker displayed on legendary creatures during placeholder turns)
 * @updated v14.57.0 (Active GM check uses the V14 API)
 * @updated v14.77.0 (Creatures without a Legendary Actions count, e.g. player characters, count as legendary when they
 *   have a feature with a Legendary Action activation; their remaining uses come from that feature)
 *
 * Who counts as legendary:
 *  - Actors whose data has `system.resources.legact` (NPCs): only that count, as before. dnd5e spends Legendary Action
 *    activations from it automatically, so an NPC with a count of 0 can't use its legendary features anyway.
 *  - Actors without it (characters, vehicles…): any item with an activity whose activation type is in
 *    LEGENDARY_ACTIVATION_TYPES. dnd5e doesn't auto-consume anything for these, so remaining uses are read from the
 *    activity's consumption targets (item uses, activity uses, attributes), or its own / its item's limited uses.
 *    A feature without any limit counts as always available.
 * @updated v14.81.0 (Placeholders after every creature's turn except a lone legendary creature's own, with an
 *   "after opposing creatures only" placement setting; auto-skip and turn markers are per placeholder)
 *
 * Placement (at combat start, setting `legendaryActionPlaceholderPlacement`): a placeholder follows each creature after
 * whose turn at least one *other* legendary creature may act (`canActAfter`). "all": every creature, so with a single
 * legendary creature there is none after its own turn. "opposing": Friendly legendary creatures only after Hostile
 * creatures and vice versa; Neutral / Secret legendary creatures after everyone. Each placeholder stores the creature
 * it follows (`flags.niks-dnd5e-tweaks.afterCombatantId`); auto-skip and the placeholder-turn markers only consider the
 * legendary creatures that may act after that creature (re-evaluated live, so later disposition changes count).
 * Placeholders without that flag (made before 14.81.0) consider every legendary creature, as before.
 * @updated v14.102.0 (One placeholder per group of creatures acting together instead of one per creature)
 *
 * Groups (`groupCreatures`): consecutive creatures in turn order that belong to the same core combatant group, or
 * (outside core groups) share the initiative count (integer part, like dnd5e's tracker grouping) and the token
 * disposition. A group gets one placeholder after its last member, used by every legendary creature that can act after
 * at least one member. The placeholder stores all members in `flags.niks-dnd5e-tweaks.afterCombatantIds` (and the last
 * one in `afterCombatantId` for older code paths). Core combatant groups count as one unit for the tie breakers: their
 * shared initiative is changed on the CombatantGroup, not on its members.
 * @updated v14.110.0 (A summon following its summoner shares the summoner's tie breaker)
 * @updated v14.118.1 (Placeholders are created when any GM starts the combat, not only the active GM)
 * @updated v14.144.0 (Creatures added after the combat started get placeholders too)
 * @updated v14.155.1 (split into a folder)
 * @updated v14.163.1 (Placeholders where only hidden legendary creatures may act are hidden too, and follow later
 *   hiding / revealing of creatures)
 * @updated v14.173.2 (Removing creatures removes placeholders left back to back, and all of them with the last
 *   legendary creature; `queuePlaceholderCleanUp` in sync.js)
 *
 * Visibility (with "Show Placeholders to Players" on, `isPlaceholderSecret`): a placeholder is hidden when every
 * creature it follows is hidden, or when every legendary creature that may act during it is hidden. The sync below
 * re-applies this to existing placeholders after a creature is hidden or revealed or joins the combat.
 *
 * Files: `placement.js` (placement and grouping), `turns.js` (skipping turns), `uses.js` (remaining uses), `markers.js`
 *   (turn markers, Combat patches), `sync.js` (creating placeholders), `index.js` (combat start and hooks)
 *
 * Later additions (`_syncPlaceholders`, active GM only): when a creature joins a started combat, or one of them gets
 * its initiative changed (usually the newcomer rolling it), the turn order is checked again. Creatures are grouped as
 * above, but existing placeholders and creatures without initiative split groups. A group that needs a placeholder
 * and isn't directly followed by one gets a new one; a group directly followed by one adds its new members to that
 * placeholder's flags. Nothing is moved or removed. When the next creature ties with the group (initiative within
 * PLACEHOLDER_OFFSET), it and everything right behind it that would tie in turn is lowered by TIE_BREAKER_STEP, so
 * the new placeholder fits in between without changing the creatures' order. Foundry keeps the current turn by
 * index, so a placeholder inserted before it would move the turn to another combatant (and correcting `turn`
 * afterwards would fire every updateCombat handler, e.g. midi-qol untargets all tokens). So groups that already had
 * their turn this round wait: the sync runs again when the round changes and adds theirs then.
 *
 * Removals (`queuePlaceholderCleanUp`, active GM only): when creatures are removed from the combat, placeholders that
 * now follow each other directly (turn order wraps) are removed except the first, and all of them once no legendary
 * creature is left. Deleting combatants keeps the current turn on its combatant (core's
 * `Combatant._preDeleteOperation`), or moves it to the next one when the current turn was a removed placeholder.
 */
import { MODULE_ID, getSetting, debug } from "../../../context.js";
import { getSummonLeader } from "../summon-initiative.js";
import { PLACEHOLDER_OFFSET, TIE_BREAKER_STEP, canActAfter, _coreGroup, getPlacementMode, groupCreatures, invalidateLegendaryCache, isPlaceholder, isPlaceholderSecret } from "./placement.js";
import { isSkippablePlaceholder, hasRemainingLegendaryActions, isLegendaryPlaceholderTurn } from "./turns.js";
import { isLegendaryCombatant } from "./uses.js";
import { wrapCombatMethods } from "./markers.js";
import { handleActiveEffectChange, queuePlaceholderSync, queuePlaceholderCleanUp, resolveIcon, startingCombats } from "./sync.js";

export function initLegendaryActionPlaceholders() {
    // 1. Wrap nextTurn / previousTurn on Combat document class to automatically skip placeholders
    wrapCombatMethods();

    // 2. Secondary safety net for direct combat updates (e.g. from macros or external modules)
    Hooks.on("preUpdateCombat", (combat, changed, options, userId) => {
        try {
            if (!getSetting("enableLegendaryActionPlaceholders")) return;
            if (!getSetting("autoSkipEmptyLegendaryPlaceholders")) return;
            if (typeof changed.turn !== "number") return;
            if ((changed.round ?? combat.round) === 0) return;

            const targetCombatant = combat.turns?.[changed.turn];
            if (!targetCombatant?.flags?.[MODULE_ID]?.isLegendaryPlaceholder) return;

            if (hasRemainingLegendaryActions(combat, targetCombatant)) return;

            debug(`Legendary Action Placeholders | Direct turn update to placeholder intercepted at turn ${changed.turn}. Redirecting.`);

            const roundDelta = (changed.round ?? combat.round) - (combat.round ?? 0);
            let direction = options.direction;
            if (direction === undefined) {
                if (roundDelta !== 0) direction = roundDelta > 0 ? 1 : -1;
                else direction = changed.turn >= (combat.turn ?? 0) ? 1 : -1;
            }

            const currentRound = changed.round ?? combat.round;

            if (direction >= 0) {
                let nextTurn = null;
                for (let i = changed.turn + 1; i < combat.turns.length; i++) {
                    const c = combat.turns[i];
                    if (combat.settings.skipDefeated && c.isDefeated) continue;
                    if (isSkippablePlaceholder(combat, c)) continue;
                    nextTurn = i;
                    break;
                }
                if (nextTurn !== null) {
                    changed.turn = nextTurn;
                } else {
                    if (roundDelta <= 0) changed.round = currentRound + 1;
                    let firstTurn = 0;
                    for (let i = 0; i < combat.turns.length; i++) {
                        const c = combat.turns[i];
                        if (combat.settings.skipDefeated && c.isDefeated) continue;
                        if (isSkippablePlaceholder(combat, c)) continue;
                        firstTurn = i;
                        break;
                    }
                    changed.turn = firstTurn;
                }
            } else {
                let prevTurn = null;
                for (let i = changed.turn - 1; i >= 0; i--) {
                    const c = combat.turns[i];
                    if (combat.settings.skipDefeated && c.isDefeated) continue;
                    if (isSkippablePlaceholder(combat, c)) continue;
                    prevTurn = i;
                    break;
                }
                if (prevTurn !== null) {
                    changed.turn = prevTurn;
                } else {
                    if (roundDelta >= 0) changed.round = Math.max(1, currentRound - 1);
                    let lastTurn = Math.max(0, combat.turns.length - 1);
                    for (let i = combat.turns.length - 1; i >= 0; i--) {
                        const c = combat.turns[i];
                        if (combat.settings.skipDefeated && c.isDefeated) continue;
                        if (isSkippablePlaceholder(combat, c)) continue;
                        lastTurn = i;
                        break;
                    }
                    changed.turn = lastTurn;
                }
            }

            // Sync worldTime delta with actual redirection if present
            if (options.worldTime && typeof combat.getTimeDelta === "function") {
                const targetRound = changed.round ?? combat.round;
                const targetTurn = changed.turn;
                options.worldTime.delta = combat.getTimeDelta(combat.round, combat.turn, targetRound, targetTurn);
            }
        } catch (err) {
            console.error("Nik's DnD5e Tweaks | Error in preUpdateCombat for legendary placeholders:", err);
        }
    });

    // Invalidate cache and update turn markers when combatants are added, removed, or updated
    Hooks.on("createCombatant", c => {
        invalidateLegendaryCache(c.combat);
        if (c.combat?.isView && isLegendaryPlaceholderTurn(c.combat)) c.combat._updateTurnMarkers();
        if (!isPlaceholder(c)) queuePlaceholderSync(c.combat);
    });
    Hooks.on("deleteCombatant", c => {
        invalidateLegendaryCache(c.combat);
        if (c.combat?.isView && isLegendaryPlaceholderTurn(c.combat)) c.combat._updateTurnMarkers();
        // Placeholders left back to back, or without any legendary creature, have nothing to track any more
        if (!isPlaceholder(c)) queuePlaceholderCleanUp(c.combat);
    });
    Hooks.on("updateCombatant", (c, changed, options) => {
        // Hiding or revealing a creature can change which placeholders players may see
        if ((("initiative" in changed) || ("hidden" in changed)) && !options?.nd5tPlaceholderSync && !isPlaceholder(c)) {
            queuePlaceholderSync(c.combat);
        }
        if ("actorId" in changed || changed.system?.resources?.legact?.max !== undefined) {
            invalidateLegendaryCache(c.combat);
        }
        if ((changed.defeated !== undefined || "actorId" in changed || "tokenId" in changed || "hidden" in changed)
            && c.combat?.isView && isLegendaryPlaceholderTurn(c.combat)) {
            c.combat._updateTurnMarkers();
        }
    });
    // Groups that had already acted when a creature joined get their placeholder at the next round
    Hooks.on("updateCombat", (combat, changed) => {
        if ("round" in changed) queuePlaceholderSync(combat);
    });
    Hooks.on("updateToken", (tokenDoc, changed) => {
        if (("hidden" in changed || "disposition" in changed) && game.combat?.isView && isLegendaryPlaceholderTurn(game.combat)) {
            game.combat._updateTurnMarkers();
        }
    });
    Hooks.on("updateActor", (actor, changed) => {
        const legactMaxChanged = ("system.resources.legact.max" in changed)
            || (changed.system?.resources?.legact?.max !== undefined);
        const legactChanged = ("system.resources.legact" in changed)
            || ("system.resources.legact.spent" in changed)
            || ("system.resources.legact.value" in changed)
            || (changed.system?.resources?.legact !== undefined);
        const hpChanged = ("system.attributes.hp" in changed)
            || ("system.attributes.hp.value" in changed)
            || (changed.system?.attributes?.hp !== undefined);

        if (legactMaxChanged) {
            for (const combat of game.combats ?? []) {
                if (combat.combatants?.some(c => c.actorId === actor.id || c.actor === actor)) {
                    invalidateLegendaryCache(combat);
                }
            }
        }

        if (legactChanged || hpChanged) {
            for (const combat of game.combats ?? []) {
                if (combat.isView && isLegendaryPlaceholderTurn(combat)) {
                    if (combat.combatants?.some(c => c.actorId === actor.id || c.actor === actor)) {
                        combat._updateTurnMarkers();
                    }
                }
            }
        }
    });

    // Legendary features of actors without a Legendary Actions count (e.g. player characters): adding, removing or
    // changing one can make its actor legendary; spending or recovering its uses changes who gets a turn marker
    const handleItemChange = (item, changed = null) => {
        const actor = item?.parent;
        if (!(actor instanceof Actor) || actor.system?.resources?.legact) return;
        const structural = !changed || ("type" in changed) || (changed.system?.activities !== undefined)
            || Object.keys(changed).some(k => k.startsWith("system.activities"));
        const usesChanged = !changed || (changed.system?.uses !== undefined) || (changed.system?.activities !== undefined)
            || Object.keys(changed).some(k => k.startsWith("system.uses") || k.startsWith("system.activities"));
        if (!structural && !usesChanged) return;
        for (const combat of game.combats ?? []) {
            if (!combat.combatants?.some(c => c.actorId === actor.id || c.actor === actor)) continue;
            if (structural) invalidateLegendaryCache(combat);
            if (combat.isView && isLegendaryPlaceholderTurn(combat)) combat._updateTurnMarkers();
        }
    };
    Hooks.on("createItem", item => handleItemChange(item));
    Hooks.on("deleteItem", item => handleItemChange(item));
    Hooks.on("updateItem", (item, changed) => handleItemChange(item, changed));

    // Synchronize turn markers when ActiveEffects (e.g. dead status) are created, updated, or deleted
    Hooks.on("createActiveEffect", (effect) => handleActiveEffectChange(effect));
    Hooks.on("deleteActiveEffect", (effect) => handleActiveEffectChange(effect));
    Hooks.on("updateActiveEffect", (effect, changed) => {
        if ("disabled" in changed || "statuses" in changed) {
            handleActiveEffectChange(effect, changed);
        }
    });

    // Ensure turn markers are drawn on active legendary creatures when viewing the canvas
    Hooks.on("canvasReady", () => {
        if (game.combat && isLegendaryPlaceholderTurn(game.combat)) {
            game.combat._updateTurnMarkers();
        }
    });

    // Upstream DnD5e 6.x combat recovery crashes if a combatant has no actor (e.g. legendary placeholders)
    Hooks.on("dnd5e.combatRecovery", (combatant) => {
        if (!combatant?.actor || combatant.getFlag?.(MODULE_ID, "isLegendaryPlaceholder")) {
            return false;
        }
    });

    Hooks.on("combatStart", async (combat) => {
        let scheduled = false;
        try {
            invalidateLegendaryCache(combat);
            // combatStart only runs on the client that started the combat (Combat#startCombat), which isn't
            // necessarily the active GM, so any GM may create the placeholders here
            if (!game.user.isGM) return;
            // Later syncs on this client wait until the start placeholders exist
            startingCombats.add(combat.id);

            // Check if the setting is enabled
            if (!getSetting("enableLegendaryActionPlaceholders")) return;

            // Check if there is at least one combatant with legendary actions
            const hasLegendary = combat.combatants.some(c => isLegendaryCombatant(c));

            if (!hasLegendary) {
                debug(`No actors with legendary actions found in combat ${combat.id}.`);
                return;
            }

            // If placeholders already exist, do not recreate them
            const alreadyHasPlaceholders = combat.combatants.some(c => c.getFlag(MODULE_ID, "isLegendaryPlaceholder"));
            if (alreadyHasPlaceholders) {
                debug(`Combat ${combat.id} already has legendary action placeholders.`);
                return;
            }

            // All creatures in turn order, split into groups acting together. A placeholder follows each group after
            // which at least one legendary creature may act: one that can act after any member (see canActAfter
            // and the placement setting). A lone legendary creature's own turn still gets none
            const creatures = (combat.turns ?? []).filter(c => !isPlaceholder(c));
            const legendary = creatures.filter(c => isLegendaryCombatant(c));
            const mode = getPlacementMode();
            const followedGroups = groupCreatures(creatures)
                .filter(group => legendary.some(l => group.some(c => canActAfter(l, c, mode))));

            if (!followedGroups.length) {
                debug(`Legendary Action Placeholders | No creature in combat ${combat.id} needs a placeholder (${mode}).`);
                return;
            }

            // Tied initiatives: every unit after the first in a tie gets a minimal tie breaker, keeping the current
            // order, so each placeholder sorts directly after its own group. A unit is a single creature or a whole
            // core combatant group (its members share the group's initiative, so the group itself is updated)
            const units = [];
            for (const c of creatures) {
                const last = units.at(-1);
                const group = _coreGroup(c);
                const summoner = group ? null : getSummonLeader(c);
                if (group && (last?.group === group)) last.members.push(c);
                else if (summoner && last?.members.includes(summoner)) last.members.push(c);
                else units.push({ group, members: [c], initiative: group?.initiative ?? c.initiative });
            }

            const roundKey = val => Number(Number(val).toFixed(4));
            const initiativeCounts = new Map();
            for (const u of units) {
                if (!Number.isNumeric(u.initiative)) continue;
                const key = roundKey(u.initiative);
                initiativeCounts.set(key, (initiativeCounts.get(key) ?? 0) + 1);
            }

            const seenCounts = new Map();
            const combatantUpdates = [];
            const groupUpdates = [];
            const effectiveInitiatives = new Map();

            for (const u of units) {
                const baseInit = u.initiative;
                let effective = Number.isNumeric(baseInit) ? baseInit : 0;
                if (Number.isNumeric(baseInit)) {
                    const key = roundKey(baseInit);
                    if ((initiativeCounts.get(key) ?? 0) > 1) {
                        const tieIndex = seenCounts.get(key) ?? 0;
                        seenCounts.set(key, tieIndex + 1);
                        if (tieIndex > 0) {
                            const tieBreaker = Number((tieIndex * TIE_BREAKER_STEP).toFixed(5));
                            effective = Number((baseInit - tieBreaker).toFixed(5));
                            if (u.group) groupUpdates.push({ _id: u.group.id, initiative: effective });
                            else combatantUpdates.push({ _id: u.members[0].id, initiative: effective });
                        }
                    }
                }
                for (const c of u.members) effectiveInitiatives.set(c.id, effective);
            }

            const configuredIcon = getSetting("legendaryActionPlaceholderIcon");
            const img = await resolveIcon(configuredIcon);
            const showToPlayers = getSetting("showLegendaryActionPlaceholders");

            const newCombatants = followedGroups.map(group => {
                const last = group.at(-1);
                const effectiveInit = effectiveInitiatives.get(last.id) ?? last.initiative ?? 0;
                return {
                    name: game.i18n.localize("ND5T.LegendaryActionPlaceholder") || "Legendary Action Placeholder",
                    hidden: !showToPlayers || isPlaceholderSecret(group, legendary, mode),
                    img,
                    initiative: Number((effectiveInit - PLACEHOLDER_OFFSET).toFixed(5)),
                    flags: {
                        [MODULE_ID]: {
                            isLegendaryPlaceholder: true,
                            afterCombatantId: last.id,
                            afterCombatantIds: group.map(c => c.id)
                        }
                    }
                };
            });

            scheduled = true;
            queueMicrotask(async () => {
                try {
                    if (!combat || combat.destroyed || !game.combats?.has(combat.id)) return;

                    // First give an additional minimal tie breaker to their initiative if needed
                    if (groupUpdates.length > 0) {
                        debug(`Legendary Action Placeholders | Applying minimal initiative tie breakers to ${groupUpdates.length} combatant groups in combat ${combat.id}.`);
                        await combat.updateEmbeddedDocuments("CombatantGroup", groupUpdates, { nd5tPlaceholderSync: true });
                    }
                    if (combatantUpdates.length > 0) {
                        debug(`Legendary Action Placeholders | Applying minimal initiative tie breakers to ${combatantUpdates.length} combatants in combat ${combat.id}.`);
                        await combat.updateEmbeddedDocuments("Combatant", combatantUpdates, { nd5tPlaceholderSync: true });
                    }

                    // Then place the legendary action placeholders
                    debug(`Legendary Action Placeholders | Inserting ${newCombatants.length} placeholders for combat ${combat.id}.`);
                    await combat.createEmbeddedDocuments("Combatant", newCombatants);
                } catch (err) {
                    console.error(`Nik's DnD5e Tweaks | Failed to process legendary action placeholders:`, err);
                } finally {
                    startingCombats.delete(combat.id);
                }
            });
        } catch (err) {
            console.error(`Nik's DnD5e Tweaks | Error in combatStart hook for Legendary Action Placeholders:`, err);
        } finally {
            if (!scheduled) startingCombats.delete(combat.id);
        }
    });
}
