import { describe, expect, it } from "vitest";

import { checkTints, type Painted, type Tinted, type Tints } from "../../tools/visual/tints.ts";

const fill = (label: string, size = 48): Painted => ({ label, size });
const tint = (label: string, meaning = true, forced = 1): Tinted => ({ label, meaning, forced });
const check = ({ accents = [], rem = 16, solid = [], tinted = [] }: Partial<Tints>) =>
	checkTints({ accents, rem, solid, tinted });

describe("checkTints", () => {
	it("passes one accent fill, paired tints and marks without text", () => {
		expect(
			check({
				accents: [fill("div.baui-hero"), fill("span.baui-now", 2), fill("i.baui-dot", 15.9)],
				tinted: [tint("span.baui-chip"), tint("span.baui-tile", true, 1.5)],
			}),
		).toEqual([]);
	});

	it("counts fills a rem across, at the current root size", () => {
		expect(check({ accents: [fill("div.baui-hero"), fill("i.baui-dot", 16)] })).toEqual([
			"Color: div.baui-hero, i.baui-dot fill with the accent. Keep one hero card or confirm action per screen.",
		]);
		expect(check({ accents: [fill("div.baui-hero"), fill("i.baui-dot", 31.9)], rem: 32 })).toEqual([]);
	});

	it("names tints without a word or an icon, text on solid tones and missing forced borders", () => {
		expect(
			check({
				solid: ["span.baui-flag in div.baui-row"],
				tinted: [
					tint("span.baui-swatch", false),
					tint("span.baui-plain", true, 0),
					tint("span.baui-thin", true, 0.5),
					tint("span.baui-swatch", false),
				],
			}),
		).toEqual([
			"Color: span.baui-swatch is tinted without a word or an icon. Add one so color never stands alone.",
			"Color: span.baui-flag in div.baui-row puts text on a solid tone. Use the tone's surface with its ink, or --baui-ink.",
			"Color: span.baui-plain has no border in forced colors. Add 1px solid CanvasText there.",
			"Color: span.baui-thin has no border in forced colors. Add 1px solid CanvasText there.",
		]);
	});
});
