import { expect, it } from "vitest";

import { isShortcut } from "@/shared/keys";

const press = (init: KeyboardEventInit, key = "K") =>
	isShortcut(new KeyboardEvent("keydown", { code: "KeyK", ctrlKey: true, key: "k", ...init }), key);

it("knows a shortcut with Ctrl or ⌘, with Caps Lock and on keyboards of other alphabets", () => {
	expect(press({})).toBe(true);
	expect(press({ ctrlKey: false, metaKey: true })).toBe(true);
	expect(press({ key: "K" })).toBe(true);
	expect(press({ key: "ن" })).toBe(true);
	expect(press({ key: "л" }, "k")).toBe(true);
});

it("leaves other keys alone", () => {
	expect(press({ ctrlKey: false })).toBe(false);
	expect(press({ altKey: true })).toBe(false);
	expect(press({ shiftKey: true })).toBe(false);
	// The letter counts on a Latin keyboard, wherever its key is.
	expect(press({ key: "t" })).toBe(false);
	expect(press({ code: "KeyV", key: "л" })).toBe(false);
	const taken = new KeyboardEvent("keydown", { cancelable: true, ctrlKey: true, key: "k" });
	taken.preventDefault();
	expect(isShortcut(taken, "k")).toBe(false);
});
