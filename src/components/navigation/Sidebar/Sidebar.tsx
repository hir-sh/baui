import { type FocusEvent, type MouseEvent, type ReactNode, type ToggleEvent, useId, useRef, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Navigation } from "@/types/navigation";

type SidebarProps = Navigation & {
	/** Names the menu button, such as "Menu". It opens the drawer on phones and shows or hides the labels on wider screens. */
	menuLabel: string;
	/** Names the button that closes the drawer on phones, such as "Close menu". */
	closeLabel: string;
	/** Logo first, then the product name in its own element. The icon rail keeps the logo. */
	brand?: ReactNode;
	/** Content under the links, such as the account or a status card. Hidden in the icon rail. */
	footer?: ReactNode;
	/** Show only icons on wider screens. Pair with onCollapsedChange. */
	collapsed?: boolean | undefined;
	/** Start as an icon rail without controlling the state afterwards. */
	defaultCollapsed?: boolean | undefined;
	/** Runs with the new state when the menu button or a group in the rail shows or hides the labels. */
	onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
};

type Drawer = Partial<Pick<HTMLElement, "hidePopover">>;

const glyph = (path: string) => (
	<Icon>
		<path d={path} />
	</Icon>
);

// The panel is a popover only on phones, where the menu button opens it as a drawer.
// There a link or focus leaving the drawer closes it. In the icon rail a group opens
// in the full sidebar, since the rail has no room for its links.
const usePanel = (rail: boolean, expand: () => void) => {
	const openRef = useRef(false);
	const close = (panel: Drawer) => {
		panel.hidePopover?.();
	};
	const widen = (event: MouseEvent, target: Element | undefined) => {
		const group = target?.closest(".baui-sidebar-summary")?.parentElement;
		if (rail && group instanceof HTMLDetailsElement) {
			event.preventDefault();
			group.open = true;
			expand();
		}
	};
	const onClick = (event: MouseEvent<HTMLDivElement>) => {
		// The innermost element the click passed through.
		const target = event.nativeEvent.composedPath().find((node) => node instanceof Element);
		if (!openRef.current) {
			widen(event, target);
		} else if (target?.closest("a")) {
			close(event.currentTarget);
		}
	};
	const onBlur = ({ currentTarget, relatedTarget }: FocusEvent<HTMLDivElement>) => {
		if (openRef.current && relatedTarget !== null && !currentTarget.contains(relatedTarget)) {
			close(currentTarget);
		}
	};
	// React passes each group's toggle event up to here too. Only the panel's own tells the drawer state.
	const onToggle = ({ currentTarget, newState, target }: ToggleEvent<HTMLDivElement>) => {
		if (target === currentTarget) {
			openRef.current = newState === "open";
		}
	};
	return { onBlur, onClick, onToggle };
};

const menu = "M4 7h16M4 12h16M4 17h16";

/**
 * Side navigation for an app with many sections. Put SidebarLink and SidebarGroup children in reading order and
 * label the landmark. Give top-level items an icon for the rail. On phones a menu button opens it as a drawer,
 * and in a Shell it shares the first row with a header right after it. Without scripts every label shows,
 * and groups and the drawer still open.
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
	const [own, setOwn] = useState(defaultCollapsed);
	const rail = collapsed ?? own;
	const change = (next: boolean) => {
		setOwn(next);
		onCollapsedChange?.(next);
	};
	const panel = usePanel(rail, () => {
		change(false);
	});
	return (
		<nav {...props} className={classes("baui-sidebar", className)} data-collapsed={rail}>
			<IconButton aria-label={menuLabel} className="baui-sidebar-open" popoverTarget={`${id}-panel`}>
				{glyph(menu)}
			</IconButton>
			<div className="baui-sidebar-panel" id={`${id}-panel`} popover="auto" {...panel}>
				<div className="baui-sidebar-head">
					<IconButton
						aria-controls={`${id}-list`}
						aria-expanded={!rail}
						aria-label={menuLabel}
						className="baui-sidebar-toggle"
						variant="quiet"
						onClick={() => {
							change(!rail);
						}}
					>
						{glyph(menu)}
					</IconButton>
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
