import type { FocusEvent, MouseEvent, ReactNode } from "react";

import { follows } from "@/shared/events";

/** Whether only the icons show. "auto" leaves it to the width of the window. */
export type Collapsed = boolean | "auto";

interface SidebarPanelProps {
	id: string;
	rail: Collapsed;
	children: ReactNode;
	/** Runs with the panel when a group in the rail needs the labels. */
	onExpand: (panel: HTMLElement) => void;
}

// Browsers send toggle events in a later task, so a press or focus change right after opening could
// still see the old state. The panel itself always knows. Browsers without popovers reject the selector.
const isDrawer = (panel: HTMLElement) => "hidePopover" in panel && panel.matches(":popover-open");

// With "auto" only CSS knows whether the rail shows. There it hides the chevron of every group.
const isRail = (group: Element) =>
	Array.from(group.querySelectorAll(".baui-sidebar-chevron")).some(
		(chevron) => getComputedStyle(chevron).display === "none",
	);

// A link or focus leaving the drawer closes it. In the icon rail a group opens in the full sidebar, since the rail has
// no room for its links.
const panelEvents = (rail: Collapsed, expand: SidebarPanelProps["onExpand"]) => {
	const widen = (event: MouseEvent<HTMLDivElement>, target: Element | undefined) => {
		const group = target?.closest(".baui-sidebar-summary")?.parentElement;
		if (group instanceof HTMLDetailsElement && (rail === "auto" ? isRail(group) : rail)) {
			event.preventDefault();
			group.open = true;
			expand(event.currentTarget);
		}
	};
	const onClick = (event: MouseEvent<HTMLDivElement>) => {
		// The innermost element the click passed through.
		const target = event.nativeEvent.composedPath().find((node) => node instanceof Element);
		if (!isDrawer(event.currentTarget)) {
			widen(event, target);
		} else if (follows(event)) {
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
