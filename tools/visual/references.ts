// The page of the Forma showcase that is closest to the job of each group of components. The part after the slash
// opens an item, so phones show more than a list.
const pages = {
	actions: "orders/2048",
	board: "orders/all",
	calendar: "calendar",
	charts: "analytics",
	data: "orders/all",
	editor: "settings",
	feedback: "orders/2048",
	forms: "settings",
	foundations: "home",
	grid: "orders/all",
	inputs: "settings",
	layout: "home",
	media: "products",
	messaging: "inbox/maya",
	navigation: "home",
	reading: "home",
} as const;

/** The page to compare a story with. Storybook starts the id of a story with its group. */
export const counterpart = (id: string) => {
	const page = Object.entries(pages).find(([group]) => id.startsWith(`${group}-`));
	if (page === undefined) {
		throw new Error(`Pick a page of the showcase for the group of ${id} in tools/visual/references.ts`);
	}
	return page[1];
};

/** The file of a page in one profile, inside reports/visual/. */
export const picture = (page: string, file: string) => `forma/${page.replace("/", "-")}-${file}`;
