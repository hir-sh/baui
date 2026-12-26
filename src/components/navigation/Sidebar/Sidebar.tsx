import { type ReactNode, useId, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import SidebarPanel, { type Collapsed } from "@/components/navigation/SidebarPanel";
import { useControlled } from "@/hooks/useControlled";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { cross } from "@/shared/glyphs";
import type { Navigation } from "@/types/navigation";

type SidebarProps = Navigation & {
	/** Also names the drawer of phones: with the id "pages" it is "pages-panel", for a button that opens it. */
	id?: string | undefined;
	/** Names the menu button, such as "Menu". It opens the drawer on phones and shows or hides the labels on wider screens. */
	menuLabel: string;
	/** Names the button that closes the drawer on phones, such as "Close menu". */
	closeLabel: string;
	/** Logo first, then the product name in its own element. The icon rail keeps the logo. */
	brand?: ReactNode;
	/** An IconButton or two beside the brand, for example to create something. The icon rail stacks them under the logo. */
	actions?: ReactNode;
	/** A Button above the links that opens the search, with startIcon and its shortcut in a Kbd as endIcon. It stays in view while the links scroll, and the icon rail keeps its icon. */
	search?: ReactNode;
	/** Content under the links, such as a status card. Hidden in the icon rail. */
	footer?: ReactNode;
	/** SidebarLinks that stay in view at the very end, such as the profile with an Avatar as icon. A li with an IconButton shares the row of the link before it, such as notifications. For a menu use a li with a Button and startIcon. The icon rail keeps their icons. */
	pinned?: ReactNode;
	/** docked, the default, stands on the page at the start edge of the window, from top to bottom. floating is a rounded panel beside the page. Phones show the drawer. */
	variant?: "docked" | "floating";
	/** Show only icons beside the page, always or with "auto" below 76rem. Store the state that onCollapsedChange reports. Without onCollapsedChange the page alone decides, for example while its own list needs the room, and no menu button shows beside it. */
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

const menu = "M4 7h16M4 12h16M4 17h16";

// A page that sets the state without a handler decides alone.
const isFree = (collapsed: Collapsed | undefined, onChange: SidebarProps["onCollapsedChange"]) =>
	collapsed === undefined || onChange !== undefined;

const usePanelId = (id: string | undefined) => {
	const generatedId = useId();
	return `${id ?? generatedId}-panel`;
};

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
				tip={label}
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
 * label the landmark. Give top-level items an icon for the rail. On phones a menu button opens it as a drawer, and
 * in a Shell it shares the first row with a header right after it. Without scripts the labels show, except with
 * "auto" on tablets while every group is closed. Groups and the drawer still open.
 *
 * @use The navigation of an app people work in, with five places or more.
 * @instead Navbar for a website or a small app.
 * @instead List for records. They belong on the page, beside the item that is open.
 * @tip Leave it wide by default. Collapse it to its icons only on pages with a list of their own.
 * @tip Order the places by how often people need them, and give a `count` only to the ones that wait for someone.
 * @avoid Actions in it. It holds places, and what people do there stands on the page.
 */
const Sidebar = ({
	actions,
	brand,
	children,
	className,
	closeLabel,
	collapsed,
	defaultCollapsed = false,
	footer,
	menuLabel,
	onCollapsedChange,
	pinned,
	search,
	variant,
	...props
}: SidebarProps) => {
	const panelId = usePanelId(props.id);
	const [rail, change] = useControlled<boolean, Collapsed>(collapsed, () => defaultCollapsed, onCollapsedChange);
	const free = isFree(collapsed, onCollapsedChange);
	return (
		<nav {...props} className={classes("baui-sidebar", className)} data-collapsed={rail} data-variant={variant}>
			<IconButton aria-label={menuLabel} className="baui-sidebar-open" popoverTarget={panelId}>
				{glyph(menu)}
			</IconButton>
			<SidebarPanel
				id={panelId}
				rail={rail}
				onExpand={(panel) => {
					if (free) {
						change(false);
					} else {
						panel.showPopover();
					}
				}}
			>
				<div className="baui-sidebar-head">
					{filled(brand) && <div className="baui-sidebar-brand">{brand}</div>}
					{filled(actions) && <div className="baui-sidebar-actions">{actions}</div>}
					{free && <Toggle label={menuLabel} list={`${panelId}-list`} rail={rail} onChange={change} />}
					<IconButton
						aria-label={closeLabel}
						className="baui-sidebar-close"
						popoverTarget={panelId}
						popoverTargetAction="hide"
						variant="quiet"
					>
						{glyph(cross)}
					</IconButton>
				</div>
				{filled(search) && <div className="baui-sidebar-search">{search}</div>}
				<ul className="baui-sidebar-list baui-scroll-fade" id={`${panelId}-list`}>
					{children}
				</ul>
				{filled(footer) && <div className="baui-sidebar-footer">{footer}</div>}
				{filled(pinned) && <ul className="baui-sidebar-pinned">{pinned}</ul>}
			</SidebarPanel>
		</nav>
	);
};

export default Sidebar;
