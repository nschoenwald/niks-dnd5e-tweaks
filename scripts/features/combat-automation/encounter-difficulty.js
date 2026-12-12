/**
 * Feature: Encounter Difficulty
 * Description: Shows the GM the difficulty of the encounter in the combat tracker, by the XP budget of the 2024
 * Dungeon Master's Guide.
 *
 * Budget: `CONFIG.DND5E.ENCOUNTER_DIFFICULTY` (XP per character for Low / Moderate / High, by level), added up over the
 * player characters in the combat by each one's own level (the rules use the party's level; the sum is the same for a
 * party of one level and fair for a mixed one). Without characters in the combat the world's primary party is used.
 * Spent: the XP of the hostile NPCs, without any multiplier for their number (the 2024 rules have none). dnd5e already
 * includes the higher XP of a creature in its lair. Defeated creatures stay counted, summoned ones don't.
 *
 * Each budget is the most XP an encounter of that difficulty may cost, as in dnd5e's own `EncounterData#getDifficulty`,
 * which has no step above High.
 *
 * @introduced v14.166.0
 */
import { getSetting, debug } from "../../context.js";
import { isSummonedToken } from "../../core-integration.js";

/** Creatures per character above which the 2024 rules advise caution. */
const MANY_CREATURES = 2;

/**
 * The player characters the budget is for.
 * @param {Combat} combat
 * @returns {{ characters: Actor[], fromParty: boolean }}
 */
function getCharacters(combat) {
    const inCombat = new Set(combat.combatants.map(c => c.actor).filter(a => a?.type === "character"));
    if (inCombat.size) return { characters: [...inCombat], fromParty: false };
    return { characters: Array.from(game.actors.party?.system.playerCharacters ?? []), fromParty: true };
}

/**
 * The hostile creatures and their XP.
 * @param {Combat} combat
 * @returns {{ name: string, xp: number }[]}
 */
function getEnemies(combat) {
    const enemies = [];
    for (const { actor, token } of combat.combatants) {
        if ((actor?.type !== "npc") || (token?.disposition !== CONST.TOKEN_DISPOSITIONS.HOSTILE)) continue;
        if (isSummonedToken(token)) continue;
        enemies.push({ name: actor.name, xp: actor.system.details.xp?.value ?? 0 });
    }
    return enemies;
}

/**
 * @param {Combat} combat
 * @returns {object|null} Null when there is nothing to compare.
 */
function getDifficulty(combat) {
    const enemies = getEnemies(combat);
    if (!enemies.length) return null;
    const { characters, fromParty } = getCharacters(combat);
    const table = CONFIG.DND5E.ENCOUNTER_DIFFICULTY;
    const budget = [0, 0, 0];
    for (const actor of characters) {
        const level = Math.clamp(actor.system.details.level ?? 0, 0, table.length - 1);
        table[level].forEach((xp, i) => budget[i] += xp);
    }
    const [low, moderate, high] = budget;
    if (!high) return null;
    const xp = enemies.reduce((sum, enemy) => sum + enemy.xp, 0);
    let difficulty = "beyond";
    if (xp <= low) difficulty = "low";
    else if (xp <= moderate) difficulty = "moderate";
    else if (xp <= high) difficulty = "high";
    return { difficulty, xp, low, moderate, high, enemies, characters, fromParty };
}

/** @param {string} key  @param {object} [data]  @returns {string} */
const loc = (key, data) => game.i18n.format(`ND5T.EncounterDifficulty.${key}`, data ?? {});

/**
 * @param {string} difficulty
 * @returns {string}
 */
function labelOf(difficulty) {
    return (difficulty === "beyond") ? loc("Beyond") : game.i18n.localize(`DND5E.ENCOUNTER.Difficulty.${difficulty}`);
}

/**
 * Tooltip: the budgets, the creatures and the characters.
 * @param {object} data
 * @param {(n: number) => string} format
 * @returns {string} HTML
 */
function buildTooltip(data, format) {
    const esc = foundry.utils.escapeHTML;
    const xpText = value => game.i18n.format("DND5E.ExperiencePoints.Format", { value: format(value) });

    const grouped = new Map();
    for (const { name, xp } of data.enemies) {
        const key = `${name}|${xp}`;
        const entry = grouped.get(key);
        if (entry) entry.count++;
        else grouped.set(key, { name, xp, count: 1 });
    }
    const creatures = Array.from(grouped.values()).sort((a, b) => (b.xp * b.count) - (a.xp * a.count));
    const levels = data.characters.map(a => `${esc(a.name)} (${a.system.details.level ?? 0})`).join(", ");

    const rows = [
        ["low", data.low], ["moderate", data.moderate], ["high", data.high]
    ].map(([key, value]) => `<li><span>${labelOf(key)}</span><span>≤ ${xpText(value)}</span></li>`);
    const creatureRows = creatures.map(({ name, xp, count }) =>
        `<li><span>${(count > 1) ? `${count} × ` : ""}${esc(name)}</span><span>${xpText(xp * count)}</span></li>`);
    const many = data.enemies.length > (data.characters.length * MANY_CREATURES);

    return `<div class="nd5t-encounter-difficulty-tooltip">
        <strong>${loc("Budget")}</strong><ul>${rows.join("")}</ul>
        <strong>${loc("Creatures")}</strong><ul>${creatureRows.join("")}</ul>
        <strong>${loc(data.fromParty ? "Party" : "Characters")}</strong><p>${levels}</p>
        ${many ? `<p><i class="fa-solid fa-triangle-exclamation" inert></i> ${loc("ManyCreatures")}</p>` : ""}
    </div>`;
}

/**
 * @param {CombatTracker} app
 * @param {HTMLElement} element
 */
function onRenderCombatTracker(app, element) {
    element.querySelector(".nd5t-encounter-difficulty")?.remove();
    if (!game.user.isGM || !getSetting("enableEncounterDifficulty") || !app.viewed) return;
    const header = element.querySelector(".combat-tracker-header");
    const data = header ? getDifficulty(app.viewed) : null;
    if (!data) return;

    const format = new Intl.NumberFormat(game.i18n.lang).format;
    const percent = value => `${Math.min((value / data.high) * 100, 100)}%`;
    const row = document.createElement("div");
    row.className = "nd5t-encounter-difficulty";
    row.dataset.difficulty = data.difficulty;
    row.dataset.tooltipHtml = buildTooltip(data, format);
    row.dataset.tooltipDirection = "LEFT";
    row.innerHTML = `
        <div class="nd5t-encounter-difficulty-text">
            <span class="nd5t-encounter-difficulty-label"></span>
            <span class="nd5t-encounter-difficulty-xp"></span>
        </div>
        <div class="nd5t-encounter-difficulty-bar" inert>
            <div class="nd5t-encounter-difficulty-fill"></div>
            <div class="nd5t-encounter-difficulty-stop"></div>
            <div class="nd5t-encounter-difficulty-stop"></div>
        </div>`;
    row.querySelector(".nd5t-encounter-difficulty-label").textContent = labelOf(data.difficulty);
    row.querySelector(".nd5t-encounter-difficulty-xp").textContent = `${format(data.xp)} / ${
        game.i18n.format("DND5E.ExperiencePoints.Format", { value: format(data.high) })}`;
    row.querySelector(".nd5t-encounter-difficulty-fill").style.width = percent(data.xp);
    const [lowStop, moderateStop] = row.querySelectorAll(".nd5t-encounter-difficulty-stop");
    lowStop.style.left = percent(data.low);
    moderateStop.style.left = percent(data.moderate);
    header.append(row);
}

/** Called when the setting changes. */
export function refreshEncounterDifficulty() {
    ui.combat?.render();
}

/** Called once during "setup". */
export function initEncounterDifficulty() {
    Hooks.on("renderCombatTracker", onRenderCombatTracker);
    debug("Encounter Difficulty | Initialized");
}
