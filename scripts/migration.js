/**
 * One-time data migrations
 * ------------------------
 * Run once per world by the active GM, in the "ready" hook. Each step runs when the stored `migrationVersion` is
 * below its number. A failing step is reported and stops the run without raising the version, so it is retried at
 * the next start; later steps wait for it.
 *
 * @introduced v14.147.0 (moved out of main.js; the steps themselves date from earlier versions)
 */
import { MODULE_ID, log } from "./context.js";
import { TEMPLATE_EXCEPTIONS_SNAPSHOT } from "./features/combat-automation/remove-instantaneous-templates.js";

/** @type {{version: number, label: string, run: () => Promise<void>}[]} In version order. */
const STEPS = [
    {
        version: 1,
        label: "remove stale originalRotation flags from tokens",
        run: async () => {
            for (const scene of game.scenes) {
                const updates = [];
                for (const token of scene.tokens) {
                    if (token.getFlag(MODULE_ID, "originalRotation") !== undefined) {
                        updates.push({ _id: token.id, [`flags.${MODULE_ID}.originalRotation`]: _del });
                    }
                }
                if (updates.length) {
                    await scene.updateEmbeddedDocuments("Token", updates);
                    log(`  Cleared flags from ${updates.length} token(s) in scene "${scene.name}"`);
                }
            }
        }
    },
    {
        version: 2,
        label: "migrate legacy boolean enableAutoRollInitiative & autoRollInitiativeFastForward",
        run: async () => {
            // Only worlds that stored a legacy value need migrating. On a fresh world the legacy settings
            // return their defaults, which would overwrite the new settings' own defaults.
            const worldStorage = game.settings.storage.get("world");
            const hasLegacy = ["enableAutoRollInitiative", "autoRollInitiativeFastForward"]
                .some(key => worldStorage.getSetting(`${MODULE_ID}.${key}`));
            if (!hasLegacy) log("  No legacy initiative settings stored, keeping defaults.");
            else {
                try {
                    const oldEnable = game.settings.get(MODULE_ID, "enableAutoRollInitiative");
                    const oldFastForward = game.settings.get(MODULE_ID, "autoRollInitiativeFastForward");

                    let newPrompt = "all";
                    let newAutoRoll = "none";

                    if (oldEnable === false) {
                        newPrompt = "none";
                    } else if (oldFastForward === "all") {
                        newAutoRoll = "all";
                        newPrompt = "none";
                    } else if (oldFastForward === "npcsOnly" || oldFastForward === "npcs") {
                        newAutoRoll = "npcs";
                        newPrompt = "players";
                    } else if (oldFastForward === "playersOnly" || oldFastForward === "players") {
                        newAutoRoll = "players";
                        newPrompt = "npcs";
                    }

                    await game.settings.set(MODULE_ID, "promptForInitiative", newPrompt);
                    await game.settings.set(MODULE_ID, "autoRollInitiative", newAutoRoll);
                    log(`  Migrated initiative settings: promptForInitiative="${newPrompt}", autoRollInitiative="${newAutoRoll}"`);
                } catch (err) {
                    log("  Could not read legacy initiative settings, using defaults.", err);
                }
            }
        }
    },
    {
        version: 3,
        label: "add Moonbeam, Cloudkill and Doomtide to a stored Area Spells list",
        run: async () => {
            // Worlds that never saved the list use the new default already
            const worldStorage = game.settings.storage.get("world");
            if (worldStorage.getSetting(`${MODULE_ID}.damageEmanationSpells`)) {
                const current = String(game.settings.get(MODULE_ID, "damageEmanationSpells") ?? "")
                    .split(",").map(s => s.trim()).filter(Boolean);
                const known = new Set(current.map(s => s.slugify({ strict: true })));
                const added = ["cloudkill", "doomtide", "moonbeam"].filter(id => !known.has(id));
                if (added.length) {
                    const merged = [...current, ...added].sort((a, b) => a.localeCompare(b)).join(", ");
                    await game.settings.set(MODULE_ID, "damageEmanationSpells", merged);
                    log(`  Added ${added.join(", ")} to the Area Spells list.`);
                }
            }
        }
    },
    {
        version: 4,
        label: "add the snapshot-area spells (Faerie Fire, Slow…) to a stored Template Exceptions list",
        run: async () => {
            // Worlds that never saved the list use the new default already
            const worldStorage = game.settings.storage.get("world");
            if (worldStorage.getSetting(`${MODULE_ID}.removeInstantaneousTemplatesKeep`)) {
                const current = String(game.settings.get(MODULE_ID, "removeInstantaneousTemplatesKeep") ?? "")
                    .split(",").map(s => s.trim()).filter(Boolean);
                const nameOf = entry => entry.split("=")[0].trim().slugify({ strict: true });
                const known = new Set(current.map(nameOf));
                const added = TEMPLATE_EXCEPTIONS_SNAPSHOT.filter(entry => !known.has(nameOf(entry)));
                if (added.length) {
                    const merged = [...current, ...added].sort((a, b) => a.localeCompare(b)).join(", ");
                    await game.settings.set(MODULE_ID, "removeInstantaneousTemplatesKeep", merged);
                    log(`  Added ${added.length} spell(s) to the Template Exceptions list.`);
                }
            }
        }
    }
];

/**
 * Run the migrations this world hasn't had yet. Never throws.
 */
export async function runMigrations() {
    let current = game.settings.get(MODULE_ID, "migrationVersion");
    for (const step of STEPS) {
        if (current >= step.version) continue;
        log(`Running migration ${step.version}: ${step.label}`);
        try {
            await step.run();
            await game.settings.set(MODULE_ID, "migrationVersion", step.version);
            current = step.version;
            log(`Migration ${step.version} complete.`);
        } catch (err) {
            console.error(`${MODULE_ID} | Migration ${step.version} failed; it runs again at the next start.`, err);
            ui.notifications.error("ND5T.MigrationFailed", { localize: true });
            return;
        }
    }
}
