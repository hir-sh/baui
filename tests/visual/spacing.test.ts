import { describe, expect, it } from "vitest";

import { checkSpacing, type Margin, type Measure } from "../../tools/visual/spacing.ts";

// Space steps from 1 to 48 px and the fluid tokens at 390 px wide.
const steps = [1, 2, 4, 6, 8, 10, 10.53, 12, 14, 16, 20, 20.28, 24, 32, 48];
const gap = (value: number, side = "column"): Measure => ({ label: "div.baui-row in div.baui-panel", side, value });
const margin = (value: number, initial = 16, side = "block-end"): Margin => ({
	label: "p in div.baui-panel",
	side,
	value,
	initial,
});
const check = (gaps: Measure[], margins: Margin[] = [], rem = 16) => checkSpacing({ rem, steps, gaps, margins });

describe("checkSpacing", () => {
	it("passes gaps on the token scale within half a pixel", () => {
		expect(check([0, 0.5, 1.5, 10.53, 11.5, 12.5, 20.28, 47.5, 48.5].map((value) => gap(value)))).toEqual([]);
	});

	it("names a gap off the scale and the nearest token", () => {
		expect(check([gap(27), gap(13, "row"), gap(17.06), gap(48.6), gap(17.06)])).toEqual([
			"Spacing: div.baui-row in div.baui-panel has a 27px column gap. Use a spacing token. The nearest is 24px.",
			"Spacing: div.baui-row in div.baui-panel has a 13px row gap. Use a spacing token. The nearest is 12px.",
			"Spacing: div.baui-row in div.baui-panel has a 17.1px column gap. Use a spacing token. The nearest is 16px.",
			"Spacing: div.baui-row in div.baui-panel has a 48.6px column gap. Use a spacing token. The nearest is 48px.",
		]);
	});

	it("keeps the first of two equally near tokens", () => {
		expect(check([gap(3)])).toEqual([
			"Spacing: div.baui-row in div.baui-panel has a 3px column gap. Use a spacing token. The nearest is 2px.",
		]);
	});

	it("scales the tolerance with the root size", () => {
		expect(check([gap(17)], [margin(30.9, 32)], 32)).toEqual([]);
		expect(check([gap(17.1)], [margin(31, 32)], 32)).toEqual([
			"Spacing: div.baui-row in div.baui-panel has a 17.1px column gap. Use a spacing token. The nearest is 16px.",
			"Spacing: p in div.baui-panel keeps its default 31px block-end margin. Reset it and let its parent's gap space it.",
		]);
		expect(check([], [margin(31, 32)])).toEqual([]);
	});

	it("flags default text margins and keeps deliberate ones", () => {
		expect(check([], [margin(0), margin(-16), margin(0.5, 0.5), margin(12), margin(15.4), margin(16.6)])).toEqual(
			[],
		);
		expect(
			check([], [margin(16, 16, "block-start"), margin(16.5), margin(21.44, 21.44), margin(0.51, 0.5)]),
		).toEqual([
			"Spacing: p in div.baui-panel keeps its default 16px block-start margin. Reset it and let its parent's gap space it.",
			"Spacing: p in div.baui-panel keeps its default 16.5px block-end margin. Reset it and let its parent's gap space it.",
			"Spacing: p in div.baui-panel keeps its default 21.4px block-end margin. Reset it and let its parent's gap space it.",
			"Spacing: p in div.baui-panel keeps its default 0.5px block-end margin. Reset it and let its parent's gap space it.",
		]);
	});
});
