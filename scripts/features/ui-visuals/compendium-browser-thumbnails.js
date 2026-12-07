/**
 * Feature: Compendium Browser Thumbnails
 * Description: Image Thumbnails (niks-foundry-tweaks) for the D&D 5e Compendium Browser: the result rows show small
 * thumbnails cached in the browser instead of the full-size images, which matters most for monster portraits. No
 * setting of its own: it follows core's Image Thumbnails feature (world and personal setting).
 *
 * @introduced v14.152.0
 */
import { MODULE_ID, log } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { coreApi } from "../../core-integration.js";

const BROWSER_PATH = "dnd5e.applications.CompendiumBrowser";

/**
 * How dnd5e 6.1.2 renders the results:
 * - `_renderResults()` (first batch, after every filter or tab change) replaces the list with the rows of the first
 *   batch; `_onScrollResults` appends further batches of `BATCHING.SIZE` rows as the list scrolls.
 * - Both build each row with `_renderResult(entry, documentClass)`, which parses `browser-entry.hbs` into a detached
 *   element whose `img.item-image` is `loading="lazy"`. Swapping its src before the row is attached means the
 *   full-size image never loads.
 * - Dragging a row reads its `data-uuid`, not the image, so a thumbnail src changes nothing there.
 */

/**
 * The browser's thumbnail observer, made on first use.
 * @param {ApplicationV2} app
 * @returns {{observe: Function, disconnect: Function}|null}
 */
function _observer(app) {
    if (app._nd5tThumbObserver) return app._nd5tThumbObserver;
    const thumbnails = coreApi()?.thumbnails;
    if (!thumbnails?.isActive()) return null;
    app._nd5tThumbObserver = thumbnails.createObserver();
    return app._nd5tThumbObserver;
}

/**
 * Start a new observer, releasing the rows of the previous list.
 * @param {ApplicationV2} app
 */
function _reset(app) {
    app._nd5tThumbObserver?.disconnect();
    app._nd5tThumbObserver = null;
}

export function initCompendiumBrowserThumbnails() {
    if (!coreApi()?.thumbnails) return; // niks-foundry-tweaks before 14.31.0
    if (!foundry.utils.getProperty(globalThis, BROWSER_PATH)) {
        log("Compendium Browser Thumbnails | dnd5e CompendiumBrowser not found, feature inactive.");
        return;
    }

    patchMethod(`${BROWSER_PATH}.prototype._renderResults`, function nd5tThumbRenderResults(wrapped, ...args) {
        _reset(this);
        return wrapped(...args);
    }, "WRAPPER");

    patchMethod(`${BROWSER_PATH}.prototype._renderResult`, async function nd5tThumbRenderResult(wrapped, ...args) {
        const element = await wrapped(...args);
        try {
            const images = element?.querySelectorAll?.("img.item-image");
            if (images?.length) _observer(this)?.observe(images);
        } catch (err) {
            console.error(`${MODULE_ID} | Compendium Browser Thumbnails:`, err);
        }
        return element;
    }, "WRAPPER");

    patchMethod(`${BROWSER_PATH}.prototype._tearDown`, function nd5tThumbTearDown(wrapped, ...args) {
        _reset(this);
        return wrapped(...args);
    }, "WRAPPER");
}
