/**
 * Feature: Initiative Recovery
 * Description: Features that give back uses when their owner rolls Initiative do so: Superior Inspiration, Perfect
 *              Self / Perfect Focus, Ever-Ready Shot and Soul Shatter automatically; Persistent Rage and Uncanny
 *              Metabolism (once per Long Rest) after asking the owner.
 *
 * @introduced v14.145.0
 *
 * When: a combatant's initiative is set to a number (`updateCombatant` / `createCombatant`, so rolls from the
 * sheet, the combat tracker, Roll All / Roll NPCs and Auto-Roll Initiative all count, and so does a reroll). It runs
 * on one client: the first connected player who owns the creature, else the active GM.
 *
 * Automatic (identifier → resource item identifier):
 *  - `superior-inspiration` → `bardic-inspiration`: 2024 rules: regain uses until there are 2; 2014 rules
 *    (`system.source.rules`): regain 1 when none are left.
 *  - `perfect-focus` (Perfect Self 2014 / Perfect Focus 2024) → `monks-focus`: 2024: up to 4 Focus Points when 3 or
 *    fewer are left, unless Uncanny Metabolism is used on the same roll; 2014: 4 Ki Points when none are left.
 *  - `ever-ready-shot` (Arcana Unleashed) → `arcane-shot`: 1 use, when one is spent.
 *  - `soul-shatter` (World of Warcraft) → `soul-fragments`: 1 when none are left.
 * Asked (only when something is spent and the feature has a use left), then its own activity is used (so
 * consumption, healing and the chat card are dnd5e's): `persistent-rage` (2024; rage uses spent) and
 * `uncanny-metabolism` (Focus Points spent or Hit Points missing). Without an activity, the uses are set directly.
 *
 * A short card whispered to the creature's owners lists what was regained.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";

/** Items being processed, so a quick reroll doesn't ask twice. */
const _busy = new Set();

/**
 * The first connected player owner of an actor, else the active GM.
 * @param {Actor5e} actor
 * @returns {User|null}
 */
function _responsibleUser(actor) {
    const players = game.users.filter(u => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"))
        .sort((a, b) => a.id.localeCompare(b.id));
    return players[0] ?? game.users.activeGM ?? null;
}

/**
 * An actor's item by identifier.
 * @param {Actor5e} actor
 * @param {string} identifier
 * @returns {Item5e|null}
 */
function _item(actor, identifier) {
    return actor.items.find(i => i.system?.identifier === identifier) ?? null;
}

/**
 * Uses of an item.
 * @param {Item5e|null} item
 * @returns {{value: number, max: number, spent: number}|null}
 */
function _uses(item) {
    const uses = item?.system?.uses;
    const max = Number(uses?.max);
    if (!uses || !Number.isFinite(max) || (max <= 0)) return null;
    const spent = Number(uses.spent) || 0;
    return { max, spent, value: Math.max(0, max - spent) };
}

/**
 * Regain uses on a resource item up to a target value.
 * @param {Item5e} item
 * @param {number} target  Value to reach (capped at the maximum).
 * @returns {Promise<number>} Uses regained.
 */
async function _regainUntil(item, target) {
    const uses = _uses(item);
    if (!uses) return 0;
    const value = Math.min(uses.max, target);
    if (value <= uses.value) return 0;
    await item.update({ "system.uses.spent": uses.max - value });
    return value - uses.value;
}

/**
 * Ask whether to use an optional feature.
 * @param {Actor5e} actor
 * @param {Item5e} feature
 * @returns {Promise<boolean>}
 */
async function _ask(actor, feature) {
    const { DialogV2 } = foundry.applications.api;
    const content = `<p>${foundry.utils.escapeHTML(game.i18n.format("ND5T.InitiativeRecovery.Ask",
        { actor: actor.name, feature: feature.name }))}</p>`;
    try {
        return Boolean(await DialogV2.confirm({ window: { title: feature.name }, content, rejectClose: false }));
    } catch {
        return false;
    }
}

/**
 * Use an optional feature: its first activity without the usage dialog, else set the uses directly.
 * @param {Item5e} feature
 * @param {Function} fallback  Called when the feature has no activity.
 */
async function _useFeature(feature, fallback) {
    const activity = feature.system.activities?.contents?.[0];
    if (activity) {
        await activity.use({}, { configure: false }, {});
        return;
    }
    await fallback();
    const uses = _uses(feature);
    if (uses) await feature.update({ "system.uses.spent": uses.spent + 1 });
}

/**
 * Whisper what was regained to the creature's owners.
 * @param {Actor5e} actor
 * @param {string[]} lines
 */
async function _report(actor, lines) {
    if (!lines.length) return;
    const owners = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
    const esc = s => foundry.utils.escapeHTML(String(s));
    await ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor }),
        whisper: owners,
        content: `<div class="dnd5e chat-card nd5t-initiative-recovery"><header class="card-header"><h3>${
            esc(game.i18n.localize("ND5T.InitiativeRecovery.Title"))}</h3></header><ul>${
            lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>`
    });
}

/**
 * Apply every initiative recovery of an actor.
 * @param {Actor5e} actor
 */
async function _recover(actor) {
    const lines = [];
    const regained = (feature, resource, n) => {
        if (n > 0) lines.push(game.i18n.format("ND5T.InitiativeRecovery.Regained", { feature: feature.name, resource: resource.name, n }));
    };
    const is2014 = item => item.system?.source?.rules === "2014";

    // Uncanny Metabolism first: Perfect Focus doesn't apply when it is used
    let usedMetabolism = false;
    const metabolism = _item(actor, "uncanny-metabolism");
    const focus = _item(actor, "monks-focus");
    if (metabolism && (_uses(metabolism)?.value > 0)) {
        const hp = actor.system.attributes?.hp;
        const focusSpent = (_uses(focus)?.spent ?? 0) > 0;
        const hurt = hp && (hp.value < (hp.effectiveMax ?? hp.max));
        if ((focusSpent || hurt) && await _ask(actor, metabolism)) {
            await _useFeature(metabolism, async () => { if (focus) await _regainUntil(focus, Infinity); });
            usedMetabolism = true;
        }
    }

    const persistent = _item(actor, "persistent-rage");
    const rage = _item(actor, "rage");
    if (persistent && !is2014(persistent) && rage && (_uses(persistent)?.value > 0) && (_uses(rage)?.spent > 0)
        && await _ask(actor, persistent)) {
        await _useFeature(persistent, () => _regainUntil(rage, Infinity));
    }

    const inspiration = _item(actor, "superior-inspiration");
    const bardic = _item(actor, "bardic-inspiration");
    if (inspiration && bardic) {
        const uses = _uses(bardic);
        if (uses) {
            if (is2014(inspiration)) regained(inspiration, bardic, uses.value === 0 ? await _regainUntil(bardic, 1) : 0);
            else regained(inspiration, bardic, await _regainUntil(bardic, 2));
        }
    }

    const perfect = _item(actor, "perfect-focus");
    if (perfect && focus && !usedMetabolism) {
        const uses = _uses(focus);
        if (uses) {
            if (is2014(perfect)) regained(perfect, focus, uses.value === 0 ? await _regainUntil(focus, 4) : 0);
            else if (uses.value <= 3) regained(perfect, focus, await _regainUntil(focus, 4));
        }
    }

    const everReady = _item(actor, "ever-ready-shot");
    const arcaneShot = _item(actor, "arcane-shot");
    if (everReady && arcaneShot) {
        const uses = _uses(arcaneShot);
        if (uses?.spent > 0) regained(everReady, arcaneShot, await _regainUntil(arcaneShot, uses.value + 1));
    }

    const soulShatter = _item(actor, "soul-shatter");
    const fragments = _item(actor, "soul-fragments");
    if (soulShatter && fragments && (_uses(fragments)?.value === 0)) {
        regained(soulShatter, fragments, await _regainUntil(fragments, 1));
    }

    await _report(actor, lines);
}

/**
 * A combatant got an initiative value: recover on the responsible client.
 * @param {Combatant} combatant
 */
function _onInitiative(combatant) {
    if (!getSetting("enableInitiativeRecovery")) return;
    const actor = combatant.actor;
    if (!actor || !Number.isFinite(combatant.initiative)) return;
    if (_responsibleUser(actor) !== game.user) return;
    if (_busy.has(actor.uuid)) return;
    _busy.add(actor.uuid);
    debug(`Initiative Recovery | ${actor.name} rolled initiative`);
    _recover(actor)
        .catch(err => console.error(`${MODULE_ID} | Initiative Recovery failed`, err))
        .finally(() => _busy.delete(actor.uuid));
}

/**
 * Initialize Initiative Recovery. Called once during the "setup" phase from main.js.
 */
export function initInitiativeRecovery() {
    Hooks.on("updateCombatant", (combatant, changes) => {
        if (("initiative" in changes) && (changes.initiative !== null)) _onInitiative(combatant);
    });
    Hooks.on("createCombatant", combatant => {
        if (combatant.initiative !== null) _onInitiative(combatant);
    });
}
