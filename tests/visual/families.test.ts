import { describe, expect, it } from "vitest";

import { besideAction, checkFamily, type Member, type Metrics } from "../../tools/visual/families.ts";

const select: Metrics = {
	label: "select.baui-select",
	chevron: "mask 1x2 15x15",
	radius: -1,
	height: 48,
	single: true,
	padding: [8, 40, 8, 16],
	centering: 0,
};
const member = (change: Partial<Member> = {}): Member => ({
	...select,
	label: "summary in details.baui-disclosure",
	traits: ["chevron", "radius", "height", "padding", "centering"],
	...change,
});

describe("checkFamily", () => {
	it("passes a member that matches its reference", () => {
		expect(checkFamily(member(), select)).toEqual([]);
		expect(
			checkFamily(member({ height: 48.5, padding: [8.5, 39.5, 8, 16], centering: 1, radius: -1 }), select),
		).toEqual([]);
		expect(checkFamily(member({ radius: 14.5 }), { ...select, radius: 14 })).toEqual([]);
	});

	it("names each trait that differs", () => {
		expect(
			checkFamily(
				member({ chevron: "border 2px 8x8", radius: 14, height: 44, padding: [8, 16, 8, 16], centering: -2 }),
				select,
			),
		).toEqual([
			"Family: summary in details.baui-disclosure draws its chevron as border 2px 8x8, not mask 1x2 15x15, has a 14px radius, not a pill radius, is 44px tall, not 48px, has 8px 16px 8px 16px padding, not 8px 40px 8px 16px, unlike select.baui-select.",
			"Family: summary in details.baui-disclosure sets its text 2px above the middle. Center it.",
		]);
		expect(checkFamily(member({ radius: 0 }), { ...select, radius: -1 })).toEqual([
			"Family: summary in details.baui-disclosure has a 0px radius, not a pill radius, unlike select.baui-select.",
		]);
		expect(checkFamily(member({ radius: -1 }), { ...select, radius: 14.2 })).toEqual([
			"Family: summary in details.baui-disclosure has a pill radius, not a 14.2px radius, unlike select.baui-select.",
		]);
	});

	it("uses the edge of each tolerance", () => {
		expect(checkFamily(member({ height: 48.6 }), select)).toHaveLength(1);
		expect(checkFamily(member({ height: 47.4 }), select)).toHaveLength(1);
		expect(checkFamily(member({ centering: 1.1 }), select)).toHaveLength(1);
		expect(checkFamily(member({ centering: -1.1 }), select)).toHaveLength(1);
		expect(checkFamily(member({ padding: [8, 40, 8, 16.6] }), select)).toHaveLength(1);
		expect(checkFamily(member({ padding: [8, 40, 8] }), select)).toHaveLength(1);
		expect(checkFamily(member({ padding: [8, 40, 8, 16, 0] }), select)).toHaveLength(1);
	});

	it("lets a wrapped label keep the corner of one line, but no smaller one", () => {
		expect(checkFamily(member({ radius: 23.5, single: false }), select)).toEqual([]);
		expect(checkFamily(member({ radius: 32.5, single: false }), select)).toEqual([]);
		const issue = (radius: number, limit = "a pill radius") => [
			`Family: summary in details.baui-disclosure has a ${String(radius)}px radius, not ${limit}, unlike select.baui-select.`,
		];
		expect(checkFamily(member({ radius: 23.4, single: false }), select)).toEqual(issue(23.4));
		expect(checkFamily(member({ radius: 32.5 }), select)).toEqual(issue(32.5));
		expect(checkFamily(member({ radius: 32.5, single: false }), { ...select, radius: 0 })).toEqual(
			issue(32.5, "a 0px radius"),
		);
	});

	it("compares heights only between single lines", () => {
		expect(checkFamily(member({ height: 80, single: false }), select)).toEqual([]);
		expect(checkFamily(member({ height: 80 }), { ...select, single: false })).toEqual([]);
	});

	it("compares only the member's traits", () => {
		expect(
			checkFamily(member({ traits: ["chevron"], radius: 3, height: 9, padding: [], centering: 9 }), select),
		).toEqual([]);
		expect(checkFamily(member({ traits: [], chevron: "none" }), select)).toEqual([]);
	});
});

describe("besideAction", () => {
	const input = { ...select, height: 50.2, padding: [12.5, 16, 12.5, 16] };
	const action = { ...select, label: "button.baui-action", height: 44 };

	it("expects a field beside an action at the action's height, with less room around its text", () => {
		const expected = besideAction(input, action, true);
		expect(checkFamily(member({ height: 44, padding: [9.4, 16, 9.4, 16] }), expected)).toEqual([]);
		expect(checkFamily(member({ height: 50.2, padding: [12.5, 16, 12.5, 16] }), expected)).toEqual([
			"Family: summary in details.baui-disclosure is 50.2px tall, not 44px, has 12.5px 16px 12.5px 16px padding, not 9.4px 16px 9.4px 16px, unlike select.baui-select beside button.baui-action.",
		]);
	});

	it("keeps a select's padding, and compares its height where the reference wraps", () => {
		const expected = besideAction({ ...select, height: 105.2, single: false }, action, false);
		expect(checkFamily(member({ height: 44 }), expected)).toEqual([]);
		expect(checkFamily(member({ height: 50.2 }), expected)).toEqual([
			"Family: summary in details.baui-disclosure is 50.2px tall, not 44px, unlike select.baui-select beside button.baui-action.",
		]);
	});
});

describe("checkFamily centering", () => {
	it("names text off center even when the reference is off too", () => {
		const issue = "Family: summary in details.baui-disclosure sets its text 5.9px below the middle. Center it.";
		expect(checkFamily(member({ centering: 5.85 }), { ...select, centering: 5.85 })).toEqual([issue]);
		expect(checkFamily(member({ centering: -1 }), { ...select, centering: 5.85 })).toEqual([]);
	});
});
