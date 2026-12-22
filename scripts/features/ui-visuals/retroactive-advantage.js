/**
 * Feature: Retroactive Advantage / Disadvantage
 * Description: Appends interactive controls to d20 roll chat cards allowing users to toggle rolls between Normal, Advantage, and Disadvantage retroactively without re-rolling existing dice.
 *
 * @introduced v14.29.0
 * @updated v14.49.0 (Theme observer watches theme containers instead of the whole chat subtree)
 * @updated v14.118.1 (socket requests are authorized by the sender id from the server)
 * @updated v14.120.0 (socket messages registered with the socket router)
 * @updated v14.149.0 (default style: arrows beside the total, after Carolingian UI; paused while Carolingian UI shows its own buttons)
 * @updated v14.155.1 (socket requests sent only to the active GM; a notice when no GM is connected)
 * @updated v14.167.0 (keeps dice rerolled with Dice Rerolls; minimums such as Reliable Talent and a 1 replaced by Halfling Luck survive a change; the combat tracker follows a changed initiative, see initiative-sync.js)
 * @updated v14.170.0 (players who can't change a roll see its controls read-only)
 * @updated v14.176.1 (Dice So Nice: the total changes once the new die has landed, unless Dice So Nice shows chat
 *   results at once; the die is shown in the colors of whoever changed the roll, with the card's visibility)
 * @updated v14.176.2 (a changed death save changes the creature; no changes to blind rolls by players; owners of the
 *   creature can change rolls others made for it; changes run one after the other with rerolls)
 *
 * The active GM's client makes every change, in the same queue as Dice Rerolls and Retroactive Critical Hit, so two
 * changes of one card can't overwrite each other. Without a GM the client of the card's author does it.
 *
 * Two styles (setting `retroactiveAdvantageStyle`):
 *  - "arrows" (default): an up arrow left of the roll's total button and a down arrow right of it, the look of
 *    Carolingian UI's retroactive advantage buttons (CC BY-NC 4.0, Caroline Rozendo; design only, no code). The
 *    arrow of the active mode is highlighted; clicking it returns the roll to normal. Only for D&D 5e's compact roll
 *    markup (`.icon-row > button.dice-roll`, attack / check / save cards); rolls shown with the full formula fall back
 *    to the bar.
 *  - "bar": Advantage / Normal / Disadvantage buttons in a row under the roll.
 *
 * Users who may not change the roll (`canUserModifyRoll`) see the same controls read-only, as an indicator of the
 * roll's mode, but only when they can see its result: the mode of a private or blind roll stays hidden.
 *
 * Carolingian UI (its bundled "dnd5e Compact Cards" package, also in Flash Token Bar 5e) adds the same controls to
 * attack, check and save cards when its "Retroactive advantage buttons" setting is on. Then this feature adds
 * nothing (`compactCardsRetroAdvantage`), and the dashboard shows it as handled by that module.
 */
import { getSetting, log, debug, isFeatureActive } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { compactCardsRetroAdvantage, isMidiMessage } from "../../utils/module-compat.js";
import { registerSocketHandlers, emitSocket, emitToActiveGM } from "../../utils/socket-router.js";
import { animateDiceForMessage } from "../../utils/dice-so-nice.js";
import { enqueueRollChange, replaceDeathSave, undoDeathSave } from "../combat-automation/rerolls/index.js";

/**
 * Whether a user may change the advantage mode on this message: GMs, the message's author and the owners of the
 * creature that rolled. Nobody but the GM on a blind roll: they don't see its result, and the buttons would show its
 * mode.
 *
 * @param {ChatMessage} message
 * @param {User} [user]
 * @returns {boolean}
 */
export function canUserModifyRoll(message, user = game.user) {
    if (!message) return false;
    if (user.isGM) return true;
    if (message.blind) return false;
    return (message.author?.id === user.id) || Boolean(message.getAssociatedActor?.()?.testUserPermission(user, "OWNER"));
}

/**
 * A d20 result as Foundry's minimum and maximum modifiers record it.
 * @param {D20Die} die
 * @param {number} result
 * @param {boolean} counts
 * @returns {DiceTermResult}
 */
function buildResult(die, result, counts) {
    const entry = counts ? { result, active: true, discarded: false } : { result, active: false, discarded: true };
    for (const modifier of die.modifiers) {
        const match = /^(min|max)(\d+)$/i.exec(modifier);
        if (!match) continue;
        const limit = Number(match[2]);
        if ((match[1].toLowerCase() === "min") ? (result < limit) : (result > limit)) {
            entry.count = limit;
            entry.rerolled = true;
        }
    }
    return entry;
}

/**
 * Construct a new D20Roll from an existing roll with a new advantage mode.
 * Caches rolled results on roll.options to prevent re-roll exploitation when toggling
 * between Normal, Advantage, and Disadvantage.
 *
 * @param {D20Roll} roll
 * @param {-1|0|1} mode
 * @returns {Promise<D20Roll>}
 */
export async function constructD20(roll, mode) {
    const previousMode = roll.options.advantageMode ?? 0;
    if (mode === previousMode) return roll;

    // Cache original die results on roll options so toggling back and forth
    // reuses the exact same values rather than generating new random rolls.
    // Dice replaced by Halfling Luck or a reroll are only kept for display.
    const isReplaced = r => !r.active && !r.discarded;
    const replaced = roll.d20?.results?.filter(isReplaced) ?? [];
    const currentValues = roll.d20?.results?.filter(r => !isReplaced(r)).map(r => r.result) ?? [];
    const cachedValues = Array.isArray(roll.options.nd5tOriginalResults)
        ? [...roll.options.nd5tOriginalResults]
        : [...currentValues];

    const options = foundry.utils.mergeObject(roll.options, {
        advantageMode: mode,
        configured: false,
        nd5tOriginalResults: cachedValues
    }, { inplace: false });

    const newRoll = roll.constructor.fromTerms([...roll.terms], options);
    newRoll.d20 = new CONFIG.Dice.D20Die();
    newRoll.d20.applyAdvantage(mode);
    newRoll.configureModifiers();

    await newRoll.d20.evaluate({ allowInteractive: false });

    let newResults = [];

    if (mode === 0) {
        // Normal mode: only the first die result is kept
        const value = cachedValues[0] ?? currentValues[0] ?? newRoll.d20.results[0]?.result ?? 10;
        newRoll.d20.results = [...replaced, buildResult(newRoll.d20, value, true)];
    } else {
        // Advantage or Disadvantage: populate with cached dice where available,
        // or record newly evaluated dice into cachedValues
        const values = newRoll.d20.results.filter(r => !isReplaced(r)).map((r, i) => {
            const isCached = cachedValues[i] !== undefined;
            const val = isCached ? cachedValues[i] : r.result;
            if (!isCached) {
                newResults.push({ ...r, result: val });
            }
            cachedValues[i] = val;
            return val;
        });
        // Advantage counts the highest die, Disadvantage the lowest
        const counts = values.indexOf((mode === 1) ? Math.max(...values) : Math.min(...values));
        newRoll.d20.results = [...replaced, ...values.map((value, i) => buildResult(newRoll.d20, value, i === counts))];
    }

    newRoll.options.nd5tOriginalResults = cachedValues;
    newRoll._nd5tNewResults = newResults;
    newRoll._total = newRoll._evaluateTotal();
    return newRoll;
}

/**
 * Whether a card is a death saving throw whose result the creature has, but which can't be taken back any more (it was
 * healed since, or a Legendary Resistance was spent).
 * @param {ChatMessage} message
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function isSettledDeathSave(message, actor) {
    return (message.system?.type === "death") && Boolean(message.system.deltas?.actor?.length)
        && !undoDeathSave(message, actor);
}

/**
 * Change a d20 roll of a chat message to another advantage mode, with the message's flavor text. With Dice So Nice,
 * newly rolled dice are animated first and the card changes once they have landed (at once when Dice So Nice shows chat
 * results immediately). Runs in the shared queue: the card is read here, after earlier changes are done.
 *
 * @param {string} messageId
 * @param {-1|0|1} mode
 * @param {number} rollIndex
 * @param {User} user  Who changed the roll: the new dice are shown in their colors.
 * @returns {Promise<boolean>}  Whether the change was refused.
 */
async function changeRoll(messageId, mode, rollIndex, user) {
    const message = game.messages.get(messageId);
    const roll = message?.rolls[rollIndex];
    if (!(roll instanceof CONFIG.Dice.D20Roll) || ((roll.options.advantageMode ?? 0) === mode)) return false;
    const actor = message.getAssociatedActor?.() ?? null;
    if (isSettledDeathSave(message, actor)) return true;

    const newRoll = await constructD20(roll, mode);

    // Dice So Nice: only the newly rolled dice, not cached ones. Dice So Nice doesn't animate a replaced roll by itself,
    // and the card changes only after the animation, so the new total isn't shown before the die lands.
    if (game.dice3d && newRoll._nd5tNewResults?.length > 0) {
        const DieClass = CONFIG.Dice.terms.d ?? foundry.dice.terms.Die;
        const newDieTerm = new DieClass({
            faces: 20,
            number: newRoll._nd5tNewResults.length,
            results: newRoll._nd5tNewResults.map(res => ({ result: res.result, active: true })),
            options: { ...(roll.d20?.options ?? {}) }
        });
        newDieTerm._evaluated = true;
        await animateDiceForMessage(Roll.fromTerms([newDieTerm]), message, user);
        // Deleted, or the creature healed, while the die was rolling
        if (!game.messages.has(messageId)) return false;
        if (isSettledDeathSave(message, actor)) return true;
    }

    const rolls = [...message.rolls];
    rolls.splice(rollIndex, 1, newRoll);

    // Update message flavor header to reflect advantage mode
    let flavor = message.flavor ?? "";
    const advLabel = game.i18n.localize("DND5E.Advantage");
    const disLabel = game.i18n.localize("DND5E.Disadvantage");
    const pattern = new RegExp(`\\s*\\((?:Advantage|Disadvantage|${advLabel}|${disLabel})\\)`, "gi");
    flavor = flavor.replace(pattern, "").trim();
    if (mode === 1) flavor += ` (${advLabel})`;
    else if (mode === -1) flavor += ` (${disLabel})`;

    // A death save changed the creature when it was rolled
    const outcome = (message.system?.type === "death") ? await replaceDeathSave(message, actor, newRoll) : {};
    await message.update({ rolls, flavor, ...outcome });
    debug(`Updated roll on message ${messageId} to mode ${mode}`);
    return false;
}

/**
 * Queue a change on this client and tell the user when it was refused.
 * @param {string} messageId
 * @param {-1|0|1} mode
 * @param {number} rollIndex
 * @param {User} user
 * @returns {Promise<void>}
 */
function enqueueChange(messageId, mode, rollIndex, user) {
    return enqueueRollChange(async () => {
        if (!await changeRoll(messageId, mode, rollIndex, user)) return;
        if (user.isSelf) showRefusal();
        else emitSocket({ action: "retroactiveAdvantageRefused" }, { to: user });
    }, "Retroactive Advantage");
}

function showRefusal() {
    ui.notifications.warn("ND5T.RetroAdvantage.DeathSaveSettled", { localize: true });
}

/**
 * Request an advantage mode change on a message. The active GM's client makes it; without a GM this client does, if
 * the user may update the message.
 *
 * @param {ChatMessage} message
 * @param {-1|0|1} mode
 * @param {number} rollIndex
 */
export async function requestAdvantageChange(message, mode, rollIndex) {
    if (!canUserModifyRoll(message)) return;
    const { activeGM } = game.users;
    if (activeGM?.isSelf || (!activeGM && message.canUserModify(game.user, "update"))) {
        await enqueueChange(message.id, mode, rollIndex, game.user);
    } else {
        emitToActiveGM({
            action: "retroactiveAdvantageUpdate",
            messageId: message.id,
            mode,
            rollIndex
        }, { notify: "ND5T.NoGMConnected" });
    }
}

/**
 * Handle incoming socket messages for retroactive advantage changes.
 * Dispatched from the central socket router in main.js.
 *
 * @param {object} data
 * @param {string} senderId  From the server; the payload could name anyone.
 */
function onSocketMessage(data, senderId) {
    const sender = game.users.get(senderId);
    if (!sender) return;
    if (data.action === "retroactiveAdvantageRefused") {
        if (sender.isGM) showRefusal();
        return;
    }
    if (!game.users.activeGM?.isSelf || !getSetting("enableRetroactiveAdvantage")) return;

    const message = game.messages.get(data.messageId);
    if (!message) return;
    if (!canUserModifyRoll(message, sender) || isMidiMessage(message) || ![-1, 0, 1].includes(data.mode)) {
        log(`Rejected unauthorized retroactive advantage request for message ${data.messageId} from user ${sender.id}`);
        return;
    }
    enqueueChange(message.id, data.mode, data.rollIndex ?? 0, sender);
}

/**
 * Determine if the chat message card is rendered in Dark Mode.
 * In DnD5e v6, chat cards follow chatLogTheme ("dark" / "light") or cascade from Foundry's UI theme.
 *
 * @param {HTMLElement} targetEl
 * @returns {boolean}
 */
export function isChatDark(targetEl) {
    const dndTheme = game.settings.settings.has("dnd5e.chatLogTheme")
        ? getSetting("chatLogTheme", "dnd5e")
        : "";
    if (dndTheme === "dark") return true;
    if (dndTheme === "light") return false;

    // Check closest scoped theme overrides on target element or card (excluding body/root)
    if (targetEl) {
        const closestThemed = targetEl.closest(".theme-dark, .theme-light");
        if (closestThemed && closestThemed !== document.body && closestThemed !== document.documentElement) {
            return closestThemed.classList.contains("theme-dark");
        }
    }

    const doc = targetEl?.ownerDocument ?? document;

    // Check chat log element (attached to card or in DOM)
    const chatLog = targetEl?.closest(".chat-log, .chat-popout")
        ?? doc.querySelector(".chat-log, .chat-popout");
    if (chatLog?.classList.contains("theme-dark")) return true;
    if (chatLog?.classList.contains("theme-light")) return false;

    // Check chat tab or interface container (Foundry V14 interface theme applies here)
    const chatTab = doc.getElementById("chat");
    if (chatTab?.classList.contains("theme-dark")) return true;
    if (chatTab?.classList.contains("theme-light")) return false;

    const ifaceEl = doc.getElementById("interface");
    if (ifaceEl?.classList.contains("theme-dark")) return true;
    if (ifaceEl?.classList.contains("theme-light")) return false;

    const message = targetEl?.closest(".chat-message, .message");
    if (message?.classList.contains("theme-dark")) return true;
    if (message?.classList.contains("theme-light")) return false;

    // Check core uiConfig interface setting before application body
    let coreColorScheme = {};
    try {
        coreColorScheme = game.settings.get("core", "uiConfig")?.colorScheme ?? {};
    } catch {
        // setting may not exist
    }

    if (coreColorScheme.interface === "dark") return true;
    if (coreColorScheme.interface === "light") return false;

    // Check document body and root element (Foundry core application theme)
    if (doc.body?.classList.contains("theme-dark")) return true;
    if (doc.body?.classList.contains("theme-light")) return false;
    if (doc.documentElement?.classList.contains("theme-dark")) return true;
    if (doc.documentElement?.classList.contains("theme-light")) return false;

    if (coreColorScheme.applications === "dark") return true;
    if (coreColorScheme.applications === "light") return false;

    // Match browser prefers-color-scheme
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) return true;

    return false;
}

/**
 * Remove this feature's controls from a rendered chat card.
 * @param {HTMLElement} root
 */
function removeControls(root) {
    root.querySelectorAll(".nd5t-retro-advantage, .nd5t-retro-arrow").forEach(el => el.remove());
    root.querySelectorAll(".nd5t-retro-flanked").forEach(el => el.classList.remove("nd5t-retro-flanked"));
}

/**
 * The name of an advantage mode.
 * @param {-1|0|1} mode
 * @returns {string}
 */
function modeLabel(mode) {
    return game.i18n.localize(`DND5E.${(mode === 1) ? "Advantage" : (mode === -1) ? "Disadvantage" : "Normal"}`);
}

/**
 * Put an up arrow (Advantage) before and a down arrow (Disadvantage) after a roll's total button.
 * @param {ChatMessage} message
 * @param {HTMLButtonElement} totalButton  D&D 5e's compact `button.dice-roll`.
 * @param {number} rollIndex
 * @param {-1|0|1} currentMode
 * @param {boolean} hoverOnly
 * @param {boolean} readOnly  Only show the mode, for users who can't change the roll.
 */
function insertArrows(message, totalButton, rollIndex, currentMode, hoverOnly, readOnly) {
    const doc = totalButton.ownerDocument;
    const entries = [
        { mode: 1, icon: "fa-angles-up", key: "Advantage", side: "up" },
        { mode: -1, icon: "fa-angles-down", key: "Disadvantage", side: "down" }
    ];
    const buttons = entries.map(({ mode, icon, key, side }) => {
        const active = currentMode === mode;
        const label = readOnly ? modeLabel(currentMode) : active
            ? game.i18n.localize("ND5T.RetroAdvantage.BackToNormal")
            : game.i18n.format("ND5T.RetroAdvantage.ChangeTo", { mode: game.i18n.localize(`DND5E.${key}`) });
        const button = doc.createElement("button");
        button.type = "button";
        button.className = `nd5t-retro-arrow nd5t-retro-${side}` + (hoverOnly ? " nd5t-hover-only" : "");
        button.dataset.advantageMode = String(active ? 0 : mode);
        button.dataset.tooltip = label;
        button.setAttribute("aria-label", label);
        button.setAttribute("aria-pressed", String(active));
        button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
        if (readOnly) {
            button.disabled = true;
            button.classList.add("nd5t-retro-readonly");
        }
        return button;
    });
    if (!readOnly) for (const button of buttons) {
        button.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (buttons.some(b => b.disabled)) return;
            buttons.forEach(b => { b.disabled = true; });
            try {
                await requestAdvantageChange(message, Number(button.dataset.advantageMode), rollIndex);
            } finally {
                // The card re-renders after an update; this only matters when nothing changed
                buttons.forEach(b => { b.disabled = false; });
            }
        });
    }
    totalButton.parentElement?.classList.add("nd5t-retro-flanked");
    totalButton.before(buttons[0]);
    totalButton.after(buttons[1]);
}

/**
 * Inject the Retroactive Advantage buttons into a rendered chat card.
 *
 * @param {ChatMessage} message
 * @param {HTMLElement|JQuery} html
 */
function insertButtons(message, html) {
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;

    // Unconditionally remove any existing controls in root to prevent duplicates
    removeControls(root);

    if (!isFeatureActive("enableRetroactiveAdvantage", "clientEnableRetroactiveAdvantage")) return;
    const readOnly = !canUserModifyRoll(message);
    if (readOnly && !message.isContentVisible) return;

    // Carolingian UI shows its own buttons on these cards: don't add a second set
    if (compactCardsRetroAdvantage()) return;

    // midi-qol evaluates hits and saves from its workflow when the roll is made; changing the
    // roll on the card afterwards would leave midi's results out of step with the dice.
    if (isMidiMessage(message)) return;

    // Find the first D20 roll
    const rollIndex = message.rolls?.findIndex(r => r instanceof CONFIG.Dice.D20Roll) ?? -1;
    if (rollIndex === -1) return;
    const roll = message.rolls[rollIndex];

    const diceRollEls = root.querySelectorAll(".dice-roll");
    const diceRollEl = diceRollEls[rollIndex] ?? diceRollEls[0];
    if (!diceRollEl) return;

    const currentMode = roll.options?.advantageMode ?? 0;
    const hoverOnly = getSetting("retroactiveAdvantageHoverOnly");

    // Arrows beside D&D 5e's compact total button; the full roll markup (formula and heading) keeps the bar
    if ((getSetting("retroactiveAdvantageStyle") ?? "arrows") === "arrows") {
        const totals = [...root.querySelectorAll(".icon-row > button.dice-roll")];
        const totalButton = totals.includes(diceRollEl) ? diceRollEl : null;
        if (totalButton) {
            insertArrows(message, totalButton, rollIndex, currentMode, hoverOnly, readOnly);
            return;
        }
    }

    const isDark = isChatDark(diceRollEl);
    const themeClass = isDark ? "nd5t-theme-dark" : "nd5t-theme-light";

    const menu = root.ownerDocument.createElement("menu");
    menu.className = `nd5t-retro-advantage ${themeClass}` + (hoverOnly ? " nd5t-hover-only" : "");

    const options = [
        { key: "Advantage", mode: 1, label: "ADV" },
        { key: "Normal", mode: 0, label: "NORMAL" },
        { key: "Disadvantage", mode: -1, label: "DISADV" }
    ];

    for (const opt of options) {
        const fullLabel = game.i18n.localize(`DND5E.${opt.key}`);
        const button = root.ownerDocument.createElement("button");
        button.type = "button";
        button.dataset.advantageMode = String(opt.mode);
        button.dataset.tooltip = fullLabel;
        button.setAttribute("aria-label", fullLabel);
        button.className = "nd5t-retro-btn" + (currentMode === opt.mode ? " active" : "");
        button.disabled = (currentMode === opt.mode);
        button.textContent = opt.label;
        // Inert buttons keep their look, but can't be hovered, focused or clicked
        button.inert = readOnly;
        menu.appendChild(button);
    }

    if (readOnly) {
        menu.dataset.tooltip = modeLabel(currentMode);
        menu.setAttribute("role", "img");
        menu.setAttribute("aria-label", modeLabel(currentMode));
    } else menu.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-advantage-mode]");
        if (!btn || btn.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        const targetMode = Number(btn.dataset.advantageMode);
        requestAdvantageChange(message, targetMode, rollIndex);
    });

    // Insert menu outside .icon-row, directly after the roll row so it forms
    // its own full-width segmented control beneath the roll without shifting existing card elements.
    const iconRow = diceRollEl.closest(".icon-row");
    const targetEl = iconRow ?? diceRollEl;
    targetEl.insertAdjacentElement("afterend", menu);
}

/**
 * Update the theme classes on all existing retroactive advantage menus in the DOM.
 */
export function updateAllRetroAdvantageThemes() {
    const menus = document.querySelectorAll(".nd5t-retro-advantage");
    for (const menu of menus) {
        const isDark = isChatDark(menu);
        menu.classList.toggle("nd5t-theme-dark", isDark);
        menu.classList.toggle("nd5t-theme-light", !isDark);
    }
}

/**
 * Redraw the controls on every chat card in the DOM (after a setting change).
 */
export function refreshRetroactiveAdvantage() {
    tagExistingMessages();
}

/**
 * Tag existing chat messages already present in the DOM.
 */
function tagExistingMessages() {
    for (const msgEl of document.querySelectorAll(".chat-log .message, .chat-popout .message")) {
        const msgId = msgEl.dataset.messageId;
        const message = game.messages?.get?.(msgId);
        if (message) insertButtons(message, msgEl);
    }
}

/**
 * Initialize the Retroactive Advantage feature.
 */
export function initRetroactiveAdvantage() {
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        insertButtons(message, html);
    });

    Hooks.once("ready", () => {
        tagExistingMessages();

        // 1. Wrap ChatLog5e.applyTheme so changes to dnd5e.chatLogTheme immediately update buttons
        if (typeof CONFIG.ui.chat?.applyTheme === "function") {
            patchMethod(
                "CONFIG.ui.chat.applyTheme",
                function(wrapped, ...args) {
                    const result = wrapped(...args);
                    try {
                        updateAllRetroAdvantageThemes();
                    } catch (err) {
                        console.error("niks-dnd5e-tweaks | Error updating retroactive advantage themes on applyTheme:", err);
                    }
                    return result;
                },
                "WRAPPER"
            );
        }

        // 2. Wrap Game.prototype.configureUI so Foundry core theme changes update buttons
        if (typeof foundry.Game?.prototype?.configureUI === "function") {
            patchMethod(
                "foundry.Game.prototype.configureUI",
                function(wrapped, ...args) {
                    const result = wrapped(...args);
                    try {
                        updateAllRetroAdvantageThemes();
                    } catch (err) {
                        console.error("niks-dnd5e-tweaks | Error updating retroactive advantage themes on configureUI:", err);
                    }
                    return result;
                },
                "WRAPPER"
            );
        }

        // 3. Dynamically update existing retroactive advantage buttons whenever chat log or UI theme changes.
        // Theme classes only live on body, #interface, #chat and the .chat-log / .chat-popout containers
        // (see ChatLog5e.applyTheme), so those elements are observed individually. Observing the whole
        // #chat subtree would fire on every class change of every rendered chat card.
        const observer = new MutationObserver(() => {
            if (!isFeatureActive("enableRetroactiveAdvantage", "clientEnableRetroactiveAdvantage")) return;
            updateAllRetroAdvantageThemes();
        });
        const observeThemeClass = (el) => {
            if (el) observer.observe(el, { attributes: true, attributeFilter: ["class"] });
        };

        observeThemeClass(document.body);
        observeThemeClass(document.getElementById("interface"));
        observeThemeClass(document.getElementById("chat"));
        document.querySelectorAll(".chat-log").forEach(observeThemeClass);

        // Re-attach if the chat log container is re-rendered
        Hooks.on("renderChatLog", (app, html) => {
            const el = html instanceof HTMLElement ? html : html?.[0];
            el?.querySelectorAll?.(".chat-log").forEach(observeThemeClass);
        });

        // Support popped-out chat logs
        Hooks.on("renderChatPopout", (app, html) => {
            const el = html instanceof HTMLElement ? html : html?.[0];
            if (el) {
                observeThemeClass(el);
                el.querySelectorAll(".chat-log").forEach(observeThemeClass);
                updateAllRetroAdvantageThemes();
            }
        });

        // Listen for OS/Browser theme changes
        window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
            updateAllRetroAdvantageThemes();
        });
    });
}

registerSocketHandlers("Retroactive Advantage", ["retroactiveAdvantageUpdate", "retroactiveAdvantageRefused"], onSocketMessage);
