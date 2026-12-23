import type { FocusEvent, MouseEvent, ReactNode } from "react";

/** Whether only the icons show. "auto" leaves it to the width of the window. */
export type Collapsed = boolean | "auto";

interface SidebarPanelProps {
	id: string;
	rail: Collapsed;
	children: ReactNode;
	/** Runs when a group in the rail needs the labels. */
	onExpand: () => void;
}

// Browsers send toggle events in a later task, so a press or focus change right after opening could
// still see the old state. The panel itself always knows. Browsers without popovers reject the selector.
const isDrawer = (panel: HTMLElement) => "hidePopover" in panel && panel.matches(":popover-open");

// With "auto" only CSS knows whether the rail shows. The menu button that reports a rail shows only there.
const isRail = (panel: HTMLElement) =>
	Array.from(panel.querySelectorAll('.baui-sidebar-toggle[aria-expanded="false"]')).some(
		(button) => getComputedStyle(button).display !== "none",
	);

// A link or focus leaving the drawer closes it. In the icon rail a group opens in the full sidebar, since the rail has
// no room for its links.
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

/** The surface of a Sidebar: a drawer on phones, where it is a popover, and a panel beside the page on wider screens. */
const SidebarPanel = ({ children, id, onExpand, rail }: SidebarPanelProps) => (
	<div className="baui-sidebar-panel" id={id} popover="auto" {...panelEvents(rail, onExpand)}>
		{children}
	</div>
);

export default SidebarPanel;
