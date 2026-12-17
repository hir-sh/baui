import { expect, it } from "vitest";

import type { Box } from "../../tools/visual/corners.ts";
import { at, box, check, type Quad, smooth } from "./cornerBoxes.ts";

// A smoothed surface radius that reads as the given round radius.
const curve = (radius: number) => `${String(radius * smooth)}px`;

it("reads percentages and shrinks overlapping radii like the browser", () => {
	expect(check([box("card", [0, 0, 200, 100], "10%")])).toEqual([
		"Corner: card has unequal corners 20px/10px 20px/10px 20px/10px 20px/10px. Use one radius.",
	]);
	expect(check([box("tab", [0, 0, 100, 100], ["80px", "80px", "10px", "10px"])])).toEqual([
		"Corner: tab has unequal corners 50px 50px 6.3px 6.3px. Use one radius.",
	]);
	expect(check([box("side", [0, 0, 100, 100], ["10px", "80px", "80px", "10px"])])).toEqual([
		"Corner: side has unequal corners 6.3px 50px 50px 6.3px. Use one radius.",
	]);
	// One corner that asks for the whole side does not make a pill.
	expect(check([box("flag", [0, 0, 200, 40], ["40px", "8px", "8px", "8px"])])).toEqual([
		"Corner: flag has unequal corners 33.3px 6.7px 6.7px 6.7px. Use one radius.",
	]);
});

it("makes a pill or circle of radii that reach the short side", () => {
	const dot = box("dot", [0, 0, 40, 40], "40px", { shape: "round" });
	const chip = box("chip", [0, 100, 100, 150], "60px", { shape: "round" });
	expect(check([dot, chip, box("avatar", [0, 200, 100, 300], "50%", { shape: "round" })])).toEqual([]);
	// A sheet on the bottom edge still shows its shape at the top.
	expect(check([box("sheet", [0, 900, 375, 1000], ["16px", "16px", "0px", "0px"], { shape: "round" })])).toEqual([
		"Corner: sheet is a surface with corner-shape round. Use superellipse(1.4).",
	]);
});

it("treats 0.5px or less as square and names every loose corner", () => {
	expect(check([box("card", [10, 10, 110, 110], ["16px", "16px", "0.5px", "16px"])])).toEqual([
		"Corner: card has a square bottom-right corner on a free edge. Round all four.",
	]);
	expect(check([box("cut", [10, 10, 110, 110], ["0px", "16px", "0px", "16px"])])).toEqual([
		"Corner: cut has a square top-left, bottom-right corner on a free edge. Round all four.",
	]);
	expect(check([box("tag", [10, 10, 110, 110], ["16px 15.5px", "20px", "20px", "20px"])])).toEqual([
		"Corner: tag has unequal corners 16px 20px 20px 20px. Use one radius.",
	]);
});

it("counts a neighbor only along the edge it shares", () => {
	const corner = (rect: Quad<number>, radii: Quad<string>, siblings: Box["siblings"] = []) =>
		check([box("card", rect, radii, { siblings })]).length;
	const bottomRight = ["16px", "16px", "0px", "16px"] as const;
	const topLeft = ["0px", "16px", "16px", "16px"] as const;
	expect([
		corner([0, 0, 100, 100], bottomRight, [at(100, 100, 200, 150)]),
		corner([100, 0, 200, 100], bottomRight, [at(0, 100, 100, 150)]),
		corner([0, 100, 100, 200], bottomRight, [at(100, 0, 200, 100)]),
		corner([50, 1, 150, 100], topLeft),
		corner([1, 50, 100, 150], topLeft),
	]).toEqual([1, 1, 1, 0, 0]);
});

it("allows a field 1px off the field radius and rejects a pill field", () => {
	expect(check([box("field", [0, 0, 200, 48], "15px", { role: "field" })], false)).toEqual([]);
	const search = box("search", [0, 0, 200, 28], "1600px", { role: "field", shape: "superellipse(1.14)" });
	expect(check([search])).toEqual(["Corner: search is a text field. Use --baui-radius, 14px before smoothing."]);
});

it("measures the inset from each side of a parent anywhere on the page", () => {
	const tile = box("tile", [108, 108, 292, 200], curve(10), { ancestors: [0] });
	expect(check([box("panel", [100, 100, 300, 300], curve(14)), tile])).toEqual([
		"Corner: panel has a 14px top-left radius. Expected inset 8px + inner 10px = 18px around tile.",
		"Corner: panel has a 14px top-right radius. Expected inset 8px + inner 10px = 18px around tile.",
	]);
});

it("follows the inner shape whose farther side is closest", () => {
	const deep = box("tile", [30, 36, 170, 164], curve(10), { ancestors: [0] });
	expect(check([box("card", [0, 0, 200, 200], curve(20)), deep])).toEqual([]);
	const wide = box("wide", [4, 10, 150, 150], curve(10), { ancestors: [0] });
	const tile = box("tile", [6, 8, 150, 150], curve(10), { ancestors: [0] });
	expect(check([box("card", [0, 0, 300, 300], curve(20)), wide, tile])).toEqual([
		"Corner: card has a 20px top-left radius. Expected inset 6px + inner 10px = 16px around tile.",
	]);
	const line = box("line", [8, 8, 92, 92], "0.5px", { ancestors: [0] });
	expect(check([box("card", [0, 0, 100, 100], curve(16)), line])).toEqual([
		"Corner: line has a square top-left, top-right, bottom-right, bottom-left corner on a free edge. Round all four.",
	]);
});

it("lets pills and knobs set a group's radius past 2rem and leaves circles alone", () => {
	const knob = box("knob", [3, 3, 21, 21], "50%", { ancestors: [0], shape: "round" });
	expect(check([box("switch", [0, 0, 42, 30], "1600px", { role: "control", shape: "round" }), knob])).toEqual([
		"Corner: switch has a 15px top-left radius. Expected inset 3px + inner 9px = 12px around knob.",
	]);
	const badge = box("badge", [2, 2, 20, 20], curve(5), { ancestors: [0] });
	expect(check([box("avatar", [0, 0, 40, 40], "50%", { shape: "round" }), badge])).toEqual([]);
	const pill = { role: "group", shape: "superellipse(1.14)" };
	const segment = box("segment", [10, 10, 100, 64], "1600px", { ...pill, ancestors: [0], role: "control" });
	expect(check([box("track", [0, 0, 300, 74], "1600px", pill), segment])).toEqual([]);
});
