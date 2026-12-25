import type { ReactNode } from "react";

/** One result of a CommandPalette: a page to open or an action to run. */
export interface CommandItem {
	/** Unique within its group. onSelect receives it. */
	id: string;
	/** What people see and search for. */
	label: string;
	/** Opens this page. Without it the result is an action that only runs onSelect. */
	href?: string;
	/** A decorative Icon before the label that shows the kind of result. */
	icon?: ReactNode;
	/** Short text at the end, such as where the result lives or a Kbd shortcut. */
	hint?: ReactNode;
	/** More words that find this result, such as synonyms or an older name. */
	keywords?: readonly string[];
}

/** Results of a CommandPalette under one heading. */
export interface CommandGroup {
	/** Visible heading for the results below it, such as "Pages". */
	label: string;
	items: readonly CommandItem[];
}

// Accents and Arabic vowel marks are optional when people type.
const fold = (text: string) => text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLocaleLowerCase();

/**
 * Groups with the results whose label and keywords contain every word of the query. A result's key
 * joins its group's place and its id, so it stays the same while the query or the results change.
 */
export const search = (groups: readonly CommandGroup[], query: string, filter: boolean) => {
	const words = fold(query).split(/\s/u);
	const found = ({ keywords = [], label }: CommandItem) => {
		const texts = [label, ...keywords].map(fold);
		return !filter || words.every((word) => texts.some((text) => text.includes(word)));
	};
	return groups
		.map((group, order) => ({
			key: String(order),
			label: group.label,
			items: group.items.map((item) => ({ ...item, key: `${String(order)}-${item.id}` })).filter(found),
		}))
		.filter((group) => group.items.length > 0);
};

export type Found = ReturnType<typeof search>[number]["items"][number];
