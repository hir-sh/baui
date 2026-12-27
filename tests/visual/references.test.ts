import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readBarrels, storyPaths } from "../../tools/storybookCoverage.ts";
import { counterpart, picture } from "../../tools/visual/references.ts";

describe("counterpart", () => {
	it("picks the page with the closest job by the group of the component", () => {
		expect(counterpart("actions-button--playground")).toBe("orders/2048");
		expect(counterpart("charts-chart--playground")).toBe("analytics");
		expect(counterpart("data-datatable--playground")).toBe("orders/all");
		expect(counterpart("forms-input--playground")).toBe("settings");
		expect(counterpart("layout-panel--playground")).toBe("home");
		expect(counterpart("media-picture--playground")).toBe("products");
		expect(counterpart("messaging-chat--playground")).toBe("inbox/maya");
	});

	it("knows the group of every public component", () => {
		const titles = [...storyPaths(readBarrels()).values()].map(
			(path) => /title: "([^"]+)"/u.exec(readFileSync(path, "utf8"))?.[1] ?? "",
		);
		expect(titles.length).toBeGreaterThan(100);
		// An unknown group throws and names itself.
		expect(titles.map((title) => counterpart(title.toLowerCase().replace("/", "-")))).not.toContain("");
	});

	it("asks for a page for a new group instead of guessing", () => {
		expect(() => counterpart("maps-map--playground")).toThrow(
			"Pick a page of the showcase for the group of maps-map--playground",
		);
		expect(() => counterpart("chartspace-map--playground")).toThrow("for the group of chartspace-map--playground");
		expect(() => counterpart("toString")).toThrow("for the group of toString");
	});
});

it("gives each page and profile a picture of its own", () => {
	expect(picture("home", "390-light.png")).toBe("forma/home-390-light.png");
	expect(picture("inbox/maya", "320-dark-rtl.png")).toBe("forma/inbox-maya-320-dark-rtl.png");
});
