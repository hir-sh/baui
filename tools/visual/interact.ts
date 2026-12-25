import type { Locator, Page } from "@playwright/test";

import { added, checkFieldStates } from "./behavior.ts";
import type { Metrics } from "./families.ts";
import { inspectHovers } from "./hovers.ts";
import { leave, mark, park } from "./members.ts";
import { inspectOverlays } from "./overlays.ts";
import { readError, readLabel, readRings } from "./probe.ts";

const fields =
	"input.baui-input:not([type=range], [type=color], [type=file], [type=checkbox], [type=radio], [type=image], [readonly]):enabled, textarea.baui-textarea:not([readonly]):enabled, select.baui-select:enabled";

interface Context {
	// Runs every check, not only the overlays.
	all: boolean;
	reference: (family: string) => Metrics | undefined;
	// Brings the story back to the state it is captured in.
	restore: () => Promise<void>;
}

// A key press first, so focusing from a script counts as keyboard focus.
const keyboardFocus = async (node: Locator) => {
	await node.page().keyboard.press("Shift");
	await node.focus();
	return node.evaluate((element) => element.matches(":focus"));
};

const setInvalid = async (node: Locator, value: string | null) =>
	node.evaluate((element, state) => {
		if (state === null) {
			element.removeAttribute("aria-invalid");
		} else {
			element.setAttribute("aria-invalid", state);
		}
	}, value);

// Hover, keyboard focus and aria-invalid on each kind of field.
const inspectFields = async (root: Locator) => {
	const page = root.page();
	const issues: string[] = [];
	for (const node of await mark(root, fields, true)) {
		const label = await node.evaluate(readLabel);
		await park(page);
		// A field may be invalid at rest, so its valid look is what the states change.
		const previous = await node.getAttribute("aria-invalid");
		await setInvalid(node, null);
		const rest = await node.evaluate(readRings);
		const read = async () => added(await node.evaluate(readRings), rest);
		await node.hover({ timeout: 2000 });
		const hover = await read();
		await leave(page);
		const focused = await keyboardFocus(node);
		const focus = await read();
		await park(page);
		await setInvalid(node, "true");
		const invalid = await read();
		await node.hover({ timeout: 2000 });
		const invalidHover = await read();
		await leave(page);
		await keyboardFocus(node);
		const invalidFocus = await read();
		await park(page);
		await setInvalid(node, previous);
		const error = await node.evaluate(readError);
		issues.push(
			...(focused ? [] : [`State: ${label} cannot take keyboard focus.`]),
			...checkFieldStates({ label, hover, focus, invalid, invalidHover, invalidFocus, error }),
		);
	}
	return issues;
};

// Stories that open with their first button. The parts of a menu stand inside one.
const pressed = new Set("CommandPalette Dialog Drawer Menu MenuGroup MenuItem MenuLink Popover Toast".split(" "));

// Shows what a story keeps behind a button, a hover or focus.
const showStory = async (page: Page, probe: Locator, name: string) => {
	const drawer = ["SidebarGroup", "SidebarLink"].includes(name);
	if (pressed.has(name)) {
		await page.locator("#storybook-root button").first().click();
	} else if (name === "Tooltip") {
		await probe.hover();
		await page.getByRole("tooltip").waitFor();
	} else if (name === "SkipLink") {
		await probe.focus();
	} else if (drawer && !(await probe.isVisible())) {
		// On phones the sidebar's items wait in its drawer.
		await page.locator("#storybook-root .baui-sidebar-open").click();
	}
};

// Opens the stories whose component stays hidden until then.
export const reveal = async (page: Page, name: string) => {
	const probe = page.locator("#storybook-root .story-probe").first();
	await probe.waitFor({ state: "attached" });
	// An open modal covers its button and is what the story shows, so it stays as it is.
	if ((await page.locator("dialog:modal").count()) === 0) {
		await showStory(page, probe, name);
	}
	// Browsers hide audio without controls. Its player shows in its place.
	await (name === "Audio" ? probe.locator("..") : probe).waitFor();
};

// Field states, hover insets, readouts and overlays, with transitions off so styles settle at once.
// Overlays run in both directions, the others on a phone and a desktop.
export const inspectBehavior = async (root: Locator, { all, reference, restore }: Context) => {
	const still = await root.page().addStyleTag({
		content: "*, *::before, *::after { transition: none !important; animation: none !important; }",
	});
	try {
		const issues = all ? [...(await inspectFields(root)), ...(await inspectHovers(root, reference))] : [];
		return [...issues, ...(await inspectOverlays(root))];
	} finally {
		await still.evaluate((style) => {
			if (style instanceof Element) {
				style.remove();
			}
		});
		await restore();
	}
};
