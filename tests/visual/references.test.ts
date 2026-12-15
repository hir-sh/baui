import { describe, expect, it } from "vitest";

import { checkWidths, counterpart } from "../../tools/visual/references.ts";

const pick = (name: string, width: number, mode: "light" | "dark" = "light") => counterpart(name, { width, mode }).file;

describe("counterpart", () => {
	it("pairs a component with its nearest group", () => {
		expect(pick("Button", 375)).toBe("forma-controls.png");
		expect(pick("Input", 430)).toBe("forma-form.png");
		expect(pick("Chart", 456)).toBe("forma-tooltip.png");
		expect(pick("ProductList", 375)).toBe("forma-spacing.png");
		expect(pick("DataTable", 375)).toBe("forma-corners.png");
		expect(pick("Navbar", 390)).toBe("forma-nav-light.png");
		expect(pick("Panel", 390)).toBe("forma-mobile-preview.png");
		expect(pick("toString", 390)).toBe("forma-mobile-preview.png");
	});

	it("prefers the same theme unless another width is over 200px closer", () => {
		expect(pick("Panel", 320, "dark")).toBe("forma-mobile-dark.png");
		expect(pick("Panel", 1440, "dark")).toBe("forma-desktop-preview.png");
		expect(pick("Navbar", 320, "dark")).toBe("forma-dock-dark.png");
		expect(pick("Switch", 324, "dark")).toBe("forma-controls-dark.png");
		expect(pick("Panel", 1007, "dark")).toBe("forma-mobile-dark.png");
		expect(pick("Panel", 1008, "dark")).toBe("forma-desktop-preview.png");
		expect(pick("Switch", 349)).toBe("forma-switches.png");
		expect(pick("Switch", 350)).toBe("forma-controls.png");
		expect(pick("Switch", 349.5)).toBe("forma-controls.png");
	});

	it("reaches every screenshot of a group at its own width and theme", () => {
		expect(pick("Panel", 375)).toBe("forma-compact.png");
		expect(pick("ProductList", 390)).toBe("forma-orders.png");
		expect(pick("ProductList", 390, "dark")).toBe("forma-night.png");
		expect(pick("DataTable", 768)).toBe("forma-tablet.png");
		expect(pick("Input", 390)).toBe("forma-summary.png");
		expect(pick("Input", 390, "dark")).toBe("forma-controls-dark.png");
		expect(pick("Navbar", 375, "dark")).toBe("forma-nav-dark.png");
	});
});

describe("checkWidths", () => {
	// A PNG header up to the width field, 16 bytes in.
	const png = (width: number) => {
		const bytes = Buffer.alloc(24);
		bytes.writeUInt32BE(width, 16);
		return bytes;
	};

	it("names each screenshot once whose file width differs from the record", () => {
		const read: string[] = [];
		expect(
			checkWidths((path) => {
				read.push(path);
				return png(390);
			}),
		).toEqual(
			[
				["forma-compact.png", 375],
				["forma-desktop-preview.png", 1425],
				["forma-tooltip.png", 456],
				["forma-spacing.png", 375],
				["forma-tablet.png", 768],
				["forma-corners.png", 375],
				["forma-form.png", 430],
				["forma-controls.png", 375],
				["forma-switches.png", 324],
				["forma-nav-dark.png", 375],
				["forma-dock-dark.png", 320],
			].map(
				([file, width]) =>
					`ref/${String(file)} is 390px wide, not the recorded ${String(width)}px. Update tools/visual/references.ts.`,
			),
		);
		expect(read).toHaveLength(new Set(read).size);
		expect(read).toContain("ref/forma-mobile-preview.png");
	});
});
