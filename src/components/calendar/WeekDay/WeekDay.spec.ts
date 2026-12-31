import { bounds, textBounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { calendarTexts } from "@e2e/setups/calendar";
import type { Page } from "@playwright/test";

const at = (title: string, start: string, end: string) => ({ id: title, title, start, end, category: "post" });

const data = {
	categories: [{ id: "post", label: "Post", tone: "blue" }],
	defaultDate: "2026-12-10",
	defaultView: "week",
	events: [
		at("Launch", "2026-12-10T09:00", "2026-12-10T11:00"),
		at("Photos", "2026-12-10T10:00", "2026-12-10T12:30"),
		at("Behind the counter", "2026-12-10T14:00", "2026-12-10T14:30"),
		at("Stocktake", "2026-12-11T17:00", "2026-12-11T18:00"),
		{ ...at("Tasting", "2026-12-12T09:00", "2026-12-12T12:00"), waiting: "Draft" },
	],
	lang: "en-GB",
	now: "2026-12-10T13:15",
	labels: calendarTexts,
};

const wide = { width: 1280, height: 900 };

// The page title tells what was pressed.
const live = (page: Page, colorScheme?: string | null) =>
	mountUI(
		page,
		`import EventCalendar from "./src/components/calendar/EventCalendar";
		const data = ${JSON.stringify(data)};
		render(h(EventCalendar, {
			...data,
			labels: { ...data.labels, more: String, events: (count) => count + " events" },
			onEventSelect: ({ id }) => { document.title = id; },
			onSlotSelect: ({ start, end }) => { document.title = start + " " + end; },
		}));`,
		colorScheme,
	);

test("a short event keeps its title inside its box, in forced colors too", async ({ colorScheme, page }) => {
	await page.setViewportSize(wide);
	await live(page, colorScheme);
	const short = page.getByRole("button", { name: /^Behind the counter/u });
	const [box, text] = [await bounds(short), await textBounds(short.getByText("Behind the counter").first())];
	expect(text.bottom - text.top).toBeGreaterThan(10);
	expect(text.top).toBeGreaterThanOrEqual(box.top);
	expect(text.bottom).toBeLessThanOrEqual(box.bottom);
	const title = short.locator(".baui-event-text");
	expect(await title.evaluate((node) => node.clientHeight)).toBeGreaterThan(10);
	await checkTarget(short, 24);
});

test("what an event waits for keeps a gap to the time beside it", async ({ page }) => {
	await page.setViewportSize(wide);
	await live(page);
	const words = page.getByRole("button", { name: /^Tasting/u }).locator("strong");
	const [time, state] = [await bounds(words.locator("xpath=preceding-sibling::*[last()]")), await bounds(words)];
	expect(state.top).toBeLessThan(time.bottom);
	expect(state.left - time.right).toBeGreaterThan(4);
});

// Browsers disagree about the comma after a British weekday.
test("a press on a free hour, on an event and from the keyboard each do their own thing", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize(wide);
	await live(page, colorScheme);
	const free = page.getByRole("button", { name: /^Plan a post, Thursday,? 10 December 2026$/u });
	const hour = free.locator("span:empty").nth(7);
	await hour.click();
	await expect(page).toHaveTitle("2026-12-10T15:00 2026-12-10T16:00");
	// The room beside an event that shares its hours stays free.
	const photos = await bounds(page.getByRole("button", { name: /^Photos/u }));
	await page.mouse.click(photos.left - 10, photos.bottom - 10);
	await expect(page).toHaveTitle("2026-12-10T12:00 2026-12-10T13:00");
	await page.getByRole("button", { name: /^Behind the counter/u }).click();
	await expect(page).toHaveTitle("Behind the counter");
	await page.keyboard.press("Tab");
	await checkFocus(free);
	await page.keyboard.press("Enter");
	await expect(page).toHaveTitle("2026-12-10 2026-12-11");
	await checkState(page);
});

test("a date opens its day and the focus stays in the calendar", async ({ colorScheme, page }) => {
	await live(page, colorScheme);
	await page.getByRole("button", { name: /^Friday,? 11 December 2026, 1 events$/u }).press("Enter");
	await expect(page.getByRole("heading", { name: /^Fri,? 11 Dec$/u })).toBeVisible();
	await expect(page.getByRole("radio", { name: "Day", exact: true })).toBeFocused();
	await expect(page.getByRole("radio", { name: "Day", exact: true })).toBeChecked();
});
