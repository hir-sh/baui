import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";

import Button from "@/components/actions/Button";
import Link from "@/components/actions/Link";
import Tag from "@/components/data/Tag";
import { classes } from "@/shared/classes";

/** One active filter in a FilterBar, shown as a chip that people can remove. */
export interface AppliedFilter {
	/** Stable key passed to onRemove. */
	id: string;
	/** Visible chip text, such as "Status: Late". */
	label: ReactNode;
	/** Name of the remove action. Start with the visible text, such as "Status: Late, remove". */
	removeLabel: string;
	/** Link to the results without this filter, for pages without scripts. With onRemove, a plain click calls it instead. */
	href?: string;
}

type FilterBarProps = ComponentPropsWithRef<"fieldset"> & {
	/** Active filters, shown as removable chips after the controls. Give each an href or handle onRemove. */
	filters?: readonly AppliedFilter[];
	/** Name of the chip list, such as "Active filters". */
	filtersLabel?: string;
	/** Remove the filter with this id. Called when its remove control is pressed, after focus moves to the next chip. */
	onRemove?: (id: string) => void;
	/** Visible text of the action that removes every filter. Shown while filters are active. */
	clearLabel?: ReactNode;
	/** Link to the unfiltered results, for pages without scripts. With onClear, a plain click calls it instead. */
	clearHref?: string;
	/** Remove every filter. Called when clear all is pressed. */
	onClear?: () => void;
};

// The pressed action leaves the page. Move focus to a neighboring chip or back to the first usable control.
const controls =
	":is(input:not([type=hidden]), select, textarea, button, a[href]):not(:disabled, .baui-filter-chips *)";

const focusFirst = (pressed: Element) => {
	pressed.closest("fieldset")?.querySelector<HTMLElement>(controls)?.focus();
};

// Leave clicks that open a new tab or window to the browser.
const plain = (event: MouseEvent) =>
	event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

const focusNeighbor = (pressed: Element) => {
	const item = pressed.closest("li");
	const next = (item?.nextElementSibling ?? item?.previousElementSibling)?.querySelector<HTMLElement>(
		".baui-tag-remove",
	);
	if (next) {
		next.focus();
	} else {
		focusFirst(pressed);
	}
};

// Without onRemove a chip leaves the removal to its link, if any. Clicks that open a new tab stay with the browser.
const removeChip = (event: MouseEvent<HTMLElement>, id: string, onRemove?: (id: string) => void) => {
	const linked = event.currentTarget instanceof HTMLAnchorElement;
	if (onRemove === undefined || (linked && !plain(event))) {
		return;
	}
	event.preventDefault();
	focusNeighbor(event.currentTarget);
	onRemove(id);
};

// Clear all is a quiet link or button that returns focus to the first control.
const clearAll = (children: ReactNode, href: string | undefined, onClear: (() => void) | undefined) => {
	const press = (pressed: Element) => {
		focusFirst(pressed);
		onClear?.();
	};
	if (href !== undefined) {
		return (
			<Link
				href={href}
				variant="quiet"
				onClick={(event) => {
					if (onClear !== undefined && plain(event)) {
						event.preventDefault();
						press(event.currentTarget);
					}
				}}
			>
				{children}
			</Link>
		);
	}
	return (
		<Button
			variant="quiet"
			onClick={({ currentTarget }) => {
				press(currentTarget);
			}}
		>
			{children}
		</Button>
	);
};

const none: readonly AppliedFilter[] = [];

/**
 * Group related controls in a form. Provide a legend or aria-label. Add filters to show removable chips.
 *
 * @use Search and filters above a list or a table.
 * @instead ChipGroup when one row of quick filters is enough.
 * @tip Show how many results are left, and pass the active filters so people can remove each one.
 * @avoid A filter for every column. Two or three that people really use are enough.
 */
const FilterBar = ({
	children,
	className,
	clearHref,
	clearLabel,
	filters = none,
	filtersLabel,
	onClear,
	onRemove,
	...props
}: FilterBarProps) => (
	<fieldset {...props} className={classes("baui-filters", className)}>
		{children}
		{filters.length > 0 && (
			<div className="baui-filter-chips">
				<ul aria-label={filtersLabel}>
					{filters.map(({ href, id, label, removeLabel }) => (
						<li key={id}>
							<Tag
								removeLabel={removeLabel}
								{...(href !== undefined && { removeHref: href })}
								onRemove={(event) => {
									removeChip(event, id, onRemove);
								}}
							>
								{label}
							</Tag>
						</li>
					))}
				</ul>
				{clearLabel !== undefined && clearAll(clearLabel, clearHref, onClear)}
			</div>
		)}
	</fieldset>
);

export default FilterBar;
