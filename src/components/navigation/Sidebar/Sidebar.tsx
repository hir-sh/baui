import { type FocusEvent, type MouseEvent, type ReactNode, useId, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { useControlled } from "@/hooks/useControlled";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Navigation } from "@/types/navigation";

type Collapsed = boolean | "auto";

type SidebarProps = Navigation & {
	/** Names the menu button, such as "Menu". It opens the drawer on phones and shows or hides the labels on wider screens. */
	menuLabel: string;
	/** Names the button that closes the drawer on phones, such as "Close menu". */
	closeLabel: string;
	/** Logo first, then the product name in its own element. The icon rail keeps the logo. */
	brand?: ReactNode;
	/** Content under the links, such as the account or a status card. Hidden in the icon rail. */
	footer?: ReactNode;
	/** Show only icons beside the page, always or with "auto" below 76rem. Store the state that onCollapsedChange reports. */
	collapsed?: boolean | "auto" | undefined;
	/** Start as an icon rail without controlling the state afterwards. "auto" does so only below 76rem. */
	defaultCollapsed?: boolean | "auto" | undefined;
	/** Runs with the new state when the menu button or a group in the rail shows or hides the labels. */
	onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
};

const glyph = (path: string) => (
	<Icon>
		<path d={path} />
	</Icon>
);

// Browsers send toggle events in a later task, so a press or focus change right after opening could
// still see the old state. The panel itself always knows. Browsers without popovers reject the selector.
const isDrawer = (panel: HTMLElement) => "hidePopover" in panel && panel.matches(":popover-open");

// With "auto" only CSS knows whether the rail shows. The menu button that reports a rail shows only there.
const isRail = (panel: HTMLElement) =>
	Array.from(panel.querySelectorAll('.baui-sidebar-toggle[aria-expanded="false"]')).some(
		(button) => getComputedStyle(button).display !== "none",
	);

// The panel is a popover only on phones, where the menu button opens it as a drawer.
// There a link or focus leaving the drawer closes it. In the icon rail a group opens
// in the full sidebar, since the rail has no room for its links.
const panelEvents = (rail: Collapsed, expand: () => void) => {
	const widen = (event: MouseEvent<HTMLDivElement>, target: Element | undefined) => {
		const group = target?.closest(".baui-sidebar-summary")?.parentElement;
		const narrow = rail === "auto" ? isRail(event.currentTarget) : rail;
		if (narrow && group instanceof HTMLDetailsElement) {
			event.preventDefault();
			group.open = true;
			expand();
		}
	};
	const onClick = (event: MouseEvent<HTMLDivElement>) => {
		// The innermost element the click passed through.
		const target = event.nativeEvent.composedPath().find((node) => node instanceof Element);
		if (!isDrawer(event.currentTarget)) {
			widen(event, target);
		} else if (target?.closest("a")) {
			event.currentTarget.hidePopover();
		}
	};
	const onBlur = ({ currentTarget, relatedTarget }: FocusEvent<HTMLDivElement>) => {
		if (relatedTarget !== null && !currentTarget.contains(relatedTarget) && isDrawer(currentTarget)) {
			currentTarget.hidePopover();
		}
	};
	return { onBlur, onClick };
};

const menu = "M4 7h16M4 12h16M4 17h16";

interface ToggleProps {
	label: string;
	list: string;
	rail: Collapsed;
	onChange: (rail: boolean) => void;
}

// With "auto" there is one menu button for each state, and CSS shows the one that matches the panel.
// Afterwards the pressed button stays, so it keeps focus.
const Toggle = ({ label, list, onChange, rail }: ToggleProps) => {
	const [pressed, setPressed] = useState(false);
	return (rail === "auto" ? [false, true] : [rail]).map((collapsed) => {
		const identity = rail === "auto" ? collapsed : pressed;
		return (
			<IconButton
				key={String(identity)}
				aria-controls={list}
				aria-expanded={!collapsed}
				aria-label={label}
				className="baui-sidebar-toggle"
				variant="quiet"
				onClick={() => {
					setPressed(identity);
					onChange(!collapsed);
				}}
			>
				{glyph(menu)}
			</IconButton>
		);
	});
};

/**
 * Side navigation for an app with many sections. Put SidebarLink and SidebarGroup children in reading order and
 * label the landmark. Give top-level items an icon for the rail. On phones a menu button opens it as a drawer,
 * and in a Shell it shares the first row with a header right after it. Without scripts the labels show, except
 * with "auto" on tablets while every group is closed. Groups and the drawer still open.
 */
const Sidebar = ({
	brand,
	children,
	className,
	closeLabel,
	collapsed,
	defaultCollapsed = false,
	footer,
	menuLabel,
	onCollapsedChange,
	...props
}: SidebarProps) => {
	const id = useId();
	const [rail, change] = useControlled<boolean, Collapsed>(collapsed, () => defaultCollapsed, onCollapsedChange);
	const panel = panelEvents(rail, () => {
		change(false);
	});
	return (
		<nav {...props} className={classes("baui-sidebar", className)} data-collapsed={rail}>
			<IconButton aria-label={menuLabel} className="baui-sidebar-open" popoverTarget={`${id}-panel`}>
				{glyph(menu)}
			</IconButton>
			<div className="baui-sidebar-panel" id={`${id}-panel`} popover="auto" {...panel}>
				<div className="baui-sidebar-head">
					<Toggle label={menuLabel} list={`${id}-list`} rail={rail} onChange={change} />
					{filled(brand) && <div className="baui-sidebar-brand">{brand}</div>}
					<IconButton
						aria-label={closeLabel}
						className="baui-sidebar-close"
						popoverTarget={`${id}-panel`}
						popoverTargetAction="hide"
						variant="quiet"
					>
						{glyph("m6 6 12 12M18 6 6 18")}
					</IconButton>
				</div>
				<ul className="baui-sidebar-list" id={`${id}-list`}>
					{children}
				</ul>
				{filled(footer) && <div className="baui-sidebar-footer">{footer}</div>}
			</div>
		</nav>
	);
};

export default Sidebar;
