/**
 * Feature: Auto-Roll Concentration Saves
 * Description: Automatically triggers Constitution saving throws when a concentrating actor takes damage, routes roll prompts to connected player owners, and appends an End Concentration button.
 *
 * @introduced v14.12.0
 * @updated v14.57.0 (Active GM check uses the V14 API)
 * @updated v14.67.1 (Damage detected via updateActor so dnd5e's concentrationCheck option is honoured; removed the roll hook that flagged the wrong chat message)
 * @updated v14.67.4 (Badge and End Concentration button added after dnd5e renders the card, so they no longer get wiped)
 * @updated v14.67.5 (End Concentration buttons follow the actor's live concentration state on every client)
 * @updated v14.77.1 (Removes D&D 5e 6.1's labelled Break button from save cards too)
 * @updated v14.106.1 (Boon of the Iron Mind is only looked up for updates that change HP)
 * @updated v14.111.1 (No concentration prompt or roll when the damage leaves the creature at 0 HP)
 * @updated v14.125.1 (End Concentration button exported for Area Spell Automation's Sleet Storm saves)
 */
import { MODULE_ID, getSetting, debug } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { midiHandlesConcentration, midiEndsConcentrationOnFailure } from "../../utils/module-compat.js";

/**
 * Auto-Roll Concentration Saves on Damage
 *
 * Automatically rolls a Constitution saving throw for concentration when a
 * concentrating token/actor takes damage. Also appends an "End Concentration"
 * button to concentration roll chat cards to allow manual removal.
 */

export function initAutoRollConcentration() {
    _patchChallengeConcentration();
    _patchRollConcentration();
    _patchPreUpdateForMidi();

    Hooks.on("preUpdateActor", _onPreUpdateActor);
    // `updateActor` instead of `dnd5e.damageActor`: the latter receives the change delta but not the
    // update options, so `options.dnd5e.concentrationCheck = false` (e.g. dnd5e reverting a
    // polymorph / wild shape) couldn't be honoured.
    Hooks.on("updateActor", _onUpdateActor);
    Hooks.on("dnd5e.preRollConcentration", _onPreRollConcentration);

    // Manually triggered concentration saves (the system's prompt card, the character sheet) need no
    // hook: their chat cards carry `system.type === "concentration"`, which _onRenderChatMessage detects.

    // Only `dnd5e.renderChatMessage`: core's `renderChatMessageHTML` fires inside
    // `ChatMessage#renderHTML` before dnd5e's `ChatMessage5e#renderHTML` lets the message's data model
    // (save, check and prompt cards) replace `.message-content`, which wiped anything added there.
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        const root = html instanceof HTMLElement ? html : html?.[0];
        if (root instanceof HTMLElement) _onRenderChatMessage(message, root);
    });

    // Keep rendered End Concentration buttons in sync on every client. Before, a button only changed on
    // the client that clicked it, so concentration ended by a player still read "End Concentration" for
    // the GM (and vice versa), as it did when concentration ended any other way.
    for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
        Hooks.on(hook, _onConcentrationEffectChange);
    }

    debug("Auto-Roll Concentration | Initialized");
}

/**
 * Whether an actor currently concentrates, read from its live effects.
 * @param {Actor} actor
 * @returns {boolean}
 */
function _isActorConcentrating(actor) {
    const concStatus = CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating";
    return (actor?.concentration?.effects?.size > 0) || !!actor?.statuses?.has?.(concStatus);
}

/**
 * Whether a hit point value means the creature is down. Actors without numeric HP never are.
 * @param {*} value
 * @returns {boolean}
 */
function _isZeroHP(value) {
    return Number.isFinite(value) && (value <= 0);
}

/**
 * Show the End Concentration button in its live state.
 * @param {HTMLButtonElement} button
 * @param {Actor} actor
 */
function _setEndConcentrationButtonState(button, actor) {
    if (button.dataset.busy) return;
    const canManage = actor.isOwner || game.user.isGM;
    if (_isActorConcentrating(actor)) {
        button.disabled = !canManage;
        button.innerHTML = `<i class="fa-solid fa-brain" inert></i> ${game.i18n.localize("ND5T.AutoRollConcentration.EndConcentration")}`;
    } else {
        button.disabled = true;
        button.innerHTML = `<i class="fa-solid fa-check" inert></i> ${game.i18n.localize("ND5T.AutoRollConcentration.ConcentrationEnded")}`;
    }
}

/**
 * Refresh every rendered End Concentration button of an actor whose concentration effect changed
 * (chat log, chat popout, notifications).
 * @param {ActiveEffect} effect
 */
function _onConcentrationEffectChange(effect) {
    const actor = effect?.parent;
    if (!(actor instanceof Actor)) return;
    const concStatus = CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating";
    if (!effect.statuses?.has(concStatus)) return;
    // Deferred: the effect hooks fire before the actor is re-prepared, so `actor.concentration`
    // (cached until the next reset) would still list a deleted effect.
    setTimeout(() => {
        const selector = `.nd5t-end-concentration-btn[data-actor-uuid="${CSS.escape(actor.uuid)}"]`;
        for (const button of document.querySelectorAll(selector)) _setEndConcentrationButtonState(button, actor);
    }, 0);
}

const BOON_OF_THE_IRON_MIND_REGEX = /.*boon.*of.*the.*iron.*mind.*/i;

/**
 * Determine whether an actor has the Boon of the Iron Mind feat.
 * Matches:
 *   - item.system.identifier or item.identifier matching /.*boon.*of.*the.*iron.*mind.* /i (case-insensitive)
 *   - item.name matching "Boon of the Iron Mind" (case-insensitive fallback)
 *
 * @param {Actor|TokenDocument|Token} actor
 * @returns {boolean}
 */
export function hasBoonOfTheIronMind(actor) {
    const act = actor?.actor ?? actor;
    if (!act?.items) return false;

    for (const item of act.items) {
        const identifier = item.identifier ?? item.system?.identifier ?? "";
        if (BOON_OF_THE_IRON_MIND_REGEX.test(identifier)) {
            return true;
        }

        const name = item.name ?? "";
        if (BOON_OF_THE_IRON_MIND_REGEX.test(name) || name.toLowerCase().includes("boon of the iron mind")) {
            return true;
        }
    }

    return false;
}

/**
 * Retrieve the items currently being concentrated on by an actor.
 * Extracts name, icon, and UUID from active effects and item data.
 *
 * @param {Actor|TokenDocument|Token} actor
 * @returns {Array<{name: string, img: string, uuid: string|null}>}
 */
export function getConcentratingItems(actor) {
    const act = actor?.actor ?? actor;
    if (!act) return [];

    const items = [];
    const seenKeys = new Set();

    const isGenericLabel = (str) => {
        if (!str || typeof str !== "string") return true;
        const lower = str.trim().toLowerCase();
        return lower === "concentration"
            || lower === "concentrating"
            || lower === (game.i18n.localize("EFFECT.DND5E.StatusConcentrating") || "").toLowerCase()
            || lower === (game.i18n.localize("DND5E.Concentration") || "").toLowerCase();
    };

    const addConcentratingItem = (name, img, uuid) => {
        if (!name || isGenericLabel(name)) return;
        const key = (uuid || name).toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        items.push({
            name,
            img: img || "icons/svg/aura.svg",
            uuid: uuid || null
        });
    };

    const resolveFromEffect = (effect) => {
        if (!effect) return;
        const itemFlag = effect.getFlag?.("dnd5e", "item") ?? effect.flags?.dnd5e?.item;
        const activityFlag = effect.getFlag?.("dnd5e", "activity") ?? effect.flags?.dnd5e?.activity;

        let name = itemFlag?.data?.name ?? itemFlag?.name;
        let img = itemFlag?.data?.img ?? itemFlag?.img;
        let uuid = itemFlag?.uuid ?? null;

        if (name && isGenericLabel(name)) name = null;

        // Try direct UUID from flag
        if (!name && uuid) {
            try {
                const doc = fromUuidSync(uuid);
                if (doc && !isGenericLabel(doc.name)) {
                    name = doc.name;
                    img = doc.img;
                    uuid = doc.uuid;
                }
            } catch {}
        }

        // Try live item on actor by ID
        if ((!name || !img) && itemFlag?.id) {
            const liveItem = act.items?.get(itemFlag.id);
            if (liveItem && !isGenericLabel(liveItem.name)) {
                name = liveItem.name;
                img = liveItem.img;
                uuid = liveItem.uuid;
            }
        }

        // Try activity UUID
        if ((!name || !img) && activityFlag?.uuid) {
            try {
                const actDoc = fromUuidSync(activityFlag.uuid);
                const itemDoc = actDoc?.item ?? actDoc;
                if (itemDoc && !isGenericLabel(itemDoc.name)) {
                    name = itemDoc.name;
                    img = itemDoc.img;
                    uuid = itemDoc.uuid;
                }
            } catch {}
        }

        // Try effect origin document
        if ((!name || !img) && effect.origin) {
            try {
                const originDoc = fromUuidSync(effect.origin);
                if (originDoc && !isGenericLabel(originDoc.name)) {
                    name = originDoc.name;
                    img = originDoc.img;
                    uuid = originDoc.uuid;
                }
            } catch {}
        }

        // Fallback: strip leading status prefix from effect name (e.g. "Concentrating: Bless" -> "Bless")
        if (!name && effect.name) {
            const cleaned = effect.name.replace(/^[^:]+:\s*/, "").trim();
            if (!isGenericLabel(cleaned)) {
                name = cleaned;
            }
        }

        // If img is generic concentration status icon, try finding the item by name in actor's items
        if (name && (!img || img.includes("statuses/concentrating.svg") || img.includes("aura.svg"))) {
            const matchingItem = act.items?.getName?.(name);
            if (matchingItem) {
                img = matchingItem.img;
                if (!uuid) uuid = matchingItem.uuid;
            }
        }

        if (name && !isGenericLabel(name)) {
            addConcentratingItem(name, img, uuid);
        }
    };

    // 1. Inspect actor.concentration.effects (canonical in dnd5e 5.2+ / 6.x)
    for (const effect of act.concentration?.effects ?? []) {
        if (effect.active !== false) resolveFromEffect(effect);
    }

    // 2. Fallback: inspect act.effects and act.appliedEffects for any concentrating status
    if (items.length === 0) {
        const allEffects = [...(act.effects ?? []), ...(act.appliedEffects ?? [])];
        const concStatus = CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating";
        for (const effect of allEffects) {
            if (effect.active === false) continue;
            const isConc = effect.statuses?.has(concStatus)
                || effect.statuses?.has("concentrating")
                || effect.statuses?.has("concentration")
                || effect.system?.type === "concentrating";
            if (isConc) {
                resolveFromEffect(effect);
            }
        }
    }

    // 3. Inspect actor.concentration.items
    if (items.length === 0 && act.concentration?.items?.size) {
        for (const item of act.concentration.items) {
            if (item?.name && !isGenericLabel(item.name)) addConcentratingItem(item.name, item.img, item.uuid);
        }
    }

    return items;
}

/**
 * Patch Actor5e.prototype.challengeConcentration to:
 * 1. Suppress the system's concentration challenge prompt for actors with Boon of the Iron Mind.
 * 2. When a connected player owner is online, whisper the challenge prompt ONLY to connected player owners (not GM).
 *    Skipped when midi-qol handles concentration checks, so midi's own request card / item roll still runs.
 */
function _patchChallengeConcentration() {
    patchMethod("CONFIG.Actor.documentClass.prototype.challengeConcentration", async function patchedChallengeConcentration(wrapped, options = {}, ...args) {
        if (getSetting("enableAutoRollConcentration")) {
            if (hasBoonOfTheIronMind(this)) {
                debug(`Auto-Roll Concentration | ${this.name} has Boon of the Iron Mind — skipping concentration challenge prompt.`);
                return null;
            }

            // Checked per actor: update options are shared by every actor in a batch update
            if (_isZeroHP(this.system?.attributes?.hp?.value)) {
                debug(`Auto-Roll Concentration | ${this.name} is at 0 HP — skipping concentration challenge prompt.`);
                return null;
            }

            const connectedOwners = midiHandlesConcentration()
                ? []
                : game.users.filter(u => !u.isGM && u.active && this.testUserPermission(u, "OWNER"));
            if (connectedOwners.length > 0) {
                const isConcentrating = this.concentration?.effects?.size > 0 || this.statuses?.has("concentrating");
                if (!isConcentrating) return null;

                const dc = options?.dc ?? 10;
                const button = { dc, format: "short", type: "concentration" };
                if (options?.ability in CONFIG.DND5E.abilities) button.ability = options.ability;

                const concentratingItems = getConcentratingItems(this);
                debug(`Auto-Roll Concentration | Whispering concentration challenge prompt for ${this.name} only to connected player owner(s).`);
                return ChatMessage.implementation.create({
                    speaker: ChatMessage.implementation.getSpeaker({ actor: this }),
                    system: { broadcast: false, buttons: [button] },
                    type: "prompt",
                    whisper: connectedOwners.map(u => u.id),
                    flags: {
                        [MODULE_ID]: {
                            isConcentrationPrompt: true,
                            actorUuid: this.uuid,
                            concentratingItems
                        }
                    }
                });
            }
        }
        const msg = await wrapped(options, ...args);
        if (msg && msg.canUserModify?.(game.user, "update")) {
            const concentratingItems = getConcentratingItems(this);
            msg.update({
                [`flags.${MODULE_ID}.isConcentrationPrompt`]: true,
                [`flags.${MODULE_ID}.actorUuid`]: this.uuid,
                [`flags.${MODULE_ID}.concentratingItems`]: concentratingItems
            }).catch(() => {});
        }
        return msg;
    }, "MIXED");
}

/**
 * Patch Actor5e.prototype.rollConcentration to prevent roll prompts or rolls
 * for actors that possess the Boon of the Iron Mind feat.
 */
function _patchRollConcentration() {
    patchMethod("CONFIG.Actor.documentClass.prototype.rollConcentration", async function patchedRollConcentration(wrapped, ...args) {
        if (getSetting("enableAutoRollConcentration") && hasBoonOfTheIronMind(this)) {
            debug(`Auto-Roll Concentration | ${this.name} has Boon of the Iron Mind — skipping rollConcentration.`);
            return null;
        }
        return wrapped(...args);
    }, "MIXED");
}

/**
 * midi-qol's "chat" and "item" modes decide in its own preUpdateActor hook, and its challengeConcentration
 * wrapper may run before ours, so the 0 HP check there has to reach midi through the update option.
 * `_preUpdate` runs before every preUpdateActor hook, whatever the module load order. Limited to these
 * modes because the option is shared by all actors of a batch update (midi already treats it that way).
 */
function _patchPreUpdateForMidi() {
    patchMethod("CONFIG.Actor.documentClass.prototype._preUpdate", function patchedPreUpdate(wrapped, changes, options, user) {
        try {
            if (getSetting("enableAutoRollConcentration") && midiHandlesConcentration()
                && foundry.utils.hasProperty(changes, "system.attributes.hp")
                && (this.concentration?.effects?.size > 0)) {
                const next = foundry.utils.getProperty(changes, "system.attributes.hp.value")
                    ?? this.system?.attributes?.hp?.value;
                if (_isZeroHP(next)) foundry.utils.setProperty(options, "dnd5e.concentrationCheck", false);
            }
        } catch (err) {
            console.error("Nik's DnD5e Tweaks | Error in _preUpdate for Auto-Roll Concentration:", err);
        }
        return wrapped(changes, options, user);
    }, "WRAPPER");
}

/**
 * Handler for the preUpdateActor hook.
 * If the actor has the Boon of the Iron Mind feat, suppresses the dnd5e system's
 * concentration challenge prompt upon taking damage by setting options.dnd5e.concentrationCheck = false.
 *
 * @param {Actor} actor
 * @param {object} change
 * @param {object} options
 * @param {string} userId
 */
function _onPreUpdateActor(actor, change, options, userId) {
    try {
        if (!getSetting("enableAutoRollConcentration")) return;
        // dnd5e only challenges concentration after an HP change; skip the item scan for every other update
        if (!foundry.utils.hasProperty(change, "system.attributes.hp")) return;
        if (!hasBoonOfTheIronMind(actor)) return;

        foundry.utils.setProperty(options, "dnd5e.concentrationCheck", false);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error in _onPreUpdateActor for Auto-Roll Concentration:", err);
    }
}

/**
 * Handler for the dnd5e.preRollConcentration hook.
 * Cancels any concentration rolls for actors that possess the Boon of the Iron Mind feat.
 *
 * @param {BasicRollProcessConfiguration} config
 * @param {BasicRollDialogConfiguration} dialog
 * @param {BasicRollMessageConfiguration} message
 * @returns {boolean|void}
 */
function _onPreRollConcentration(config, dialog, message) {
    try {
        if (!getSetting("enableAutoRollConcentration")) return;

        const actor = config.subject ?? config.actor ?? (message?.speaker?.actor ? game.actors.get(message.speaker.actor) : null);
        if (!actor || !hasBoonOfTheIronMind(actor)) return;

        debug(`Auto-Roll Concentration | ${actor.name} has Boon of the Iron Mind — cancelling concentration roll.`);
        return false;
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error in _onPreRollConcentration for Auto-Roll Concentration:", err);
    }
}

/**
 * Handler for the updateActor hook. Mirrors the conditions dnd5e uses before it calls
 * `challengeConcentration` (`onUpdateHP`, identical in 6.0.6 and 6.1.0), so the auto-roll happens
 * exactly when the system would prompt for a save.
 * @param {Actor} actor
 * @param {object} changed
 * @param {object} options
 * @param {string} userId
 */
function _onUpdateActor(actor, changed, options, userId) {
    try {
        if (!changed?.system?.attributes?.hp) return;
        const prev = options?.dnd5e?.hp;
        if (!prev || options.isRest || options.isAdvancement) return;
        if (options.dnd5e.concentrationCheck === false) return;

        const curr = actor.system?.attributes?.hp;
        if (!curr || _isZeroHP(curr.value)) return;
        const changes = { hp: curr.value - prev.value, temp: curr.temp - prev.temp };
        changes.total = changes.hp + changes.temp;
        if (!Number.isInteger(changes.total) || changes.total >= 0) return;
        // dnd5e skips the check when only the HP maximum dropped (value clamped, temp HP untouched).
        if (!(changes.temp < 0) && !(curr.value < curr.effectiveMax)) return;

        _onDamageActor(actor, changes);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error in _onUpdateActor for Auto-Roll Concentration:", err);
    }
}

/**
 * Roll the concentration save for an actor that took damage.
 * @param {Actor} actor
 * @param {{hp: number, temp: number, total: number}} changes
 */
async function _onDamageActor(actor, changes) {
    try {
        if (!getSetting("enableAutoRollConcentration")) return;

        // Bug 3 fix: respect the dnd5e system-level "disable concentration tracking" setting.
        // If the GM has disabled concentration tracking globally, we should not auto-roll either.
        if (game.settings.get("dnd5e", "disableConcentration")) return;

        // Skip actors with Boon of the Iron Mind
        if (hasBoonOfTheIronMind(actor)) {
            debug(`Auto-Roll Concentration | ${actor.name} has Boon of the Iron Mind — skipping concentration roll.`);
            return;
        }

        // Skip if midi-qol rolls concentration saves itself ("Chat Message + Auto Roll" or
        // "Roll Concentration Item"). Its "Chat Message Only" mode is dnd5e's default prompt,
        // which this feature complements just as it does without midi-qol.
        if (midiHandlesConcentration()) {
            debug("Auto-Roll Concentration | midi-qol detected and handles concentration checks — feature bypassed to avoid duplicate rolls.");
            return;
        }

        // Only process if total net HP change is negative (damage)
        if (!changes || typeof changes.total !== "number" || changes.total >= 0) return;

        const damage = Math.abs(changes.total);
        if (damage <= 0) return;

        // Check if actor has active concentration effects (dnd5e 5.2+ API)
        const isConcentrating = actor.concentration?.effects?.size > 0;
        if (!isConcentrating) return;

        // Determine which client is responsible for rolling / prompting concentration.
        // If the actor has any active non-GM owner connected, that player's client must handle it.
        // Even if the GM applies damage, the prompt pops up for the player and NOT the GM.
        // If no player owner is connected (or for NPCs), the primary active GM handles it.
        const connectedOwners = game.users
            .filter(u => !u.isGM && u.active && actor.testUserPermission(u, "OWNER"))
            .sort((a, b) => a.id.localeCompare(b.id));
        const hasConnectedOwner = connectedOwners.length > 0;

        if (hasConnectedOwner) {
            const isPrimaryOwner = connectedOwners[0].id === game.userId;
            if (!isPrimaryOwner) return;
        } else {
            if (!game.user.isActiveGM) return;
        }

        const dc = typeof actor.getConcentrationDC === "function"
            ? actor.getConcentrationDC(damage)
            : Math.max(10, Math.floor(damage / 2));

        debug(`Auto-Roll Concentration | ${actor.name} took ${damage} damage while concentrating. Rolling concentration save (DC ${dc}).`);

        const fastForwardSetting = getSetting("autoRollConcentrationFastForward");
        const fastForward = fastForwardSetting === "all"
            || (fastForwardSetting === "npcsOnly" && actor.type === "npc")
            || (fastForwardSetting === "playersOnly" && actor.type === "character");
        const autoEndOnFailure = getSetting("autoEndConcentrationOnFailure");

        await new Promise(resolve => setTimeout(resolve, 200));

        const concentratingItems = getConcentratingItems(actor);

        const rolls = await actor.rollConcentration(
            { target: dc },
            { configure: !fastForward },
            {
                data: {
                    flags: {
                        [MODULE_ID]: {
                            isConcentrationSave: true,
                            targetDC: dc,
                            actorUuid: actor.uuid,
                            concentratingItems
                        }
                    }
                }
            }
        );

        if (!rolls?.length) return;

        // midi-qol's "Remove concentration on failed save" already ends it for this roll
        if (autoEndOnFailure && !midiEndsConcentrationOnFailure()) {
            const roll = rolls[0];
            const isSuccess = roll.isSuccess ?? (roll.total >= dc);

            if (!isSuccess) {
                debug(`Auto-Roll Concentration | ${actor.name} failed concentration save (${roll.total} vs DC ${dc}). Auto-ending concentration.`);
                if (typeof actor.endConcentration === "function") {
                    await actor.endConcentration();
                }
            }
        }
    } catch (err) {
        console.error(`Nik's DnD5e Tweaks | Failed auto concentration roll for ${actor?.name}:`, err);
    }
}

/**
 * Process rendered chat messages to inject the "End Concentration" button into concentration roll cards.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (!html || !(html instanceof HTMLElement)) return;
    if (html.dataset.nd5tConcentrationProcessed) return;

    const isMidiConc = message.flags?.["midi-qol"]?.isConcentrationCheck;
    const isModuleConcSave = message.flags?.[MODULE_ID]?.isConcentrationSave;
    const isModuleConcPrompt = message.flags?.[MODULE_ID]?.isConcentrationPrompt;

    // Detect native DnD5e concentration save roll card
    const isNativeSaveCard = message.system?.type === "concentration"
        || message.flags?.dnd5e?.roll?.saveType === "concentration"
        || message.flags?.dnd5e?.roll?.isConcentration === true
        || (message.type === "save" && message.system?.type === "concentration")
        || message.rolls?.some(r => r.options?.isConcentration || r.options?.saveType === "concentration");

    // Detect native DnD5e concentration prompt / request card
    const hasPromptButtons = message.type === "prompt"
        && (message.system?.buttons?.some?.(b => b.type === "concentration") || message.system?.type === "concentration");

    const hasPromptDOM = !hasPromptButtons && (
        html.querySelector(".chat-card.request-card button[data-action='roll'] .fa-shield-heart")
        || html.querySelector(".chat-card.request-card button[data-action='roll'] :is(.visible-dc, .hidden-dc)")
    );
    const isPromptFromDOM = hasPromptDOM && /concentration/i.test(hasPromptDOM.textContent || hasPromptDOM.parentElement?.textContent || "");

    const isPromptCard = isModuleConcPrompt || hasPromptButtons || isPromptFromDOM;
    const isSaveCard = isModuleConcSave || isMidiConc || isNativeSaveCard;

    if (!isPromptCard && !isSaveCard) {
        html.dataset.nd5tConcentrationProcessed = "true";
        return;
    }

    html.dataset.nd5tConcentrationProcessed = "true";

    // Resolve the actor
    const actorUuid = message.flags?.[MODULE_ID]?.actorUuid ?? message.flags?.["midi-qol"]?.actorUuid;
    let actor = actorUuid ? fromUuidSync(actorUuid) : null;
    if (actor?.actor) actor = actor.actor;

    if (!actor && typeof message.getAssociatedActor === "function") {
        actor = message.getAssociatedActor();
    }

    if (!actor) {
        const tokenUuid = html.querySelector("[data-token-uuid]")?.dataset.tokenUuid;
        if (tokenUuid) {
            try {
                const tokenDoc = fromUuidSync(tokenUuid);
                actor = tokenDoc?.actor ?? tokenDoc;
            } catch {}
        }
    }

    if (!actor) {
        const domActorUuid = html.querySelector("[data-actor-uuid]")?.dataset.actorUuid;
        if (domActorUuid) {
            try {
                const doc = fromUuidSync(domActorUuid);
                actor = doc?.actor ?? doc;
            } catch {}
        }
    }

    if (!actor && message.speaker?.token) {
        try {
            const scene = message.speaker.scene ? game.scenes.get(message.speaker.scene) : canvas.scene;
            const token = scene?.tokens?.get(message.speaker.token);
            if (token?.actor) actor = token.actor;
        } catch {}
    }

    if (!actor && message.speaker?.actor) {
        actor = game.actors.get(message.speaker.actor);
    }

    if (!actor) return;

    // 1. Inject Concentrating Items Pill Container
    const storedItems = message.flags?.[MODULE_ID]?.concentratingItems;
    const concentratingItems = Array.isArray(storedItems) && storedItems.length > 0
        ? storedItems
        : getConcentratingItems(actor);

    if (!html.querySelector(".nd5t-concentrating-pill-container") && concentratingItems.length > 0) {
        const pillContainer = document.createElement("div");
        pillContainer.className = "nd5t-concentrating-pill-container";

        for (const item of concentratingItems) {
            const pill = document.createElement("div");
            pill.className = "nd5t-concentrating-pill";
            if (item.uuid) {
                pill.dataset.action = "showDocument";
                pill.dataset.uuid = item.uuid;
            }

            const imgEl = document.createElement("img");
            imgEl.className = "nd5t-concentrating-icon gold-icon";
            imgEl.src = item.img || "icons/svg/aura.svg";
            imgEl.alt = item.name;

            const labelEl = document.createElement("span");
            labelEl.className = "nd5t-concentrating-label";
            const prefix = game.i18n.localize("ND5T.AutoRollConcentration.ConcentratingOn");
            labelEl.innerHTML = `${prefix} <strong>${foundry.utils.escapeHTML(item.name)}</strong>`;

            pill.appendChild(imgEl);
            pill.appendChild(labelEl);

            if (item.uuid) {
                pill.addEventListener("click", async (e) => {
                    e.stopPropagation();
                    const doc = await fromUuid(item.uuid);
                    doc?.sheet?.render(true);
                });
            }

            pillContainer.appendChild(pill);
        }

        if (isPromptCard) {
            // In a prompt / request card: insert directly before .card-buttons or inside .chat-card
            const requestCard = html.querySelector(".chat-card.request-card") || html.querySelector(".chat-card");
            const cardButtons = requestCard?.querySelector(".card-buttons") || html.querySelector(".card-buttons");
            if (cardButtons && cardButtons.parentNode) {
                cardButtons.parentNode.insertBefore(pillContainer, cardButtons);
            } else if (requestCard) {
                requestCard.prepend(pillContainer);
            } else {
                const cardTarget = html.querySelector(".card-content") || html.querySelector(".message-content") || html;
                cardTarget.prepend(pillContainer);
            }
        } else {
            // In a roll card: insert above the roll result
            const rollSection = html.querySelector(".chat-card + section.icon-row, .icon-row:has(button.dice-roll), button.dice-roll")
                ?.closest("section.icon-row, .dice-roll")
                ?? html.querySelector("button.dice-roll");

            if (rollSection && rollSection.parentNode) {
                rollSection.parentNode.insertBefore(pillContainer, rollSection);
            } else {
                const cardTarget = html.querySelector(".card-content") || html.querySelector(".message-content") || html;
                cardTarget.prepend(pillContainer);
            }
        }

        // Backfill flags if user can modify message and flags not yet saved
        if (message.canUserModify?.(game.user, "update") && !message.flags?.[MODULE_ID]?.concentratingItems) {
            message.update({
                [`flags.${MODULE_ID}.${isPromptCard ? "isConcentrationPrompt" : "isConcentrationSave"}`]: true,
                [`flags.${MODULE_ID}.actorUuid`]: actor.uuid,
                [`flags.${MODULE_ID}.concentratingItems`]: concentratingItems
            }).catch(() => {});
        }
    }

    // 2. Remove native DnD5e "Break" concentration button from save cards (so we don't have duplicate buttons)
    if (!isPromptCard) {
        // D&D 5e 6.0 renders it as `button.icon`, 6.1 as `button.labelled` (with a short text label)
        const nativeBreakBtn = html.querySelector("button:is(.icon, .labelled):is([data-action='breakConcentration'], [data-forward-action='breakConcentration'])");
        if (nativeBreakBtn) {
            const li = nativeBreakBtn.closest("li");
            const ul = li?.parentElement;
            const iconRow = ul?.closest(".icon-row");
            if (li) li.remove();
            else nativeBreakBtn.remove();
            if (ul && !ul.children.length && iconRow) iconRow.remove();
        }
    }

    // 3. Inject "End Concentration" Button (only into save roll cards, never prompt cards)
    if (isPromptCard || html.querySelector(".nd5t-end-concentration-btn")) return;

    const cardTarget = html.querySelector(".card-content") || html.querySelector(".message-content") || html;
    cardTarget.appendChild(createEndConcentrationButton(actor));
}

/**
 * An "End Concentration" button for a chat card. Its state follows the actor's live concentration on every client
 * (`_onConcentrationEffectChange`). Also used by Area Spell Automation (failed Sleet Storm saves).
 * @param {Actor} actor
 * @returns {HTMLButtonElement}
 */
export function createEndConcentrationButton(actor) {
    const canManage = actor.isOwner || game.user.isGM;

    // State follows the actor's live effects, not the stored badge items: those are a snapshot from when
    // the card was made and kept the button active after concentration had ended.
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nd5t-end-concentration-btn";
    button.dataset.actorUuid = actor.uuid;
    _setEndConcentrationButtonState(button, actor);

    button.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!canManage) return;

        button.disabled = true;
        button.dataset.busy = "true";
        button.innerHTML = `<i class="fa-solid fa-spinner fa-spin" inert></i> ${game.i18n.localize("ND5T.AutoRollConcentration.EndingConcentration")}`;

        try {
            if (typeof actor.endConcentration === "function") {
                await actor.endConcentration();
            } else {
                for (const effect of actor.effects) {
                    if (effect.statuses.has("concentrating")) {
                        await effect.delete();
                    }
                }
            }
        } catch (err) {
            console.error(`Nik's DnD5e Tweaks | Failed to end concentration for ${actor.name}:`, err);
        }
        delete button.dataset.busy;
        // Deferred like the effect hook, so the actor's concentration data is current.
        setTimeout(() => _setEndConcentrationButtonState(button, actor), 0);
    });

    return button;
}
