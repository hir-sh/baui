import { expect, it } from "vitest";

import type { Box } from "../../tools/visual/corners.ts";
import { at, box, check, type Quad, smooth } from "./cornerBoxes.ts";

// Forma's phone product tile, a segmented control, a field, a select, an avatar and a table header.
const forma = (scale: number, shape: string): Box[] => [
	box("tile", [0, 0, 160, 200], `${String(22 * scale)}px`, { shape }),
	box("image", [12, 12, 148, 92], `${String(10 * scale)}px`, { ancestors: [0], shape }),
	box("button", [12, 150, 148, 190], "1600px", { ancestors: [0], role: "control", shape: "superellipse(1.14)" }),
	box("track", [0, 300, 200, 352], "1600px", { role: "group", shape: "superellipse(1.14)" }),
	box("segment", [4, 304, 100, 348], "1600px", { ancestors: [3], role: "control", shape: "superellipse(1.14)" }),
	box("field", [0, 400, 200, 448], `${String(14 * scale)}px`, { role: "field", shape }),
	box("select", [0, 460, 200, 504], "1600px", { role: "select", shape: "superellipse(1.14)" }),
	box("avatar", [0, 520, 32, 552], "50%", { role: "image", shape: "round" }),
	box("first", [0, 600, 100, 640], ["16px", "0px", "0px", "16px"], {
		siblings: [undefined, at(100, 600, 200, 640)],
		shape,
	}),
	box("last", [100, 600, 200, 640], ["0px", "16px", "16px", "0px"], { siblings: [at(0, 600, 100, 640)], shape }),
	box("sheet", [0, 888, 375, 1000], ["32px", "32px", "0px", "0px"], { shape }),
	box("arrow", [0, 900, 8, 908], "1.5px", { shape: "round" }),
	box("track", [0, 950, 42, 974], "1600px", { role: "control", shape: "round" }),
	box("knob", [3, 953, 21, 971], "50%", { ancestors: [12], shape: "round" }),
];

it("passes Forma's shapes with and without corner-shape", () => {
	expect(check(forma(smooth, "superellipse(1.4)"))).toEqual([]);
	expect(check(forma(1, "round"), false)).toEqual([]);
});

it("requires four equal corners unless an edge meets a neighbor", () => {
	expect(check([box("card", [0, 0, 100, 100], ["16px", "16px", "0px", "16px"])])).toEqual([
		"Corner: card has a square bottom-right corner on a free edge. Round all four.",
	]);
	expect(
		check([box("card", [0, 0, 100, 100], ["16px", "16px", "0px", "16px"], { siblings: [at(0, 101, 100, 150)] })]),
	).toEqual([]);
	expect(
		check([
			box("card", [0, 0, 100, 100], ["16px", "16px", "0px", "16px"], {
				siblings: [undefined, at(99, 50, 150, 150)],
			}),
		]),
	).toEqual([]);
	const corner = (rect: Quad<number>, radii: Quad<string>, siblings: Box["siblings"] = []) =>
		check([box("card", rect, radii, { siblings })]).length;
	const topLeft = ["0px", "16px", "16px", "16px"] as const;
	const bottomRight = ["16px", "16px", "0px", "16px"] as const;
	expect(corner([0, 0, 100, 100], bottomRight, [at(200, 100, 300, 150)])).toBe(1);
	expect(corner([0, 0, 100, 100], bottomRight, [at(0, 102, 100, 150)])).toBe(1);
	expect(corner([0, 900, 100, 999], bottomRight)).toBe(0);
	expect([corner([0, 900, 100, 998], bottomRight), corner([0, 1100, 100, 1200], bottomRight)]).toEqual([1, 1]);
	expect(corner([899, 0, 999, 100], bottomRight)).toBe(0);
	expect([corner([898, 0, 998, 100], bottomRight), corner([1100, 0, 1200, 100], bottomRight)]).toEqual([1, 1]);
	expect(corner([1, 1, 100, 100], topLeft)).toBe(0);
	expect(corner([2, 2, 100, 100], topLeft)).toBe(1);
	expect(corner([10, 10, 110, 110], topLeft, [at(10, 0, 110, 10)])).toBe(0);
	expect(corner([10, 10, 110, 110], topLeft, [at(0, 10, 9, 110)])).toBe(0);
	expect(corner([10, 10, 110, 110], topLeft, [at(0, 10, 8, 110)])).toBe(1);
	expect(corner([10, 10, 110, 110], topLeft, [at(0, 120, 10, 200)])).toBe(1);
	expect(check([box("card", [0, 0, 100, 100], ["16px", "16px", "14.5px", "16px"])])).toEqual([
		"Corner: card has unequal corners 16px 16px 14.5px 16px. Use one radius.",
	]);
	expect(check([box("card", [0, 0, 100, 100], ["16px", "16px", "15.5px", "16px"])])).toEqual([]);
	expect(check([box("card", [0, 0, 100, 100], "16px 12px")])).toEqual([
		"Corner: card has unequal corners 16px/12px 16px/12px 16px/12px 16px/12px. Use one radius.",
	]);
	expect(check([box("oval", [0, 0, 100, 50], "50%", { shape: "round" })])).toEqual([
		"Corner: oval has unequal corners 50px/25px 50px/25px 50px/25px 50px/25px. Use one radius.",
	]);
});

it("gives text fields the field radius and select triggers the pill shape", () => {
	expect(check([box("input", [0, 0, 200, 48], "1600px", { role: "field", shape: "superellipse(1.14)" })])).toEqual([
		"Corner: input is a text field. Use --baui-radius, 14px before smoothing.",
	]);
	expect(check([box("input", [0, 0, 200, 48], `${String(12.9 * smooth)}px`, { role: "field" })])).toEqual([
		"Corner: input is a text field. Use --baui-radius, 14px before smoothing.",
	]);
	expect(check([box("input", [0, 0, 200, 48], `${String(13.1 * smooth)}px`, { role: "field" })])).toEqual([]);
	expect(check([box("input", [0, 0, 400, 96], "28px", { role: "field", shape: "round" })], false, 32)).toEqual([]);
	expect(check([box("select", [0, 0, 200, 48], "17.75px", { role: "select" })])).toEqual([
		"Corner: select is a select trigger. Use the pill shape.",
	]);
});

it("keeps pills to controls and short labels", () => {
	const pill = { shape: "superellipse(1.14)" };
	expect(check([box("card", [0, 0, 300, 57], "1600px", pill)])).toEqual([
		"Corner: card is a 57px tall pill. Give content a surface radius.",
	]);
	expect(check([box("card", [0, 0, 300, 56], "1600px", pill)])).toEqual([]);
	expect(check([box("dock", [0, 0, 300, 66], "1600px", { ...pill, role: "group" })])).toEqual([]);
	expect(check([box("card", [0, 0, 300, 100], "1600px", pill)], false, 32)).toEqual([]);
});

it("matches corner-shape to the family where browsers support it", () => {
	expect(check([box("card", [0, 0, 100, 100], "16px", { shape: "round" })])).toEqual([
		"Corner: card is a surface with corner-shape round. Use superellipse(1.4).",
	]);
	expect(check([box("badge", [0, 0, 80, 28], "1600px", { shape: "superellipse(1.4)" })])).toEqual([
		"Corner: badge is a pill with corner-shape superellipse(1.4). Use superellipse(1.14) or round.",
	]);
	expect(check([box("dot", [0, 0, 8, 8], "50%", { shape: "superellipse(1.4)" })])).toEqual([
		"Corner: dot is a circle with corner-shape superellipse(1.4). Use round or superellipse(1.14).",
	]);
	expect(check([box("dot", [0, 0, 9, 8], "1600px", { shape: "superellipse(2)" })])).toEqual([
		"Corner: dot is a circle with corner-shape superellipse(2). Use round or superellipse(1.14).",
	]);
	const tile = box("tile", [8, 8, 50, 50], `${String(8 * smooth)}px`, { ancestors: [0] });
	const chip = box("chip", [0, 200, 60, 224], "1600px", { shape: "round" });
	expect(check([box("card", [0, 0, 100, 100], "16px", { shape: "superellipse(1.14)" }), tile, chip])).toEqual([
		"Corner: card is a surface with corner-shape superellipse(1.14). Use superellipse(1.4).",
	]);
	expect(check([box("card", [0, 0, 100, 100], "16px", { shape: "round" })], false)).toEqual([]);
	expect(check([box("arrow", [0, 0, 10, 10], "3.9px", { shape: "round" })])).toEqual([]);
	expect(check([box("arrow", [0, 0, 10, 10], "4px", { shape: "round" })])).toEqual([
		"Corner: arrow is a surface with corner-shape round. Use superellipse(1.4).",
	]);
});

it("derives a card's radius from the inset and radius of the shape inside", () => {
	// The file row that looked squarer than Forma: 8px around a 10px icon tile needs 18px.
	const icon = box("icon", [8, 8, 52, 52], `${String(10 * smooth)}px`, { ancestors: [0] });
	expect(check([box("row", [0, 0, 300, 60], `${String(14 * smooth)}px`), icon])).toEqual([
		"Corner: row has a 14px top-left radius. Expected inset 8px + inner 10px = 18px around icon.",
		"Corner: row has a 14px bottom-left radius. Expected inset 8px + inner 10px = 18px around icon.",
	]);
	const fallback = (radius: string) =>
		check(
			[
				box("row", [0, 0, 300, 60], radius, { shape: "round" }),
				{ ...icon, radii: ["10px", "10px", "10px", "10px"] },
			],
			false,
		);
	expect(fallback("17px")).toEqual([]);
	expect(fallback("19px")).toEqual([]);
	expect(fallback("16.9px")).toEqual([
		"Corner without corner-shape: row has a 16.9px top-left radius. Expected inset 8px + inner 10px = 18px around icon.",
		"Corner without corner-shape: row has a 16.9px bottom-left radius. Expected inset 8px + inner 10px = 18px around icon.",
	]);
	expect(fallback("19.1px")).toHaveLength(2);
});

it("caps a card at 2rem and accepts any inset between uneven sides", () => {
	const panel = (radius: number, inset: number, rem = 16) =>
		check(
			[
				box("panel", [0, 0, 375, 400], `${String(radius)}px`, { shape: "round" }),
				box("tile", [inset, inset, 200, 200], "22px", { ancestors: [0], shape: "round" }),
			],
			false,
			rem,
		);
	expect(panel(28.5, 20.5)).toEqual([
		"Corner without corner-shape: panel has a 28.5px top-left radius. Expected inset 20.5px + inner 22px = 32px, capped at 2rem around tile.",
	]);
	expect(panel(32, 20.5)).toEqual([]);
	expect(panel(64, 41, 32)).toEqual([]);
	const toast = (radius: string) =>
		check(
			[
				box("toast", [0, 0, 300, 100], radius, { shape: "round" }),
				box("tile", [16, 8, 100, 50], "10px", { ancestors: [0], shape: "round" }),
			],
			false,
		);
	expect(toast("17px")).toEqual([]);
	expect(toast("27px")).toEqual([]);
	expect(toast("16.9px")).toHaveLength(1);
	expect(toast("27.1px")).toHaveLength(1);
});

it("only follows inner shapes of the same kind that sit in the corner", () => {
	const inside = (rect: Quad<number>, extra: Partial<Box> = {}) =>
		check(
			[
				box("card", [0, 0, 300, 300], "8px", { shape: "round" }),
				box("inner", rect, "14px", { ancestors: [0], shape: "round", ...extra }),
			],
			false,
		);
	const square = { radii: ["0px", "14px", "14px", "14px"], siblings: [at(4, 0, 100, 4)] } as const;
	// Too far, too uneven, poking out, square there, a pill, in a line of text or not inside at all.
	expect(inside([33, 33, 100, 100])).toEqual([]);
	expect(inside([2, 11, 100, 100])).toEqual([]);
	expect(inside([-1, 4, 100, 100])).toEqual([]);
	expect(inside([4, 4, 100, 100], square)).toEqual([]);
	expect(inside([4, 4, 100, 40], { radii: ["1600px", "1600px", "1600px", "1600px"] })).toEqual([]);
	expect(inside([4, 4, 100, 100], { inText: true })).toEqual([]);
	expect(inside([4, 4, 100, 100], { ancestors: [] })).toEqual([]);
	// A bar too short for its radius reads as a capsule, like a skeleton text line.
	expect(inside([4, 4, 100, 31.9])).toEqual([]);
	expect(inside([4, 4, 100, 32])).toHaveLength(1);
	expect(inside([32, 32, 100, 100])).toHaveLength(1);
	expect(inside([2, 10, 100, 100])).toHaveLength(1);
	expect(inside([-0.5, 4, 100, 100])).toHaveLength(1);
	expect(inside([4, 4, 100, 100], { ...square, radii: ["0.6px", "14px", "14px", "14px"] })).toHaveLength(2);
});

it("follows the outermost of inner shapes that share a corner", () => {
	const card = box("card", [0, 0, 300, 300], "20px", { shape: "round" });
	const tile = box("tile", [12, 12, 150, 80], "10px", { ancestors: [0], shape: "round" });
	expect(check([card, tile, { ...tile, label: "image", ancestors: [0, 1] }], false)).toEqual([
		"Corner without corner-shape: card has a 20px top-left radius. Expected inset 12px + inner 10px = 22px around tile.",
	]);
});

it("checks pill groups, also once they wrap, without the card cap and skips short cards and circles", () => {
	const track = box("track", [0, 0, 200, 52], "1600px", { role: "group", shape: "superellipse(1.14)" });
	expect(
		check([
			track,
			box("segment", [4, 4, 100, 40], "1600px", { ancestors: [0], role: "control", shape: "superellipse(1.14)" }),
		]),
	).toEqual(["Corner: track has a 26px top-left radius. Expected inset 4px + inner 18px = 22px around segment."]);
	const dock = box("dock", [0, 0, 300, 132], "33px", { shape: "superellipse(1.14)" });
	const tab = box("tab", [6, 6, 100, 60], "99px", { ancestors: [0], role: "control", shape: "superellipse(1.14)" });
	expect(check([dock, tab, box("badge", [6, 70, 40, 90], "4px", { ancestors: [0] })])).toEqual([]);
	const bar = box("bar", [4, 4, 100, 40], "30px", { ancestors: [0], shape: "round" });
	expect(check([{ ...track, shape: "round" }, bar], false)).toEqual([
		"Corner without corner-shape: track has a 26px top-left radius. Expected inset 4px + inner 18px = 22px around bar.",
	]);
	const short = box("report", [0, 0, 300, 72], `${String(32 * smooth)}px`);
	expect(check([short, box("tile", [12, 12, 60, 60], "4px", { ancestors: [0] })])).toEqual([]);
	const avatar = box("avatar", [0, 0, 40, 40], "50%", { shape: "round" });
	expect(check([avatar, box("ring", [2, 2, 38, 38], "50%", { ancestors: [0], shape: "round" })])).toEqual([]);
});
