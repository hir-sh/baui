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
	Detail: "Orders",
	Landing: "Get paid without asking twice",
	Messages: "Messages from customers",
	Overview: "Good morning, Maya",
	Records: "Customers",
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
