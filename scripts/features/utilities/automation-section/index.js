/**
 * Feature: Automation Section
 * Description: An Automation section on the Details tab of item and effect sheets (GMs). It shows which of the module's
 * automations an item or effect gets and why, and gives homebrew automations by picking them from a list.
 *
 * @introduced v14.179.0
 */

/*
 *  - catalog.js  the automations that can be set (one per flag), their fields, texts and previews
 *  - store.js    reads and writes them: flags on the item or effect, changes in a passive effect for creature traits
 *  - section.js  the fieldset on the sheets
 *
 * What is recognized without a flag comes from `utils/automation-registry.js`, where the features register their own
 * matchers. A new feature that recognizes items registers there; a new homebrew flag gets a catalog entry, its texts
 * (`ND5T.Automation`) and a row in docs/conditions-effects.md (Homebrew Flags).
 */
import { getSetting, log } from "../../../context.js";
import { renderSection } from "./section.js";

export { getCreatureFlags } from "./catalog.js";

/** Settings change: redraw the open sheets. */
export function refreshAutomationSections() {
    for (const app of foundry.applications.instances.values()) {
        if (!app.rendered || !((app.document instanceof Item) || (app.document instanceof ActiveEffect))) continue;
        if (getSetting("enableAutomationSection")) renderSection(app, app.element);
        else app.element.querySelectorAll(".nd5t-automation").forEach(el => el.remove());
    }
}

/** Called in "setup". */
export function initAutomationSection() {
    Hooks.on("renderItemSheet5e", (app, element) => renderSection(app, element));
    Hooks.on("renderActiveEffectSheet5e", (app, element) => renderSection(app, element));
    log("Automation Section enabled");
}
