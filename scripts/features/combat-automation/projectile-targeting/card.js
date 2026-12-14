/**
 * Projectile Targeting: the usage card's summary row ("Orc ✔ · Orc ✘ · Goblin ✔", "Goblin ×2", a leaping orb's
 * "Leaps 1 / 2 · Orc ✔ → Goblin ✘") and its Continue button, shown to the caster when the picking was stopped before
 * every projectile was used. For an orb it shows whenever it can leap, also when a reroll made the match.
 */
import { isActive } from "./state.js";
import { isRunning, prepare, progressOf, runSession } from "./session.js";
import { nextStep } from "./leap.js";
import { nounLabels, PROJECTILE_SPELLS } from "./config.js";

/**
 * dnd5e.renderChatMessage: add the summary to usage cards with stored progress.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
export function onRenderChatMessage(message, html) {
    const progress = progressOf(message);
    if (!progress || !html) return;
    html.querySelector(".nd5t-projectile-summary")?.remove();
    const spec = PROJECTILE_SPELLS.find(s => s.noun === progress.noun) ?? { noun: progress.noun };
    const noun = nounLabels(spec);
    const shots = Array.isArray(progress.shots) ? progress.shots : [];

    const row = document.createElement("div");
    row.className = "nd5t-projectile-summary";
    const label = document.createElement("span");
    label.className = "nd5t-projectile-label";
    const used = (progress.kind === "darts") ? shots.reduce((sum, s) => sum + (s.darts ?? 1), 0) : shots.length;
    label.textContent = progress.leap
        ? game.i18n.format("ND5T.ProjectileTargeting.SummaryLeaps", { used: Math.max(0, used - 1), count: progress.count - 1 })
        : game.i18n.format("ND5T.ProjectileTargeting.Summary", {
            used, count: progress.count, noun: progress.count === 1 ? noun.one : noun.other
        });
    row.append(label);

    const list = document.createElement("span");
    list.className = "nd5t-projectile-shots";
    for (const [index, shot] of shots.entries()) {
        if (progress.leap && index) {
            const arrow = document.createElement("i");
            arrow.className = "fa-solid fa-arrow-right nd5t-projectile-leap";
            arrow.inert = true;
            list.append(arrow);
        }
        const pill = document.createElement("span");
        pill.className = `nd5t-projectile-shot ${shot.result ?? ""}`;
        const icon = { hit: "fa-check", miss: "fa-xmark", dart: "fa-bolt", untargeted: "fa-dice-d20" }[shot.result] ?? "fa-circle";
        pill.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
        if (!shot.token) pill.classList.add("untargeted");
        const name = shot.token ? shot.name : game.i18n.localize("ND5T.ProjectileTargeting.NoTarget");
        pill.append(document.createTextNode(` ${name}${(shot.darts > 1) ? ` ×${shot.darts}` : ""}`));
        list.append(pill);
    }
    row.append(list);

    const remaining = progress.count - used;
    // "running" without a session on this client: the caster reloaded or left the scene mid-way
    const step = progress.leap ? nextStep(message, shots, progress.count) : null;
    const open = progress.leap ? Boolean(step)
        : (["stopped", "cancelled", "running"].includes(progress.status) && (remaining > 0));
    const canContinue = open && message.isAuthor && isActive() && !isRunning(message);
    if (canContinue) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nd5t-projectile-continue";
        button.innerHTML = `<i class="fa-solid fa-crosshairs" inert></i> `;
        const text = (step === "throw") ? game.i18n.localize("ND5T.ProjectileTargeting.ContinueOrb")
            : (step === "leap") ? game.i18n.format("ND5T.ProjectileTargeting.ContinueLeap", { count: remaining })
                : game.i18n.format("ND5T.ProjectileTargeting.Continue", {
                    count: remaining, noun: remaining === 1 ? noun.one : noun.other
                });
        button.append(document.createTextNode(text));
        button.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            const prepared = prepare(message);
            if (!prepared) {
                ui.notifications.warn("ND5T.ProjectileTargeting.NoToken", { localize: true });
                return;
            }
            button.disabled = true;
            runSession(message, prepared);
        });
        row.append(button);
    }

    const anchor = html.querySelector(".card-buttons") ?? html.querySelector(".chat-card") ?? html.querySelector(".message-content");
    if (anchor?.classList.contains("card-buttons")) anchor.before(row);
    else anchor?.append(row);
}
