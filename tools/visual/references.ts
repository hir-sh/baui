// Forma screenshots in ref/, saved at one image pixel per CSS pixel, grouped by what they show.
export interface Reference {
	file: string;
	width: number;
	mode: "light" | "dark";
}

const image = (file: string, width: number, mode: Reference["mode"] = "light"): Reference => ({
	file: `forma-${file}.png`,
	width,
	mode,
});

const overview = [image("mobile-preview", 390), image("mobile-dark", 390, "dark"), image("compact", 375)];
const desktop = image("desktop-preview", 1425);
const lists = [image("orders", 390), image("night", 390, "dark"), image("tablet", 768), desktop];

const references = {
	overview: [...overview, desktop],
	chart: [image("tooltip", 456), ...overview, desktop],
	products: [image("spacing", 375), ...lists],
	orders: [image("corners", 375), ...lists],
	form: [image("form", 430), image("summary", 390), image("controls-dark", 390, "dark"), desktop],
	controls: [image("controls", 375), image("controls-dark", 390, "dark"), image("switches", 324), desktop],
	nav: [image("nav-light", 390), image("nav-dark", 375, "dark"), image("dock-dark", 320, "dark"), desktop],
};

// The nearest counterpart of each component. Layout and text pieces use the overview.
const counterparts = new Map<string, keyof typeof references>(
	Object.entries({
		Chart: "chart",
		Popover: "chart",
		Tooltip: "chart",
		Toast: "chart",
		Product: "products",
		ProductList: "products",
		Audio: "products",
		Video: "products",
		DataTable: "orders",
		SortHeader: "orders",
		Badge: "orders",
		Avatar: "orders",
		Pagination: "orders",
		PaginationLink: "orders",
		Chat: "orders",
		ChatComposer: "orders",
		ChatLog: "orders",
		ChatMessage: "orders",
		Inbox: "orders",
		InboxThread: "orders",
		Alert: "form",
		Combobox: "form",
		Dialog: "form",
		Drawer: "form",
		Field: "form",
		FileUpload: "form",
		Input: "form",
		Select: "form",
		Status: "form",
		Suggestions: "form",
		Textarea: "form",
		Button: "controls",
		Checkbox: "controls",
		FilterBar: "controls",
		IconButton: "controls",
		Link: "controls",
		Radio: "controls",
		Segmented: "controls",
		Switch: "controls",
		Breadcrumb: "nav",
		BreadcrumbItem: "nav",
		Navbar: "nav",
		NavbarLink: "nav",
		SkipLink: "nav",
		Step: "nav",
		Stepper: "nav",
	} as const),
);

// A counterpart in the same theme wins unless another is over 200px closer in width.
export const counterpart = (name: string, { mode, width }: Pick<Reference, "mode" | "width">) => {
	const distance = (option: Reference) => Math.abs(option.width - width) + (option.mode === mode ? 0 : 200);
	const options = references[counterparts.get(name) ?? "overview"];
	return options.reduce((best, option) => (distance(option) < distance(best) ? option : best));
};

// A PNG stores its width in the four bytes after the IHDR tag. Lists every screenshot whose
// recorded width no longer matches its file, since compare.html shows both at one scale.
export const checkWidths = (read: (path: string) => Buffer) =>
	[...new Map(Object.values(references).flatMap((group) => group.map((item) => [item.file, item.width]))).entries()]
		.map(([file, width]) => ({ file, width, actual: read(`ref/${file}`).readUInt32BE(16) }))
		.filter(({ actual, width }) => actual !== width)
		.map(
			({ actual, file, width }) =>
				`ref/${file} is ${String(actual)}px wide, not the recorded ${String(width)}px. Update tools/visual/references.ts.`,
		);
