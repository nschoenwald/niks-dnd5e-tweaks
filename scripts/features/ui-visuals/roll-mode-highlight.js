/**
 * Feature: Roll Mode Highlight
 * Description: Persistently highlights the recommended button in roll configuration dialogs (Advantage / Normal / Disadvantage for d20 rolls, Critical / Normal for damage rolls) with a glow, border, badge, or fill, even after interacting with other dialog fields.
 *
 * @introduced v14.25.0
 * @updated v14.71.4 (Personal setting: Use World Setting / On / Off, can turn it on when the GM left it off)
 * @updated v14.114.0 (Normal is always highlighted like Advantage and Disadvantage; "Highlight Normal Mode Too" removed)
 * @updated v14.158.0 (Every roll configuration dialog with a choice of buttons, damage (Critical / Normal) included; follows the system's own default button)
 */
import { getSetting, debug } from "../../context.js";
import { isFeatureOnForUser } from "../../utils/personal-override.js";
import { isAc5eActive } from "../../utils/module-compat.js";

/**
 * Roll Mode Highlight
 *
 * Applies a persistent visual highlight to the button in a roll configuration dialog that the system
 * recommends: Advantage / Normal / Disadvantage in d20 dialogs (attacks, checks, saves, skills, tools,
 * death saves, concentration…) and Critical / Normal in damage dialogs.
 *
 * Problem: the system sets `autofocus` on the default button, but browser focus styling disappears
 * the moment the player interacts with anything in the dialog (situational bonus field, roll mode
 * dropdown, etc.).
 *
 * Solution: hook into `renderRollConfigurationDialog`, which ApplicationV2 fires for every subclass
 * (D20, Attack, SkillTool, Damage) on every render and partial re-render, and add
 * `data-nd5t-calculated-mode` to the recommended button. All visual treatment is handled in CSS via
 * style-class variants on the dialog element. Dialogs with a single button (plain "Roll") are skipped.
 *
 * Which button: Automated Conditions 5e's `.ac5e-button` when present (it works out its own
 * recommendation, for d20 and damage alike, in a render hook that runs after ours, so we wait a
 * microtask for it); else the button the system rendered with `autofocus` (its `_prepareButtonsContext`
 * default, which honours `options.defaultButton`); else our own mirror of that logic.
 *
 * The user-configured color is applied as an inline CSS custom property (--nd5t-rmh-color) on the
 * marked button, overriding the per-mode defaults defined in the stylesheet.
 */
export function initRollModeHighlight() {
    Hooks.on("renderRollConfigurationDialog", _onRenderDialog);
    debug("Roll Mode Highlight | Initialized");
}

/**
 * Work out the recommended d20 button from the roll config, mirroring D20RollConfigurationDialog's
 * _prepareButtonsContext. Returns null if the modes conflict across rolls.
 *
 * @param {D20RollConfigurationDialog} app
 * @returns {"advantage"|"normal"|"disadvantage"|null}
 */
function _getD20Action(app) {
    const ADV = CONFIG.Dice.D20Roll.ADV_MODE;
    let hasAdvantage = false;
    let hasDisadvantage = false;

    for (const roll of app.config.rolls ?? []) {
        const options = roll.options;
        if (!options) continue;
        const mode = options.advantageMode;
        if (mode === ADV.ADVANTAGE) hasAdvantage = true;
        else if (mode === ADV.DISADVANTAGE) hasDisadvantage = true;
        else if (options.advantage && !options.disadvantage) hasAdvantage = true;
        else if (!options.advantage && options.disadvantage) hasDisadvantage = true;
    }

    if (hasAdvantage && !hasDisadvantage) return "advantage";
    if (!hasAdvantage && hasDisadvantage) return "disadvantage";
    if (!hasAdvantage && !hasDisadvantage) return "normal";
    return null; // conflicting modes — no clear recommendation
}

/**
 * Work out the recommended damage button, mirroring DamageRollConfigurationDialog's _prepareButtonsContext.
 *
 * @param {DamageRollConfigurationDialog} app
 * @returns {"critical"|"normal"}
 */
function _getDamageAction(app) {
    if (app.config.critical?.allow === false) return "normal";
    const isCritical = app.config.isCritical || (app.rolls ?? app.config.rolls ?? []).some(r => r.options?.isCritical);
    return isCritical ? "critical" : "normal";
}

/**
 * The recommended action computed from the roll config, for when the rendered buttons don't say.
 *
 * @param {RollConfigurationDialog} app
 * @returns {string|null}
 */
function _getCalculatedAction(app) {
    const dice = dnd5e.applications.dice;
    if (app.options?.defaultButton) return app.options.defaultButton;
    if (app instanceof dice.D20RollConfigurationDialog) return _getD20Action(app);
    if (app instanceof dice.DamageRollConfigurationDialog) return _getDamageAction(app);
    return null;
}

/**
 * Hook handler: fires after every render of a RollConfigurationDialog subclass
 * (including partial re-renders triggered by form changes).
 *
 * @param {RollConfigurationDialog} app
 * @param {HTMLElement} element
 */
function _onRenderDialog(app, element) {
    const enabled = isFeatureOnForUser("enableRollModeHighlight", "clientRollModeHighlight");
    if (!enabled) return;

    // Let Automated Conditions 5e's render hook mark its recommended button first
    if (isAc5eActive()) queueMicrotask(() => _applyHighlight(app, element));
    else _applyHighlight(app, element);
}

/**
 * The recommended action as shown by the rendered buttons: AC5e's mark, else the system's `autofocus`.
 *
 * @param {HTMLElement} element
 * @returns {string|null}
 */
function _getRenderedAction(element) {
    const buttons = element.querySelector(".dialog-buttons");
    if (!buttons) return null;
    if (isAc5eActive()) {
        const ac5e = buttons.querySelector("button.ac5e-button[data-action]")?.dataset.action;
        if (ac5e) return ac5e;
    }
    return buttons.querySelector("button[autofocus][data-action]")?.dataset.action ?? null;
}

/**
 * Mark the recommended button in a rendered roll configuration dialog.
 *
 * @param {RollConfigurationDialog} app
 * @param {HTMLElement} element
 */
function _applyHighlight(app, element) {
    try {
        // Clear any previously applied marks so re-renders start clean
        for (const btn of element.querySelectorAll("[data-nd5t-calculated-mode]")) {
            btn.removeAttribute("data-nd5t-calculated-mode");
            btn.style.removeProperty("--nd5t-rmh-color");
        }
        element.classList.remove(
            "nd5t-highlight-glow",
            "nd5t-highlight-border",
            "nd5t-highlight-badge",
            "nd5t-highlight-fill"
        );

        const style = getSetting("rollModeHighlightStyle");
        if (style === "none") return;

        // Only dialogs that offer a choice (not the single "Roll" button)
        const choices = element.querySelectorAll(".dialog-buttons button[data-action]");
        if (choices.length < 2) return;

        const customColor = getSetting("rollModeHighlightColor");
        // The system's autofocus only says "normal" when d20 modes conflict, so the d20 mirror decides there
        const rendered = _getRenderedAction(element);
        const calculated = _getCalculatedAction(app);
        const action = (rendered === "normal" && calculated === null && !element.querySelector(".ac5e-button"))
            ? null
            : (rendered ?? calculated);

        debug(`Roll Mode Highlight | Recommended action: ${action}, style: ${style}, color: ${customColor}`);

        // No clear recommendation → nothing to highlight
        if (!action) return;

        const btn = element.querySelector(`.dialog-buttons button[data-action="${CSS.escape(action)}"]`);
        if (!btn) return;

        element.classList.add(`nd5t-highlight-${style}`);
        btn.setAttribute("data-nd5t-calculated-mode", action);
        // Inline custom property overrides the per-mode CSS defaults.
        // Falls back to CSS defaults if the setting value is empty.
        if (customColor) btn.style.setProperty("--nd5t-rmh-color", customColor);
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error in Roll Mode Highlight:", err);
    }
}
