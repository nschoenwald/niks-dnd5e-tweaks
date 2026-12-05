/**
 * Feature: Thrown Weapon Removal Choice
 * Description: dnd5e takes a thrown weapon off the inventory (quantity −1) with every throw. With this feature the
 *              attack roll dialog has a "Remove Thrown Weapon" checkbox in the Thrown attack modes, off by default:
 *              the weapon stays unless it is ticked.
 *
 * @introduced v14.145.0
 * @updated v14.145.1 (label no longer wraps)
 *
 * How it works
 *  - `AttackRollConfigurationDialog#_prepareConfigurationContext` is wrapped: for a weapon that offers a Thrown
 *    attack mode and doesn't have the Returning property, a Boolean field `nd5tRemoveThrown` (unchecked) is added
 *    after dnd5e's fields. The configuration part is rendered once, so `renderAttackRollConfigurationDialog` shows
 *    the field only while a Thrown mode is selected and follows changes of the mode select.
 *  - `dnd5e.postBuildAttackRollConfig` copies the checkbox into the roll's options (`options.nd5tRemoveThrown`).
 *  - dnd5e builds the thrown weapon's `ammoUpdate` (quantity −1) before `dnd5e.rollAttack` and commits it right
 *    after `dnd5e.rollAttackV2`. The `dnd5e.rollAttackV2` handler runs after every `dnd5e.rollAttack` handler
 *    (midi-qol rewrites the update in its own `dnd5e.rollAttack` handler) and, unless the box was ticked, sets the
 *    update back to the current quantity and no deletion. A roll without the dialog (fast-forward, midi-qol) keeps
 *    the weapon too.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";

const FIELD = "nd5tRemoveThrown";

/**
 * Whether a roll dialog's weapon can be thrown and is used up by throwing.
 * @param {AttackRollConfigurationDialog} app
 * @returns {boolean}
 */
function _offersThrow(app) {
    const item = app.config?.subject?.item;
    if (!item || item.system?.properties?.has?.("ret")) return false;
    return (app.options.attackModeOptions ?? []).some(o => String(o?.value ?? "").startsWith("thrown"));
}

/**
 * Wrapper for AttackRollConfigurationDialog#_prepareConfigurationContext: add the checkbox.
 * @param {Function} wrapped
 * @param {...any} args
 * @returns {Promise<object>}
 */
async function _wrapPrepareConfigurationContext(wrapped, ...args) {
    const context = await wrapped(...args);
    try {
        if (getSetting("enableThrownWeaponRemoval") && _offersThrow(this)) {
            context.fields ??= [];
            context.fields.push({
                field: new foundry.data.fields.BooleanField({ label: game.i18n.localize("ND5T.ThrownWeapon.Remove") }),
                name: FIELD,
                value: false
            });
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Thrown Weapon Removal: could not add the checkbox`, err);
    }
    return context;
}

/**
 * renderAttackRollConfigurationDialog: show the checkbox only while a Thrown mode is selected.
 * @param {AttackRollConfigurationDialog} app
 * @param {HTMLElement} element
 */
function _onRenderDialog(app, element) {
    const input = element?.querySelector?.(`input[name="${FIELD}"]`);
    if (!input) return;
    const group = input.closest(".form-group") ?? input;
    const update = () => {
        const mode = element.querySelector('select[name="attackMode"]')?.value ?? app.config?.attackMode ?? "";
        group.hidden = !String(mode).startsWith("thrown");
    };
    update();
    if (element.dataset.nd5tThrownBound) return;
    element.dataset.nd5tThrownBound = "true";
    element.addEventListener("change", event => {
        if (event.target?.name === "attackMode") update();
    });
}

/**
 * dnd5e.postBuildAttackRollConfig: copy the checkbox into the roll options.
 * @param {object} _process
 * @param {object} config   Roll configuration.
 * @param {number} _index
 * @param {{formData?: FormDataExtended}} [options]
 */
function _onPostBuildConfig(_process, config, _index, { formData } = {}) {
    if (!formData) return;
    const value = formData.object?.[FIELD];
    if (value === undefined) return;
    config.options ??= {};
    config.options[FIELD] = Boolean(value);
}

/**
 * dnd5e.rollAttackV2: keep the thrown weapon unless removing it was chosen.
 * @param {D20Roll[]} rolls
 * @param {{subject: Activity|null, ammoUpdate: object|null}} data
 */
function _onRollAttack(rolls, { subject, ammoUpdate } = {}) {
    try {
        if (!ammoUpdate || !getSetting("enableThrownWeaponRemoval")) return;
        const options = rolls?.[0]?.options ?? {};
        const item = subject?.item;
        if (!item || (ammoUpdate.id !== item.id) || options.ammunition || !String(options.attackMode ?? "").startsWith("thrown")) return;
        if (options[FIELD]) return;
        ammoUpdate.quantity = Number(item.system.quantity) || 0;
        ammoUpdate.destroy = false;
        debug(`Thrown Weapon Removal | ${item.name} stays in the inventory`);
    } catch (err) {
        console.error(`${MODULE_ID} | Thrown Weapon Removal failed`, err);
    }
}

/**
 * Initialize Thrown Weapon Removal Choice. Called once during the "setup" phase from main.js.
 */
export function initThrownWeaponRemoval() {
    patchMethod("dnd5e.applications.dice.AttackRollConfigurationDialog.prototype._prepareConfigurationContext",
        _wrapPrepareConfigurationContext, "WRAPPER");
    Hooks.on("renderAttackRollConfigurationDialog", _onRenderDialog);
    Hooks.on("dnd5e.postBuildAttackRollConfig", _onPostBuildConfig);
    Hooks.on("dnd5e.rollAttackV2", _onRollAttack);
}
