import { screen } from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import { vi } from "vitest";

import Combobox from "@/components/forms/Combobox";

export const customers = [
	{
		label: "Berlin",
		options: [
			{ value: "c1", label: "Maya Bennett", description: "maya@example.com", icon: <b>MB</b> },
			{ value: "c2", label: "Omar Haddad", description: "omar@example.com" },
		],
	},
	{ value: "c3", label: "Nadia Rahman", disabled: true },
	{ value: "c4", label: "Noé Park" },
];
const labels = ["Sale", "New", "Gift"].map((label) => ({ value: label.toLowerCase(), label }));

type Props = ComponentProps<typeof Combobox>;
export const one = {
	"aria-label": "Customer",
	emptyLabel: "No customers",
	name: "customer",
	options: customers,
} as const;
export const many = {
	"aria-label": "Labels",
	emptyLabel: "No labels",
	multiple: true,
	name: "label",
	options: labels,
	removeLabel: (label: string) => `Remove ${label}`,
} as const;

export const submit = vi.fn();
export const change = vi.fn();
export const form = (children: ReactNode) => (
	<form
		aria-label="Order"
		lang="en"
		onChange={({ currentTarget, target }) => {
			if (target instanceof HTMLSelectElement) {
				change(new FormData(currentTarget).getAll(target.name));
			}
		}}
		onSubmit={(event) => {
			event.preventDefault();
			submit();
		}}
	>
		{children}
		<button type="submit">Save</button>
		<button type="reset">Reset</button>
	</form>
);
export const show = (props: Partial<Props>) => form(<Combobox {...{ ...one, ...props }} />);
export const picks = (name = "customer") => new FormData(screen.getByRole("form")).getAll(name);
export const field = () => screen.getByRole<HTMLInputElement>("combobox");
export const active = () => document.getElementById(field().getAttribute("aria-activedescendant") ?? "")?.textContent;
export const names = () => screen.queryAllByRole("option").map((option) => option.textContent);
export const status = () => screen.getByRole("status").textContent;
