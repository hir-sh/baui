import {
	type ComponentPropsWithRef,
	type CSSProperties,
	type KeyboardEvent,
	type ReactElement,
	useId,
	useLayoutEffect,
	useState,
} from "react";

import { classes } from "@/shared/classes";

import { branch, flatten, type Row, type TreeItem } from "./flatten";
import { jump, travel } from "./keys";

interface Choice {
	/** Selected item id for a controlled tree, or null for none. Open its parents so it shows. */
	value?: string | null;
	/** Item selected at first. Leave both out to start with none. */
	defaultValue?: string;
	/** Receives the id of the item a person selects. */
	onValueChange?: (id: string) => void;
	/** Ids of open items for a controlled tree. Pair with onExpandedChange. */
	expanded?: readonly string[];
	/** Ids of items open at first. Leave both out to start with every item closed. */
	defaultExpanded?: readonly string[];
	/** Receives the ids of open items, in tree order, after a person opens or closes one. */
	onExpandedChange?: (ids: string[]) => void;
}

type TreeProps = Omit<ComponentPropsWithRef<"ul">, "children" | "defaultValue" | "onChange"> &
	Choice & {
		/** Names the tree, such as "Product categories". */
		"aria-label": string;
		/** Top-level items in reading order, each with optional children. Ids must be unique. */
		items: readonly TreeItem[];
	};

// Controlled trees follow value and expanded. Others keep the last choice and open items.
const useTree = (
	items: readonly TreeItem[],
	{
		defaultExpanded,
		defaultValue,
		expanded,
		onExpandedChange,
		onValueChange,
		value,
	}: {
		[Key in keyof Choice]?: Choice[Key] | undefined;
	},
) => {
	const [chosen, setChosen] = useState(defaultValue);
	const [opened, setOpened] = useState(defaultExpanded ?? []);
	const [active, setActive] = useState<string>();
	const open = new Set(expanded ?? opened);
	// Reports open items in tree order: the toggled one flips, the others keep their state.
	const toggle = (id: string) => {
		const next = flatten(items, open)
			.map((row) => row.item.id)
			.filter((other) => (other === id) !== open.has(other));
		setOpened(next);
		onExpandedChange?.(next);
	};
	// A press opens or closes a branch and selects any enabled item.
	const press = (item: TreeItem) => {
		if (branch(item)) {
			toggle(item.id);
		}
		if (item.disabled !== true) {
			setChosen(item.id);
			onValueChange?.(item.id);
		}
	};
	return { active, open, press, selected: value === undefined ? chosen : value, setActive, toggle };
};

// The tab stop is the item last focused, else the selected one, else the first, among shown rows.
const stopOf = (rows: readonly Row[], ...ids: (string | null | undefined)[]) =>
	ids.find((id) => rows.some((row) => row.shown && row.item.id === id)) ?? rows[0]?.item.id;

const rowId = (baseId: string, at: number) => `${baseId}-${String(at)}`;
const focusRow = (baseId: string, rows: readonly Row[], row: Row) =>
	document.getElementById(rowId(baseId, rows.indexOf(row)))?.focus();

// The nearest row that shows, climbing from a row through its parents.
const shownFrom = (rows: readonly Row[], row: Row | undefined): Row | undefined =>
	row === undefined || row.shown
		? row
		: shownFrom(
				rows,
				rows.find((other) => other.item === row.parent),
			);

// When closing a branch hides the focused row, as a controlled expanded change can, focus moves
// to the nearest row that still shows instead of falling back to the page.
const useRescue = (baseId: string, rows: readonly Row[]) => {
	useLayoutEffect(() => {
		const focusedId = document.activeElement?.id;
		const focused = rows.find((_, at) => rowId(baseId, at) === focusedId);
		const target = shownFrom(rows, focused);
		if (target !== focused && target !== undefined) {
			focusRow(baseId, rows, target);
		}
	});
};

const indent = (level: number): CSSProperties & Record<"--baui-tree-level", number> => ({ "--baui-tree-level": level });

const onRowKey =
	(baseId: string, rows: readonly Row[], { open, press, toggle }: ReturnType<typeof useTree>) =>
	(row: Row) =>
	(event: KeyboardEvent<HTMLLIElement>) => {
		if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}
		const rtl = event.currentTarget.matches(":dir(rtl)");
		const move = travel(event.key, { id: row.item.id, open, rows, rtl });
		if (move === undefined) {
			jump(event);
			return;
		}
		event.preventDefault();
		const actions = {
			focus: () => {
				focusRow(baseId, rows, move.row);
			},
			press: () => {
				press(move.row.item);
			},
			toggle: () => {
				toggle(move.row.item.id);
			},
		};
		actions[move.kind]();
	};

const chevron = () => <span aria-hidden="true" className="baui-chevron baui-tree-chevron" />;

/**
 * Shows a hierarchy to pick from, such as product categories, folders or teams. Arrow keys move, open and close
 * items, and typing a letter jumps to the next item that starts with it. A press on a branch opens or closes it and
 * selects it. Use Navbar for page navigation. Opening, closing and selecting need scripts; server markup shows the
 * items open at first.
 *
 * @use A hierarchy to choose from, such as folders or categories.
 * @instead SidebarGroup for the pages of an app.
 * @instead List for a single level.
 * @avoid More than about four levels. People lose track of where they are.
 */
const Tree = ({
	className,
	defaultExpanded,
	defaultValue,
	expanded,
	items,
	onExpandedChange,
	onValueChange,
	value,
	...props
}: TreeProps): ReactElement => {
	const baseId = useId();
	const tree = useTree(items, { defaultExpanded, defaultValue, expanded, onExpandedChange, onValueChange, value });
	const rows = flatten(items, tree.open);
	const stop = stopOf(rows, tree.active, tree.selected);
	const keydown = onRowKey(baseId, rows, tree);
	useRescue(baseId, rows);
	return (
		<ul {...props} className={classes("baui-tree", className)} role="tree">
			{rows.map((row, index) => (
				<li
					key={row.item.id}
					aria-disabled={row.item.disabled}
					aria-expanded={branch(row.item) ? tree.open.has(row.item.id) : undefined}
					aria-level={row.level}
					aria-posinset={row.position}
					aria-selected={row.item.id === tree.selected}
					aria-setsize={row.size}
					hidden={!row.shown}
					id={rowId(baseId, index)}
					role="treeitem"
					style={indent(row.level)}
					tabIndex={row.item.id === stop ? 0 : -1}
					onClick={() => {
						tree.press(row.item);
					}}
					onFocus={() => {
						tree.setActive(row.item.id);
					}}
					onKeyDown={keydown(row)}
				>
					{chevron()}
					{row.item.icon}
					<span>{row.item.label}</span>
				</li>
			))}
		</ul>
	);
};

export default Tree;
