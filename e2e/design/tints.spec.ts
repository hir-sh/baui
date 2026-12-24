import { inspectTints } from "../../tools/visual/paint.ts";
import { expect, openFixture, test } from "../fixture.ts";

test("Color checks pass one hero and paired tints and name the rest", async ({ page }) => {
	await openFixture(page, new URL("./tints.html", import.meta.url), [
		new URL("./tints.css", import.meta.url),
		new URL("../../src/tokens/theme.css", import.meta.url),
		new URL("../../src/tokens/tones.css", import.meta.url),
		new URL("../../src/tokens/internal.css", import.meta.url),
		// Tones reuse the status fills and inks from records.css and two solids from internal.css.
		new URL("../../src/tokens/records.css", import.meta.url),
		new URL("../../src/components/foundations/VisuallyHidden/VisuallyHidden.css", import.meta.url),
	]);
	expect(await inspectTints(page.locator("#good"))).toEqual([]);
	expect(await inspectTints(page.locator("#bad"))).toEqual([
		"Color: div.baui-hero, button.baui-confirm fill with the accent. Keep one hero card or confirm action per screen.",
		"Color: span.baui-swatch is tinted without a word or an icon. Add one so color never stands alone.",
		// Hidden text still leaves the color alone on screen.
		"Color: span.baui-key is tinted without a word or an icon. Add one so color never stands alone.",
		"Color: span.baui-flag puts text on a solid tone. Use the tone's surface with its ink, or --baui-ink.",
		"Color: span.baui-plain has no border in forced colors. Add 1px solid CanvasText there.",
	]);
});
