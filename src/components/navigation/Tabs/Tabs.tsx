import {
	type ComponentPropsWithRef,
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";

import { classes } from "@/shared/classes";
import { rove, rowSteps } from "@/shared/rove";

/** One tab with its panel. */
export interface TabItem {
	/** Stable value reported by onValueChange. */
	id: string;
	/** Short visible name of the view, such as Shipping. */
	label: ReactNode;
	/** Content shown while this tab is selected. */
	panel: ReactNode;
	/** Keep the tab visible but unavailable, for example until data exists. */
	disabled?: boolean;
}

type TabsProps = Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> & {
	/** Names the tab list. aria-labelledby takes precedence when a visible heading names it. */
	"aria-label": string;
	/** Tabs in reading order. Each panel shows while its tab is selected. */
	items: readonly TabItem[];
	/** Selected item id for a controlled tab set. Pair with onValueChange. */
	value?: string;
	/** Initially selected item id. Defaults to the first enabled item. */
	defaultValue?: string;
	/** Receives the id of the tab a person chooses. */
	onValueChange?: (id: string) => void;
	/** Automatic shows a panel as arrow keys reach its tab. Manual waits for Enter or Space. */
	activation?: "automatic" | "manual";
};

// HTML has no tab widget. A radio group switches views without scripts but loses the
// tab and panel relationship, so arrow keys and the roving tab stop need a handler.
// Enabled items and enabled tabs share their order.
const keys =
	(enabled: readonly TabItem[], select?: (id: string) => void) =>
	(item: TabItem) =>
	(event: KeyboardEvent<HTMLButtonElement>) => {
		const tab = event.currentTarget;
		const next = rove(event, rowSteps(tab), enabled.length, enabled.indexOf(item));
		if (next === undefined) {
			return;
		}
		event.preventDefault();
		tab.parentElement?.querySelectorAll<HTMLElement>("[role=tab]:enabled")[next]?.focus();
		const chosen = enabled[next];
		if (chosen !== undefined) {
			select?.(chosen.id);
		}
	};

// Controlled tab sets follow value. Others keep the last choice, starting from defaultValue.
const useSelection = (
	items: TabsProps["items"],
	initial: string | undefined,
	value: string | undefined,
	onValueChange: TabsProps["onValueChange"],
) => {
	const enabled = items.filter((item) => item.disabled !== true);
	const [chosen, setChosen] = useState(initial);
	const wanted = value ?? chosen;
	const selected = enabled.find((item) => item.id === wanted)?.id ?? enabled[0]?.id;
	const select = (id: string) => {
		setChosen(id);
		onValueChange?.(id);
	};
	return { enabled, select, selected };
};

// Moves the chosen tab to the middle of a row that scrolls. CSS can only start with it in view, and not in every browser.
const useInView = (selected: string | undefined) => {
	const listRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const row = listRef.current;
		const tab = row?.querySelector('[aria-selected="true"]');
		if (row && tab) {
			const [outer, inner] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
			row.scrollLeft += inner.left - outer.left + (inner.width - outer.width) / 2;
		}
	}, [selected]);
	return listRef;
};

/**
 * Switch between related views of one record, such as items, shipping and history. Use Segmented to choose a value
 * and Navbar to move between pages. Switching needs scripts; server markup shows the selected panel.
 *
 * @use Parts of one record of which people need one at a time, such as Items, Shipping and History.
 * @instead Navbar for the pages of a website.
 * @instead Sidebar for the pages of an app.
 * @instead Segmented to change how the same content looks.
 * @instead Disclosure when people may want several open.
 * @tip Do not hide what most people need. If everything fits on the page, leave the tabs out.
 */
const Tabs = ({
	activation = "automatic",
	"aria-label": label,
	"aria-labelledby": labelledBy,
	className,
	defaultValue,
	items,
	onValueChange,
	value,
	...props
}: TabsProps) => {
	const baseId = useId();
	const { enabled, select, selected } = useSelection(items, defaultValue, value, onValueChange);
	const listRef = useInView(selected);
	const onKey = keys(enabled, activation === "automatic" ? select : undefined);
	return (
		<div {...props} className={classes("baui-tabs", className)}>
			<div
				ref={listRef}
				aria-label={label}
				aria-labelledby={labelledBy}
				className="baui-scroll-fade"
				role="tablist"
			>
				{items.map((item, index) => (
					<button
						key={item.id}
						aria-controls={`${baseId}-panel-${String(index)}`}
						aria-selected={item.id === selected}
						disabled={item.disabled}
						id={`${baseId}-tab-${String(index)}`}
						role="tab"
						tabIndex={item.id === selected ? 0 : -1}
						type="button"
						onClick={() => {
							select(item.id);
						}}
						onKeyDown={onKey(item)}
					>
						<span>{item.label}</span>
					</button>
				))}
			</div>
			{items.map((item, index) => (
				<div
					key={item.id}
					aria-labelledby={`${baseId}-tab-${String(index)}`}
					hidden={item.id !== selected}
					id={`${baseId}-panel-${String(index)}`}
					role="tabpanel"
					tabIndex={0}
				>
					{item.panel}
				</div>
			))}
		</div>
	);
};

export default Tabs;
