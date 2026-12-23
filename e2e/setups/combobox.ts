import type { Page } from "@playwright/test";

import { mountUI } from "../mount.ts";

export const options = [
	{ value: "c1", label: "Maya Bennett", description: "maya@example.com" },
	{ value: "c2", label: "Omar Haddad", description: "omar@example.com" },
	{ value: "c3", label: "Nadia Rahman", description: "Account closed", disabled: true },
];

// Render a form with these children once scripts load, as an app does.
export const mountForm = (page: Page, colorScheme: string | null | undefined, children: string) =>
	mountUI(
		page,
		`import Drawer from "./src/components/feedback/Drawer";
		import Button from "./src/components/actions/Button";
		import Cluster from "./src/components/layout/Cluster";
		import Grid from "./src/components/layout/Grid";
		import Avatar from "./src/components/media/Avatar";
		import Combobox from "./src/components/forms/Combobox";
		import Field from "./src/components/forms/Field";
		import Select from "./src/components/forms/Select";
		const people = ${JSON.stringify(options)}.map((entry) =>
			({ ...entry, icon: h(Avatar, { alt: "", name: entry.label, size: "sm" }) }));
		const field = (label, props) => h(Field, { label, children: (control) => h(Combobox, { ...control, ...props }) });
		const labels = ["Sale", "New", "Gift"].map((label) => ({ value: label.toLowerCase(), label }));
		render(h("form", { "aria-label": "Order" }, ${children}, h("button", { type: "reset" }, "Reset")));`,
		colorScheme,
	);
