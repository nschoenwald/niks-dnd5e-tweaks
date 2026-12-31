/**
 * Feature: Death Bursts
 * Description: When a creature that explodes on death dies (mephits, magmins, the Balor…), the GM gets a whispered card
 *              with the creatures in the area. One click asks them for their saving throws.
 *
 * @introduced v14.178.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works (active GM's client)
 *  - Death: `dnd5e.damageActor` when Hit Points reach 0. Characters and important NPCs are only dying then, so they wait
 *    for the Dead condition (`createActiveEffect`), which also covers creatures marked Dead by hand. One card per
 *    death: remembered until the creature has Hit Points again or loses Dead.
 *  - Undead Fortitude and Death Ward hold a creature at 1 Hit Point, so nothing happens until it really drops.
 *  - Feature: identifier or English name, the item flag `deathBurst`, or a text saying that it explodes when it dies.
 *  - Area: the activity's template size (the 2014 monster features only have a range), measured from the creature's
 *    space at the moment it dies. Walls aren't checked: the GM unticks who has Total Cover. Hidden creatures start
 *    unticked, since the save card is public and names its targets.
 *  - Trigger: the feature's own save activity is used without consumption or template, with the ticked creatures as
 *    the card's targets, like Area Spell Automation does. With midi-qol, through its `completeActivityUse`.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { convertLength } from "../../utils/dnd5e-compat.js";
import { matchesItem } from "../../utils/item-match.js";
import { isMidiActive } from "../../utils/module-compat.js";
import { areTokensWithin } from "../../utils/token-distance.js";
import { isImportantNPC } from "./auto-status-zero-hp.js";
import { registerRecognition, recognizeItem } from "../../utils/automation-registry.js";

const FLAG = "deathBurst";
const KNOWN = {
    identifiers: ["death-burst", "death-throes", "death-curse", "fireball-fungus"],
    names: /^(death burst|death throes)\b/i
};
/** "explodes when it dies", "When the mephit dies, it explodes" */
const TEXT = /\bexplodes? when (it|the [\w' -]{1,40}) dies\b|\bwhen (it|the [\w' -]{1,40}) dies, (it|the [\w' -]{1,40}) explodes\b/i;
const DEFAULT_RADIUS = 5;

/** Creatures (actor uuids) whose death was already offered. */
const _offered = new Set();

/** Cards (message ids) being resolved on this client; a card can be on screen twice (chat log and pop-out). */
const _resolving = new Set();

// ── Recognition ───────────────────────────────────────────────────────

/**
 * Whether an item is a feature that goes off when its owner dies.
 * @param {Item5e|null|undefined} item
 * @returns {boolean}
 */
export function isDeathBurst(item) {
    if (item?.type !== "feat") return false;
    if (item.getFlag?.(MODULE_ID, FLAG) || matchesItem(item, KNOWN)) return true;
    // Enrichers ("The [[lookup @name lowercase]]{monster} explodes…") are read as a plain word
    const text = String(item.system?.description?.value ?? "")
        .replace(/\[\[lookup [^\]]*\]\](\{[^}]*\})?/g, "creature").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    return TEXT.test(text);
}

/**
 * The activity a death burst uses: its save, else one that rolls damage.
 * @param {Item5e} item
 * @returns {Activity|null}
 */
function _burstActivity(item) {
    const activities = Array.from(item.system.activities ?? []);
    return activities.find(a => a.type === "save") ?? activities.find(a => a.type === "damage") ?? null;
}

/**
 * Radius of the explosion in feet.
 * @param {Activity} activity
 * @returns {number}
 */
function _radius(activity) {
    const template = activity.target?.template;
    const [size, units] = (Number(template?.size) > 0)
        ? [Number(template.size), template.units]
        : [Number(activity.range?.value), activity.range?.units];
    if (!(size > 0)) return DEFAULT_RADIUS;
    if (!units || (units === "ft") || !(units in CONFIG.DND5E.movementUnits)) return size;
    return convertLength(size, units, "ft") ?? size;
}

/**
 * The creatures in the area of a dying creature on the viewed scene.
 * @param {Token|null} token
 * @param {number} radius  Feet.
 * @returns {{uuid: string, name: string, img: string, hidden: boolean}[]}
 */
function _creaturesInArea(token, radius) {
    if (!token) return [];
    return canvas.tokens.placeables.filter(t => {
        const actor = t.actor;
        if ((t === token) || !["character", "npc"].includes(actor?.type) || actor.statuses.has("dead")) return false;
        const hp = actor.system.attributes.hp;
        if ((actor.type === "npc") && (hp.max > 0) && (hp.value <= 0) && !isImportantNPC(actor)) return false;
        return areTokensWithin(token, t, radius);
    }).map(t => ({
        uuid: t.document.uuid,
        name: t.document.name,
        img: t.document.texture?.src ?? "icons/svg/mystery-man.svg",
        hidden: t.document.hidden
    }));
}

// ── Card ──────────────────────────────────────────────────────────────

/**
 * Offer the bursts of a creature that died.
 * @param {Actor5e} actor
 */
async function _offer(actor) {
    if (_offered.has(actor.uuid)) return;
    const bursts = actor.items.filter(isDeathBurst).map(item => ({ item, activity: _burstActivity(item) }))
        .filter(b => b.activity);
    if (!bursts.length) return;
    _offered.add(actor.uuid);

    const token = (canvas?.ready ? (actor.token?.object ?? actor.getActiveTokens()[0]) : null) ?? null;
    for (const { item, activity } of bursts) {
        const radius = _radius(activity);
        const card = {
            activity: activity.uuid,
            name: token?.document.name ?? actor.name,
            feature: item.name,
            radius,
            onScene: Boolean(token),
            targets: _creaturesInArea(token, radius),
            state: "pending"
        };
        debug(`Death Bursts | ${card.name}: ${item.name}, ${radius} ft, ${card.targets.length} creature(s)`);
        await ChatMessage.create({
            content: _content(card),
            speaker: ChatMessage.getSpeaker({ actor, token: token?.document }),
            whisper: game.users.filter(u => u.isGM).map(u => u.id),
            flags: { [MODULE_ID]: { [FLAG]: card } }
        });
    }
}

/**
 * The card's HTML (styles shared with the prompt of Area Spell Automation).
 * @param {object} card
 * @returns {string}
 */
function _content(card) {
    const esc = foundry.utils.escapeHTML;
    const open = card.state === "pending";
    const data = { name: card.name, feature: card.feature, radius: card.radius, user: card.user ?? "" };
    const text = (key) => esc(game.i18n.format(`ND5T.DeathBurst.${key}`, data));
    const rows = card.targets.map(t => {
        const checked = open ? !t.hidden : card.affected.includes(t.uuid);
        return `<li class="nd5t-emanation-target"><label>
            <input type="checkbox" data-token-uuid="${esc(t.uuid)}"${checked ? " checked" : ""}${open ? "" : " disabled"}>
            <img src="${esc(t.img)}" alt="">
            <span class="nd5t-emanation-name">${esc(t.name)}</span>
            ${t.hidden ? `<span class="nd5t-emanation-reason">${text("Hidden")}</span>` : ""}
        </label></li>`;
    }).join("");
    const list = rows ? `<ul class="nd5t-emanation-targets">${rows}</ul>`
        : `<p>${text(card.onScene ? "NoCreatures" : "NotOnScene")}</p>`;
    const footer = open
        ? `<div class="card-buttons nd5t-emanation-buttons">
            <button type="button" data-action="nd5t-death-burst"><i class="fa-solid fa-burst" inert></i> ${text("Trigger")}</button>
            <button type="button" data-action="nd5t-death-burst-skip"><i class="fa-solid fa-xmark" inert></i> ${text("Skip")}</button>
        </div>`
        : `<p class="nd5t-emanation-status">${text(card.state === "triggered" ? "Triggered" : "Skipped")}</p>`;
    return `<div class="dnd5e chat-card nd5t-emanation-prompt nd5t-death-burst">
        <div class="card-content"><p>${text("Prompt")}</p>${list}</div>${footer}</div>`;
}

/**
 * renderChatMessageHTML: the card's buttons.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
function _onRenderChatMessage(message, html) {
    if (message.getFlag(MODULE_ID, FLAG)?.state !== "pending") return;
    const buttons = html.querySelectorAll(".nd5t-death-burst .nd5t-emanation-buttons button");
    for (const button of buttons) {
        button.disabled = !game.user.isGM;
        button.addEventListener("click", async event => {
            event.preventDefault();
            event.stopPropagation();
            buttons.forEach(b => b.disabled = true);
            const trigger = button.dataset.action === "nd5t-death-burst";
            const affected = trigger
                ? Array.from(html.querySelectorAll(".nd5t-emanation-target input:checked"), i => i.dataset.tokenUuid) : [];
            try {
                await _resolve(message, trigger, affected);
            } catch (err) {
                console.error(`${MODULE_ID} | Death Bursts failed`, err);
            }
            // Still open (the feature is gone, or an error): let the GM try again or skip
            if (message.getFlag(MODULE_ID, FLAG)?.state === "pending") buttons.forEach(b => b.disabled = false);
        });
    }
}

/**
 * Close the card and, unless it was skipped, use the feature.
 * @param {ChatMessage} message
 * @param {boolean} trigger
 * @param {string[]} affected  Token uuids.
 */
async function _resolve(message, trigger, affected) {
    const card = message.getFlag(MODULE_ID, FLAG);
    if ((card?.state !== "pending") || _resolving.has(message.id)) return;
    _resolving.add(message.id);
    let activity = null;
    try {
        activity = trigger ? await fromUuid(card.activity) : null;
        if (trigger && !activity) {
            ui.notifications.warn("ND5T.DeathBurst.Gone", { format: { name: card.name } });
            return;
        }
        const resolved = { ...card, state: trigger ? "triggered" : "skipped", affected, user: game.user.name };
        await message.update({ content: _content(resolved), [`flags.${MODULE_ID}.${FLAG}`]: resolved });
    } finally {
        _resolving.delete(message.id);
    }
    if (activity) await _use(activity, affected);
}

/**
 * Use a burst's activity against the given creatures.
 * @param {Activity} activity
 * @param {string[]} targetUuids
 */
async function _use(activity, targetUuids) {
    const usage = { consume: false, concentration: { begin: false }, create: { measuredTemplate: false } };
    const tokens = targetUuids.map(uuid => fromUuidSync(uuid, { strict: false })).filter(t => t?.actor);
    const message = {
        // Public: the targets' players roll their saves from this card
        rollMode: "public",
        data: { system: { targets: dnd5e.dataModels.chatMessage.fields.TargetsField.getDescriptors(tokens) } }
    };
    if (isMidiActive() && globalThis.MidiQOL?.completeActivityUse) {
        usage.midiOptions = {
            targetUuids: tokens.map(t => t.uuid),
            ignoreUserTargets: true,
            workflowOptions: { allowIncapacitated: true, targetConfirmation: "none" }
        };
        await globalThis.MidiQOL.completeActivityUse(activity, usage, { configure: false }, message);
        return;
    }
    if (activity.type !== "damage") {
        await activity.use(usage, { configure: false }, message);
        return;
    }
    // dnd5e's own roll after a damage activity would take the user's targets
    usage.subsequentActions = false;
    const results = await activity.use(usage, { configure: false }, message);
    if (!results?.message) return;
    await activity.rollDamage({}, {}, { data: { system: { origin: results.message.id, targets: message.data.system.targets } } });
}

// ── Deaths ────────────────────────────────────────────────────────────

/**
 * Offer the bursts of a creature on the active GM's client.
 * @param {Actor5e} actor
 */
function _onDeath(actor) {
    if (!game.user.isActiveGM || !getSetting("enableDeathBursts") || !actor?.items) return;
    _offer(actor).catch(err => console.error(`${MODULE_ID} | Death Bursts failed`, err));
}

/**
 * dnd5e.damageActor: a creature dropped to 0 Hit Points.
 * @param {Actor5e} actor
 * @param {{hp: number}} changes
 */
function _onDamageActor(actor, changes) {
    const hp = actor.system?.attributes?.hp;
    if (!hp || (hp.value > 0) || !(changes.hp < 0)) return;
    if ((actor.type === "character") || isImportantNPC(actor)) return;
    _onDeath(actor);
}

/**
 * The actor of a Dead condition, or null for other effects.
 * @param {ActiveEffect} effect
 * @returns {Actor5e|null}
 */
function _deadActor(effect) {
    if (!effect.statuses?.has("dead")) return null;
    const parent = effect.parent;
    if (parent instanceof Actor) return parent;
    // Unlinked tokens
    return (parent?.documentName === "ActorDelta") ? (parent.syntheticActor ?? parent.parent?.actor ?? null) : null;
}

/** Initialize Death Bursts (setup hook). */
export function initDeathBursts() {
    Hooks.on("dnd5e.damageActor", _onDamageActor);
    Hooks.on("createActiveEffect", effect => {
        const actor = _deadActor(effect);
        if (actor && !effect.disabled) _onDeath(actor);
    });
    Hooks.on("deleteActiveEffect", effect => {
        const actor = _deadActor(effect);
        if (actor?.system?.attributes?.hp?.value > 0) _offered.delete(actor.uuid);
    });
    Hooks.on("updateActor", actor => {
        if (_offered.size && (actor.system?.attributes?.hp?.value > 0) && !actor.statuses.has("dead")) _offered.delete(actor.uuid);
    });
    Hooks.on("renderChatMessageHTML", _onRenderChatMessage);
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableDeathBursts", item => (((item instanceof Item) && isDeathBurst(item))
    ? (recognizeItem(item, KNOWN) ?? { by: "text" }) : null), { key: "deathBurst" });
