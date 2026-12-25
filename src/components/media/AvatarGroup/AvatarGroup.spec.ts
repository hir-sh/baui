import { bounds, textBounds } from "@e2e/bounds";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h, type ReactNode } from "react";

import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";

import AvatarGroup from "./AvatarGroup";

const names = ["Ines Moreau", "Sam Okafor", "Jonas Berg"];
const faces = names.map((name) => h(Avatar, { alt: "", key: name, name, tone: "lime" }));
const group = (props: Parameters<typeof AvatarGroup>[0]) => h(AvatarGroup, { "aria-label": "The team", ...props });

const grounds: Record<string, (team: ReactNode) => ReactNode> = {
	page: (team) => team,
	panel: (team) => h(Panel, { "aria-label": "Panel" }, team),
	tint: (team) => h(Panel, { "aria-label": "Tint", tone: "mint" }, team),
	accent: (team) => h(Panel, { "aria-label": "Accent", variant: "hero" }, team),
};

// The color at a point, and the color of the ground there without the group.
const overGround = async (page: Page, team: Locator, [x, y]: [number, number]) => {
	const shown = await painted(page, x, y);
	await team.evaluate((element) => {
		element.style.visibility = "hidden";
	});
	const ground = await painted(page, x, y);
	await team.evaluate((element) => {
		element.style.visibility = "";
	});
	return distance(shown, ground);
};

// What the page shows right before a face: the gap, and then the face that reaches under it.
const beside = async (page: Page, team: Locator, index: number) => {
	const parts = team.locator(".baui-avatar");
	const rtl = await team.evaluate((element) => getComputedStyle(element).direction === "rtl");
	const [before, next] = [await bounds(parts.nth(index - 1)), await bounds(parts.nth(index))];
	const at = (distanceOut: number) => (rtl ? next.right + distanceOut : next.left - distanceOut);
	const middle = next.top + next.height / 2;
	return {
		face: await overGround(page, team, [at(5), middle]),
		gap: await overGround(page, team, [at(1.5), middle]),
		overlap: rtl ? next.right - before.left : before.right - next.left,
	};
};

for (const dir of ["ltr", "rtl"]) {
	for (const [name, on] of Object.entries(grounds)) {
		test(`the ${name} shows between two faces in ${dir}`, async ({ colorScheme, page }) => {
			await openUI(page, on(group({ children: faces, count: 3, size: "xl" })), colorScheme, dir);
			const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
			await expect(page.getByRole("img", { name: "The team" }).locator(".baui-avatar")).toHaveCount(4);
			// Its role goes away while it hides.
			const team = page.locator(".baui-avatar-group");
			for (const index of [1, 2, 3]) {
				const { face, gap, overlap } = await beside(page, team, index);
				expect(overlap, "Overlap").toBeCloseTo(9.6, 0);
				expect(gap, "Color in the gap against the ground").toBeLessThan(6);
				// Forced colors paint every face in the color of the page.
				expect(forced || face > 6, "The face before the gap").toBe(true);
			}
		});
	}
}

const lettersToNext = async (parts: Locator, index: number, dir: string) => {
	const [letters, next] = [await textBounds(parts.nth(index)), await bounds(parts.nth(index + 1))];
	return dir === "rtl" ? letters.left - next.right : next.left - letters.right;
};

test("initials keep both letters beside the next face", async ({ colorScheme, page }) => {
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, group({ children: faces, size: "lg" }), colorScheme, dir);
		const parts = page.getByRole("img", { name: "The team" }).locator(".baui-avatar");
		for (const index of [0, 1]) {
			const room = await lettersToNext(parts, index, dir);
			expect(room, `Letters before the gap in ${dir}`).toBeGreaterThanOrEqual(2);
		}
	}
});

test("the faces and the number take the size of the group", async ({ colorScheme, page }) => {
	const sizes = [
		["sm", 24],
		["md", 32],
		["lg", 40],
		["xl", 48],
	] as const;
	const all = sizes.map(([size]) =>
		h(AvatarGroup, { "aria-label": size, children: faces, count: 7, key: size, size }),
	);
	await openUI(page, h("div", null, all, group({ children: faces, count: 7 })), colorScheme);
	for (const [name, size] of [...sizes, ["The team", 32] as const]) {
		for (const part of await page.getByRole("img", { exact: true, name }).locator(".baui-avatar").all()) {
			const { height, width } = await bounds(part);
			expect([width, height], name).toEqual([size, size]);
		}
	}
});

test("a long number widens its circle, and a hidden one leaves the last face whole", async ({ colorScheme, page }) => {
	const last = h(Avatar, { alt: "", hidden: true, key: "hidden", name: "Ines Moreau" });
	const teams = [
		group({ "aria-label": "Many", children: faces, count: "1,280" }),
		group({ "aria-label": "Few", children: [...faces, last] }),
	];
	await openUI(page, h("div", null, ...teams), colorScheme);
	const number = page.getByRole("img", { name: "Many" }).locator(".baui-avatar").last();
	const [box, text] = [await bounds(number), await textBounds(number.locator("span"))];
	expect(box.width).toBeGreaterThan(32);
	expect(box.height).toBe(32);
	expect(text.left - box.left).toBeGreaterThanOrEqual(5);
	expect(box.right - text.right).toBeGreaterThanOrEqual(5);
	const few = page.getByRole("img", { name: "Few" }).locator(".baui-avatar");
	await expect(few.nth(1)).not.toHaveCSS("mask-image", "none");
	await expect(few.nth(2)).toHaveCSS("mask-image", "none");
});
