/**
 * Automation Section: reads and writes the automations of an item or effect.
 *
 * Creature traits on an item are changes in its passive effects. Adding one creates an effect of its own, marked with
 * the flag `automationEffect`. Removing deletes only such an effect; in any other effect just the change is taken out.
 */
import { MODULE_ID } from "../../../context.js";
import { appliesTo, CATALOG, defaultValues, entryLabel, traitKey } from "./catalog.js";

const OWN_EFFECT = "automationEffect";

/**
 * @typedef {object} SetAutomation
 * @property {import("./catalog.js").CatalogEntry} entry
 * @property {object} values
 * @property {ActiveEffect5e} [effect]   Traits: the effect with the change.
 * @property {boolean} [inactive]        Traits: the effect is disabled or doesn't reach the creature.
 */

/**
 * The passive effect of an item that sets a trait. One that works comes first.
 * @param {Item5e} item
 * @param {object} entry
 * @returns {{effect: ActiveEffect5e, value: any, inactive: boolean}|null}
 */
function _findTrait(item, entry) {
    const key = traitKey(entry);
    const found = [];
    for (const effect of item.effects ?? []) {
        if (effect.type === "enchantment") continue;
        const change = effect.system?.changes?.find(c => c.key === key);
        // An effect that isn't passive is applied to others by an activity: not a trait of the owner
        if (change && effect.transfer) found.push({ effect, value: change.value, inactive: effect.disabled });
    }
    return found.find(f => !f.inactive) ?? found[0] ?? null;
}

/**
 * The automations set on a document.
 * @param {Item5e|ActiveEffect5e} doc
 * @returns {SetAutomation[]}
 */
export function getSetAutomations(doc) {
    const list = [];
    for (const entry of CATALOG) {
        if (entry.trait) {
            const trait = (doc instanceof Item) ? _findTrait(doc, entry) : null;
            if (trait) list.push({ entry, values: entry.read(trait.value), effect: trait.effect, inactive: trait.inactive });
            continue;
        }
        if (!appliesTo(entry, doc)) continue;
        const flag = doc.getFlag(MODULE_ID, entry.key);
        if (flag) list.push({ entry, values: entry.read(flag) });
    }
    return list;
}

/**
 * Set an automation, or change its values.
 * @param {Item5e|ActiveEffect5e} doc
 * @param {object} entry
 * @param {object} [values]
 */
export async function setAutomation(doc, entry, values = defaultValues(entry, doc)) {
    const value = entry.write(values);
    if (!entry.trait) return doc.setFlag(MODULE_ID, entry.key, value);
    const key = traitKey(entry);
    const { effect } = _findTrait(doc, entry) ?? {};
    if (effect) {
        const changes = effect.system.toObject().changes.map(c => (c.key === key ? { ...c, value } : c));
        return effect.update({ "system.changes": changes });
    }
    return doc.createEmbeddedDocuments("ActiveEffect", [{
        name: entryLabel(entry),
        img: doc.img,
        transfer: true,
        system: { changes: [{ key, type: "override", value }] },
        flags: { [MODULE_ID]: { [OWN_EFFECT]: true } }
    }]);
}

/**
 * Remove an automation.
 * @param {Item5e|ActiveEffect5e} doc
 * @param {object} entry
 */
export async function removeAutomation(doc, entry) {
    if (!entry.trait) return doc.unsetFlag(MODULE_ID, entry.key);
    const { effect } = _findTrait(doc, entry) ?? {};
    if (!effect) return;
    const changes = effect.system.toObject().changes.filter(c => c.key !== traitKey(entry));
    if (!changes.length && effect.getFlag(MODULE_ID, OWN_EFFECT)) return effect.delete();
    return effect.update({ "system.changes": changes });
}
