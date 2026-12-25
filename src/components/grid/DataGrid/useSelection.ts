import { useControlled } from "@/hooks/useControlled";

export interface SelectionProps {
	/** Ids of the picked rows. Omit it to let the grid keep them. They stay picked on other pages and while a filter hides them. "all" stands for every row, also those that only a server knows. It then follows the filter of the server, so drop it when that changes. Once people unpick one of its rows, only the others on the same page stay picked. */
	selected?: readonly string[] | "all" | undefined;
	/** Rows picked at first when selected is not controlled. */
	defaultSelected?: readonly string[] | "all" | undefined;
	/** Called with the next choice. With server, people can pick "all" rows of every page at once. */
	onSelectedChange?: ((selected: readonly string[] | "all") => void) | undefined;
}

interface Rows {
	/** Ids on the visible page. */
	page: readonly string[];
	/** Ids of all rows, unless only a server knows them. */
	every: (() => string[]) | undefined;
	/** Whether a server has rows beyond this page. */
	more: boolean;
	/** Number of all rows, if known. */
	total: number | undefined;
}

// Without a server, the grid itself knows which rows "all" are.
const known = (chosen: readonly string[] | "all", every: Rows["every"]) =>
	chosen === "all" && every ? every() : chosen;

const merge = (...lists: (readonly string[])[]) => [...new Set(lists.flat())];

/** Which rows are picked, and what a press on a checkbox changes. */
export const useSelection = (
	{ defaultSelected = [], onSelectedChange, selected }: SelectionProps,
	{ every, more, page, total }: Rows,
) => {
	const [chosen, setPicked] = useControlled(selected, () => defaultSelected, onSelectedChange);
	const picked = known(chosen, every);
	const ids = new Set(picked === "all" ? page : picked);
	const onPage = page.filter((id) => ids.has(id)).length;
	const whole = page.length > 0 && onPage === page.length;
	// Without a server, picks that a filter hides don't count toward all rows.
	const others = () => (every ? every().some((id) => !ids.has(id)) : picked !== "all" && more);
	return {
		/** Whether to offer the rows of the other pages too. */
		beyond: whole && others(),
		count: picked === "all" ? total : ids.size,
		has: (id: string) => ids.has(id),
		pickAll: () => {
			setPicked(every ? merge([...ids], every()) : "all");
		},
		picked,
		setPicked,
		some: onPage > 0 && !whole,
		/** Without a list of the others, only the rest of the page stays picked. */
		toggle: (id: string) => {
			setPicked(ids.has(id) ? [...ids].filter((other) => other !== id) : [...ids, id]);
		},
		togglePage: () => {
			setPicked(whole ? [...ids].filter((id) => !page.includes(id)) : merge([...ids], page));
		},
		whole,
	};
};
