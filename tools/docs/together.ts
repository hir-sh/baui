import type { Page } from "@playwright/test";

const all = "[data-component]";
// The page passes this class to each component, so an example that leaves its component out does not count.
const filled = `${all}:has(.all-own)`;

const read = async (page: Page) => {
	await page
		.waitForFunction(
			([places, ready]) => {
				const count = document.querySelectorAll(places).length;
				return count > 0 && document.querySelectorAll(ready).length === count;
			},
			[all, filled] as const,
			{ timeout: 20000 },
		)
		.catch(() => undefined);
	return page.evaluate((ready) => {
		const ids = Array.from(document.querySelectorAll("#storybook-root [id]"), ({ id }) => id);
		// Radios with one name are one group, so two examples that share it take each other's choice away.
		const groups = Array.from(document.querySelectorAll(ready), (place) => {
			const radios = place.querySelectorAll<HTMLInputElement>("input[type=radio][name]");
			return [...new Set(Array.from(radios, ({ name }) => name))];
		});
		const repeats = (names: string[]) => names.filter((name, index) => names.indexOf(name) !== index);
		return {
			repeated: [...repeats(ids), ...repeats(groups.flat())],
			shown: Array.from(document.querySelectorAll(ready), (place) => place.getAttribute("data-component")),
		};
	}, filled);
};

/** Opens the page with all components in both directions, and fails while it lacks a public one. */
export const checkTogether = async (page: Page, url: string, names: readonly string[]) => {
	for (const direction of ["ltr", "rtl"]) {
		await page.goto(`${url}&globals=direction:${direction}`);
		const { repeated, shown } = await read(page);
		const missing = names.filter((name) => !shown.includes(name));
		if (missing.length > 0 || repeated.length > 0) {
			throw new Error(
				`All components (${direction}): missing [${missing.join(", ")}], repeated ids or radio names [${repeated.join(", ")}]`,
			);
		}
	}
	process.stdout.write(`All ${String(names.length)} components stand on one page, in English and in Arabic.\n`);
};
