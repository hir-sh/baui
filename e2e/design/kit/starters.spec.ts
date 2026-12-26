import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

// The page stands right in a Theme, as in an app. The fixture runs axe and measures the overflow after each test.
const openStarter = (page: Page, name: string, colorScheme?: string | null) =>
	mountUI(
		page,
		`import { Theme } from "./src";
		import { ${name} as Starter } from "./stories/starters";
		const host = document.createElement("div");
		document.querySelector("main").replaceWith(host);
		const mode = ${JSON.stringify(colorScheme === "dark" ? "dark" : "light")};
		createRoot(host).render(h(Theme, { lang: "en", mode }, h(Starter)));`,
		colorScheme,
	);

const titles = {
	BookVisit: "Book a visit",
	Detail: "Orders",
	Landing: "Get paid without asking twice",
	Messages: "Messages from customers",
	Overview: "Good morning, Maya",
	Records: "Customers",
	Report: "Report",
	Schedule: "Visits",
	Settings: "Settings",
};

for (const [name, title] of Object.entries(titles)) {
	test(`the ${name} starter opens with its title`, async ({ colorScheme, page }) => {
		await openStarter(page, name, colorScheme);
		await expect(page.getByRole("heading", { name: title, level: 1 })).toHaveCount(1);
	});
}

test("an order is packed and opened again from its message", async ({ colorScheme, page }) => {
	await openStarter(page, "Detail", colorScheme);
	await page.getByRole("link", { name: "Aylin Kaya" }).click();
	await expect(page.getByRole("heading", { name: "Aylin Kaya" })).toBeVisible();
	await page.getByRole("button", { name: "Mark as packed" }).click();
	await expect(page.getByText("Packed by Maya")).toBeVisible();
	await page.getByRole("button", { name: "Undo" }).click();
	await expect(page.getByText("Packed by Maya")).toBeHidden();
	await expect(page.getByRole("button", { name: "Mark as packed" })).toBeVisible();
});

test("an answer stands in the conversation and the customer no longer waits", async ({ colorScheme, page }) => {
	await openStarter(page, "Messages", colorScheme);
	const thread = page.getByRole("link", { name: /Aylin Kaya/u });
	await expect(thread).toContainText("Waits for your answer");
	await thread.click();
	await page.getByRole("textbox", { name: "Answer to Aylin Kaya" }).fill("It leaves at 16:00.");
	await page.getByRole("button", { name: "Send" }).click();
	await expect(page.getByRole("log").getByText("It leaves at 16:00.")).toBeVisible();
	await expect(page.locator(".baui-thread").first()).not.toContainText("Waits for your answer");
});

test("a short answer goes into the field and can be changed before it is sent", async ({ colorScheme, page }) => {
	await openStarter(page, "Messages", colorScheme);
	await page.getByRole("link", { name: /Aylin Kaya/u }).click();
	await page.getByRole("button", { name: "It leaves today." }).click();
	const field = page.getByRole("textbox", { name: "Answer to Aylin Kaya" });
	await expect(field).toHaveValue("It leaves today.");
	await expect(field).toBeFocused();
	await field.pressSequentially(" Sorry!");
	await field.press("Enter");
	await expect(page.getByRole("log").getByText("It leaves today. Sorry!")).toBeVisible();
	await expect(field).toHaveValue("");
});

test("the search finds a conversation by what was said in it", async ({ colorScheme, page }) => {
	await openStarter(page, "Messages", colorScheme);
	const search = page.getByRole("searchbox", { name: "Search conversations" });
	await search.fill("print");
	await expect(page.locator(".baui-thread")).toHaveCount(1);
	await expect(page.locator(".baui-thread")).toContainText("Lena Brandt");
	await search.fill("zebra");
	await expect(page.getByText("Nothing about “zebra”.")).toBeVisible();
});

test("a search without results offers the way back", async ({ colorScheme, page }) => {
	await openStarter(page, "Records", colorScheme);
	await page.getByRole("searchbox", { name: "Search customers" }).fill("Zebra");
	await expect(page.getByRole("heading", { name: "Nobody by that name" })).toBeVisible();
	await page.getByRole("button", { name: "Clear the search" }).click();
	await expect(page.getByRole("link", { name: "Jonas Weber" })).toBeVisible();
});

test("undo takes back its own order and leaves the ones packed since", async ({ colorScheme, page }) => {
	await openStarter(page, "Detail", colorScheme);
	for (const name of ["Jonas Weber", "Aylin Kaya"]) {
		await page.evaluate(() => {
			location.hash = "orders";
		});
		await page.getByRole("link", { name }).click();
		await page.getByRole("button", { name: "Mark as packed" }).click();
	}
	await page.getByRole("button", { name: "Undo" }).click();
	await expect(page.getByText("Packed by Maya")).toBeVisible();
});

test("the link that skips to the page leaves the open order alone", async ({ colorScheme, page }) => {
	await openStarter(page, "Detail", colorScheme);
	await page.getByRole("link", { name: "Aylin Kaya" }).click();
	await page.getByRole("link", { name: "Skip to the page" }).press("Enter");
	await expect(page.getByRole("main")).toBeFocused();
	await expect(page.getByRole("heading", { name: "Aylin Kaya" })).toBeVisible();
});

test("the export holds the customers that the search leaves", async ({ colorScheme, page }) => {
	await openStarter(page, "Records", colorScheme);
	await page.getByRole("searchbox", { name: "Search customers" }).fill("Lyon");
	const table = page.getByRole("link", { name: "Export" });
	await expect(table).toHaveAttribute("href", /Clara%20Moreau%2CLyon/u);
	await expect(table).not.toHaveAttribute("href", /Jonas/u);
});

test("a visit moves only to a time when that person is free", async ({ colorScheme, page }) => {
	await openStarter(page, "Schedule", colorScheme);
	const visit = page.getByRole("button", { name: /Clara Moreau/u });
	await visit.click();
	const drawer = page.getByRole("dialog", { name: "Clara Moreau" });
	const time = drawer.getByLabel("Time");
	await time.fill("14:15");
	await drawer.getByRole("button", { name: "Save changes" }).click();
	await expect(time).toHaveAccessibleDescription("Maya is at Jonas Weber from 14:00 to 15:00.");
	await time.fill("15:00");
	await drawer.getByRole("button", { name: "Save changes" }).click();
	await expect(drawer).toBeHidden();
	await expect(page.getByText("Maya visits Clara Moreau on Monday 14 December at 15:00.")).toBeVisible();
	await expect(visit).toContainText("15:00");
	await page.getByRole("button", { name: "Undo" }).click();
	await expect(visit).toContainText("09:00");
});

test("a new visit stands in the plan until it is canceled", async ({ colorScheme, page }) => {
	await openStarter(page, "Schedule", colorScheme);
	await page.getByRole("button", { name: "Add a visit", exact: true }).first().click();
	const added = page.getByRole("dialog", { name: "New visit" });
	await added.getByLabel("Customer").fill("Oda Lind");
	await added.getByLabel("Who goes").selectOption("Elif");
	await added.getByRole("button", { name: "Add visit" }).click();
	const visit = page.getByRole("button", { name: /Oda Lind/u });
	await visit.click();
	await page.getByRole("dialog", { name: "Oda Lind" }).getByRole("button", { name: "Cancel the visit" }).click();
	await expect(page.getByText("The visit to Oda Lind is canceled.")).toBeVisible();
	await expect(visit).toHaveCount(0);
});

test("a visit form begins anew each time it opens", async ({ colorScheme, page }) => {
	await openStarter(page, "Schedule", colorScheme);
	const add = page.getByRole("button", { name: "Add a visit", exact: true }).first();
	const added = page.getByRole("dialog", { name: "New visit" });
	await add.click();
	await added.getByLabel("Customer").fill("Oda Lind");
	await added.getByLabel("Day").fill("2026-12-17");
	await added.getByRole("button", { name: "Add visit" }).click();
	await expect(added).toBeHidden();
	await add.click();
	await expect(added.getByLabel("Customer")).toHaveValue("");
	await expect(added.getByLabel("Day")).toHaveValue("2026-12-14");
	await added.getByRole("button", { name: "Close" }).click();
	const visit = page.getByRole("button", { name: /Clara Moreau/u });
	await visit.click();
	const drawer = page.getByRole("dialog", { name: "Clara Moreau" });
	await drawer.getByLabel("Time").fill("12:00");
	await drawer.getByRole("button", { name: "Close" }).click();
	await expect(drawer).toBeHidden();
	await visit.click();
	await expect(drawer.getByLabel("Time")).toHaveValue("09:00");
});

test("one period changes every number of the report and the file", async ({ colorScheme, page }) => {
	await openStarter(page, "Report", colorScheme);
	const file = page.getByRole("link", { name: "Save as a file" });
	const read = async () => {
		const total = await page.locator(".baui-metric dd", { hasText: "€" }).first().innerText();
		const sales = await page.getByRole("table", { name: "Products" }).locator("tbody tr").allInnerTexts();
		const amounts = sales.map((row) => Number(/€([\d,]+)/u.exec(row)?.[1]?.replace(",", "")));
		return { total, rows: amounts.reduce((sum, amount) => sum + amount, 0), href: await file.getAttribute("href") };
	};
	const before = await read();
	expect(before.total).toContain(before.rows.toLocaleString("en-IE"));
	// Keys, because WebKit scrolls the page before a click in the panel, and the panel moves along.
	await page.getByRole("button", { name: /Last 4 weeks/u }).press("Enter");
	await page.getByRole("button", { name: "This month" }).press("Enter");
	await expect(page.getByText("1 December to 14 December")).toBeVisible();
	const after = await read();
	expect(after.rows).toBeLessThan(before.rows);
	expect(after.total).toContain(after.rows.toLocaleString("en-IE"));
	expect(after.href).not.toBe(before.href);
});

test("a visit is booked step by step, and the answers stay when people go back", async ({ colorScheme, page }) => {
	await openStarter(page, "BookVisit", colorScheme);
	await page.getByRole("radio", { name: /Repotting/u }).check();
	await page.getByRole("button", { name: "Choose a time" }).click();
	await expect(page.getByRole("region", { name: "When does it suit you?" })).toBeFocused();
	await page.getByRole("radio", { name: "13:00" }).check();
	await page.getByRole("link", { name: "Back" }).click();
	await expect(page.getByRole("radio", { name: /Repotting/u })).toBeChecked();
	await page.getByRole("button", { name: "Choose a time" }).click();
	await expect(page.getByRole("radio", { name: "13:00" })).toBeChecked();
	await page.getByRole("button", { name: "Continue" }).click();
	await page.getByLabel("Name").fill("Clara Moreau");
	await page.getByLabel("Email").fill("clara@mail.example");
	await page.getByLabel("Address").fill("Karl-Heine-Straße 14");
	await page.getByRole("button", { name: "Book the visit" }).click();
	await expect(page.getByRole("heading", { name: "See you on Tuesday 15 December at 13:00" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Add to your calendar" })).toHaveAttribute(
		"href",
		/DTSTAMP%3A\d{8}T\d{6}Z%0D%0ADTSTART%3A20261215T130000%0D/u,
	);
});

test("a press on the day that is chosen already keeps the time", async ({ colorScheme, page }) => {
	await openStarter(page, "BookVisit", colorScheme);
	await page.getByRole("button", { name: "Choose a time" }).click();
	await page.getByRole("radio", { name: "13:00" }).check();
	const summary = page.getByRole("region", { name: "Your visit" });
	await page.getByRole("button", { name: /15 December/u }).click();
	await expect(summary).toContainText("13:00");
	await page.getByRole("button", { name: /16 December/u }).click();
	await expect(summary).toContainText("Not chosen yet");
	await page.getByRole("radio", { name: "10:30" }).check();
	await page.getByRole("button", { name: "Continue" }).click();
	await expect(page.getByRole("heading", { name: "Where do we find you?" })).toBeVisible();
});

test("an address that skips a question leads back to it", async ({ colorScheme, page }) => {
	await openStarter(page, "BookVisit", colorScheme);
	await page.evaluate(() => {
		location.hash = "done";
	});
	await expect(page.getByRole("heading", { name: "When does it suit you?" })).toBeVisible();
	await page.getByRole("button", { name: "Continue" }).click();
	await expect(page.getByRole("heading", { name: "When does it suit you?" })).toBeVisible();
});

test.describe("west of UTC", () => {
	test.use({ timezoneId: "America/Los_Angeles" });

	test("a booking names the day that was chosen", async ({ colorScheme, page }) => {
		await openStarter(page, "BookVisit", colorScheme);
		await page.getByRole("button", { name: "Choose a time" }).click();
		await expect(page.getByRole("group", { name: "Free on Tuesday 15 December" })).toBeVisible();
		await expect(page.getByRole("region", { name: "Your visit" })).toContainText("Tuesday 15 December");
	});
});
