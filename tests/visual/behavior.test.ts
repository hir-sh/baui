import { describe, expect, it } from "vitest";

import {
	added,
	checkAnchor,
	checkFieldStates,
	checkInsets,
	checkQuiet,
	type FieldStates,
	type Ring,
} from "../../tools/visual/behavior.ts";

const red = "rgba(155, 56, 46, 255)";
const violet = "rgba(73, 54, 187, 255)";
const ring = (width: number, color = violet, kind = "outline", offset = 0): Ring => ({ kind, width, color, offset });
const states = (change: Partial<FieldStates> = {}) =>
	checkFieldStates({
		label: "input.baui-input",
		hover: [ring(2)],
		focus: [ring(2)],
		invalid: [ring(2, red)],
		invalidHover: [ring(2, red)],
		invalidFocus: [ring(2, red)],
		error: red,
		...change,
	});
const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe("added", () => {
	it("keeps the outlines a state adds to the ones at rest", () => {
		const border = ring(1, "rgba(0, 0, 0, 255)", "border");
		expect(added([border, ring(2)], [border])).toEqual([ring(2)]);
		expect(added([ring(1.6, violet, "border")], [ring(1, violet, "border")])).toEqual([
			ring(1.6, violet, "border"),
		]);
		expect(added([ring(1.5, violet, "border")], [ring(1, violet, "border")])).toEqual([]);
		expect(added([ring(2)], [ring(2), ring(1, red, "border")])).toEqual([]);
	});
});

describe("checkFieldStates", () => {
	it("passes one outline for hover and focus, and one error outline as wide", () => {
		expect(states()).toEqual([]);
		expect(states({ invalid: [ring(2.5, red)], invalidFocus: [ring(1.5, red)] })).toEqual([]);
	});

	it("asks hover to use the focus outline", () => {
		expect(states({ hover: [] })).toEqual([
			`State: input.baui-input shows no outline on hover and 2px outline ${violet} on focus. Hover uses the focus outline.`,
		]);
		for (const hover of [
			[ring(2, red)],
			[ring(2, violet, "border")],
			[ring(2.6)],
			[ring(2, violet, "outline", 1)],
		]) {
			expect(states({ hover })).toHaveLength(1);
		}
		expect(states({ hover: [ring(2), ring(2)] })).toHaveLength(1);
		expect(states({ hover: [], focus: [], invalid: [ring(0.4, red)] })[0]).toBe(
			"State: input.baui-input shows no outline on hover and no outline on focus. Hover uses the focus outline.",
		);
		expect(states({ hover: [ring(2.5)] })).toEqual([]);
	});

	it("asks for exactly one error outline when invalid, also when hovered or focused", () => {
		expect(states({ invalid: [ring(2, red), ring(2)] })).toEqual([
			`State: input.baui-input shows 2px outline ${red} + 2px outline ${violet} when invalid. Show one ${red} outline.`,
		]);
		expect(states({ invalid: [] })).toEqual([
			`State: input.baui-input shows no outline when invalid. Show one ${red} outline.`,
		]);
		expect(states({ invalidFocus: [ring(2), ring(1, red, "border")] })).toEqual([
			`State: input.baui-input shows 2px outline ${violet} + 1px border ${red} when invalid and focused. Show one ${red} outline.`,
		]);
		expect(states({ invalidHover: [ring(2, red), ring(2)] })).toEqual([
			`State: input.baui-input shows 2px outline ${red} + 2px outline ${violet} when invalid and hovered. Show one ${red} outline.`,
		]);
		expect(states({ invalid: [ring(2)] })).toEqual([
			`State: input.baui-input shows 2px outline ${violet} when invalid. Show one ${red} outline.`,
		]);
	});

	it("asks the error outline to match the focus outline's width", () => {
		expect(states({ invalid: [ring(1, red, "border")] })).toEqual([
			"State: input.baui-input has a 1px error outline when invalid. Use the focus outline's 2px.",
		]);
		expect(states({ invalidFocus: [ring(2.6, red)] })).toEqual([
			"State: input.baui-input has a 2.6px error outline when invalid and focused. Use the focus outline's 2px.",
		]);
		expect(states({ hover: [], focus: [], invalid: [ring(0.6, red)], invalidHover: [ring(0.5, red)] })).toEqual([
			expect.stringContaining("shows no outline on hover and no outline on focus"),
			"State: input.baui-input has a 0.6px error outline when invalid. Use the focus outline's 0px.",
			"State: input.baui-input has a 2px error outline when invalid and focused. Use the focus outline's 0px.",
		]);
	});
});

describe("checkInsets", () => {
	const box = rect(10, 20, 110, 64);
	const room = rect(12, 0, 12, 0);
	const at = (left: number, top: number, right: number, bottom: number) =>
		rect(left + 10, top + 20, right + 10, bottom + 20);

	it("passes even room on opposite sides", () => {
		expect(checkInsets("label.baui-choice", { box, content: at(12, 12, 88, 32), room })).toEqual([]);
		expect(checkInsets("label.baui-choice", { box, content: at(12, 12, 86, 30), room })).toEqual([]);
	});

	it("counts the padding at a side with free space, in either direction", () => {
		expect(checkInsets("summary", { box, content: at(12, 12, 40, 32), room })).toEqual([]);
		expect(checkInsets("summary", { box, content: at(60, 12, 88, 32), room })).toEqual([]);
		expect(checkInsets("summary", { box, content: at(12, 12, 40, 32), room: rect(12, 0, 30, 0) })).toEqual([
			"Hover: summary has uneven room around its content on hover (12px 30px 12px 12px). Match opposite sides.",
		]);
		expect(checkInsets("summary", { box, content: at(60, 12, 88, 32), room: rect(30, 0, 12, 0) })).toEqual([
			"Hover: summary has uneven room around its content on hover (12px 12px 12px 30px). Match opposite sides.",
		]);
		expect(checkInsets("summary", { box, content: at(12, 4, 88, 20), room: rect(12, 4, 12, 4) })).toEqual([
			"Hover: summary has uneven room around its content on hover (4px 12px 24px 12px). Match opposite sides.",
		]);
	});

	it("lets a calendar day leave free space below its date", () => {
		const day = { box, content: at(12, 10, 88, 20), fromTop: true };
		expect(checkInsets("td", { ...day, room: rect(12, 30, 12, 6) })).toEqual([]);
		expect(checkInsets("td", { ...day, fromTop: false, room: rect(12, 30, 12, 6) })).toHaveLength(1);
		expect(checkInsets("td", { ...day, room: rect(12, 30, 12, 13) })).toEqual([
			"Hover: td has uneven room around its content on hover (10px 12px 13px 12px). Match opposite sides.",
		]);
		expect(checkInsets("td", { ...day, content: at(12, 10, 88, 44), room })).toHaveLength(1);
	});

	it("names content that touches an edge", () => {
		expect(checkInsets("label.baui-choice", { box, content: at(0.4, 12, 88, 32), room })).toEqual([
			"Hover: label.baui-choice content touches the edge of its hover background (12px 12px 12px 0.4px). Keep room on every side.",
		]);
		expect(checkInsets("label.baui-choice", { box, content: at(0.5, 12, 99.5, 32), room })).toEqual([]);
		expect(checkInsets("th", { box, content: at(12, 0, 88, 44), room })).toHaveLength(1);
	});

	it("measures the clear space around a chevron only for touching", () => {
		const content = at(12, 12, 88, 32);
		expect(checkInsets("li", { box, content, room, whole: at(8, 12, 88, 32) })).toEqual([]);
		expect(checkInsets("li", { box, content, room, whole: at(0, 12, 88, 32) })).toEqual([
			"Hover: li content touches the edge of its hover background (12px 12px 12px 0px). Keep room on every side.",
		]);
	});

	it("names uneven room", () => {
		expect(checkInsets("label.baui-choice", { box, content: at(12, 9.9, 88, 32), room })).toEqual([
			"Hover: label.baui-choice has uneven room around its content on hover (9.9px 12px 12px 12px). Match opposite sides.",
		]);
		expect(checkInsets("label.baui-choice", { box, content: at(12, 10, 88, 32), room })).toEqual([]);
		expect(
			checkInsets("label.baui-choice", { box, content: at(12, 12, 84.9, 32), room: rect(12, 0, 15.1, 0) }),
		).toHaveLength(1);
	});
});

describe("checkAnchor", () => {
	const trigger = rect(100, 100, 180, 144);

	it("passes an overlay above, below or beside its trigger", () => {
		expect(checkAnchor("button", trigger, rect(80, 152, 280, 300))).toEqual([]);
		expect(checkAnchor("button", trigger, rect(80, 0, 280, 76))).toEqual([]);
		expect(checkAnchor("button", trigger, rect(204, 90, 320, 200))).toEqual([]);
		expect(checkAnchor("button", trigger, rect(0, 120, 76, 130))).toEqual([]);
	});

	it("names an overlay away from its trigger", () => {
		expect(checkAnchor("button.baui-action", trigger, rect(40, 336.8, 350, 500))).toEqual([
			"Overlay: button.baui-action opens 0px across and 192.8px down from its trigger. Anchor it to the trigger.",
		]);
		expect(checkAnchor("button", trigger, rect(80, 168.1, 280, 300))).toHaveLength(1);
		expect(checkAnchor("button", trigger, rect(204.1, 90, 320, 200))).toHaveLength(1);
		expect(checkAnchor("button", trigger, rect(180, 152, 280, 300))).toHaveLength(1);
		expect(checkAnchor("button", trigger, rect(204, 144, 320, 200))).toEqual([
			"Overlay: button opens 24px across and 0px down from its trigger. Anchor it to the trigger.",
		]);
	});
});

describe("checkAnchor on top of the trigger", () => {
	const trigger = rect(100, 100, 180, 144);

	it("names an overlay that covers the middle of its trigger", () => {
		for (const overlay of [rect(20, 60, 300, 400), rect(139, 121, 141, 123)]) {
			expect(checkAnchor("button.baui-action", trigger, overlay)).toEqual([
				"Overlay: button.baui-action opens on top of its trigger. Anchor it beside the trigger.",
			]);
		}
	});

	it("lets an overlay cover an edge of its trigger, up to the middle", () => {
		for (const overlay of [
			rect(140, 60, 300, 400),
			rect(20, 60, 140, 400),
			rect(20, 122, 300, 400),
			rect(20, 60, 300, 122),
		]) {
			expect(checkAnchor("button", trigger, overlay)).toEqual([]);
		}
	});
});

describe("checkQuiet", () => {
	it("passes a quiet story and one that opens on purpose", () => {
		expect(checkQuiet([], {})).toEqual([]);
		for (const key of ["open", "defaultOpen", "highlighted", "defaultHighlighted"]) {
			expect(checkQuiet(["div.baui-tooltip"], { [key]: true })).toEqual([]);
			expect(checkQuiet(["div.baui-tooltip"], { [key]: 0 })).toEqual([]);
		}
	});

	it("names an overlay or highlight shown at rest", () => {
		expect(checkQuiet(["div.baui-chart-peak"], { peakIndex: 3 })).toEqual([
			"Rest: div.baui-chart-peak shows before any interaction. Open it on interaction or from a prop.",
		]);
		for (const value of [false, undefined, null]) {
			expect(checkQuiet(["div"], { open: value })).toHaveLength(1);
		}
		expect(checkQuiet(["div"], { open: true, peakIndex: 3 })).toEqual([]);
		for (const key of ["opened", "reopen", "onOpen", "showLegend", "visible", "highlight"]) {
			expect(checkQuiet(["div"], { [key]: true })).toHaveLength(1);
		}
	});
});
