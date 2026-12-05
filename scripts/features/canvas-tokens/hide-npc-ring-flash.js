/**
 * Feature: Hide NPC Damage & Healing Numbers (token ring flash)
 * Description: D&D 5e part of Nik's Foundry Tweaks' "Hide NPC Damage & Healing Numbers": players don't see the
 * damage, healing and temporary hit point flash of dynamic token rings on tokens no player owns. The color and its
 * timing would otherwise tell them what the hidden number says. The targeting flash is not affected.
 *
 * dnd5e flashes the ring from `TokenDocument5e#flashRing(type)` ("damage", "healing", "temp"), called by
 * `Actor5e#_displayTokenEffect` next to the scrolling HP text. Core decides through
 * `api.hideNpcHpNumbers.shouldHide(tokenDocument, kind)` (core API_VERSION 6).
 *
 * @introduced v14.122.0
 * @updated v14.147.0 (Needs core 14.29.0: dropped the older-core note)
 */
import { coreApi } from "../../core-integration.js";
import { patchMethod } from "../../utils/patch-helper.js";

/** dnd5e flash type -> core's number kind (temporary hit points show as "+N", like healing). */
const FLASH_KINDS = Object.freeze({ damage: "damage", healing: "healing", temp: "healing" });

/**
 * Wrap `TokenDocument5e#flashRing`. Core reads its setting on each call, so changes apply without a reload.
 */
export function initHideNpcRingFlash() {
    patchMethod(
        "CONFIG.Token.documentClass.prototype.flashRing",
        function (wrapped, type, ...args) {
            const kind = FLASH_KINDS[type];
            if (kind && !game.user.isGM && coreApi()?.hideNpcHpNumbers?.shouldHide?.(this, kind)) return;
            return wrapped(type, ...args);
        },
        "MIXED"
    );
}
