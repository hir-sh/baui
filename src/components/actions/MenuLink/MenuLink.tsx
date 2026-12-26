import type { KeyboardEvent, ReactElement } from "react";

import NewTabMark from "@/components/actions/NewTabMark";
import ShortcutKeys from "@/components/actions/ShortcutKeys";
import { classes } from "@/shared/classes";
import { plain } from "@/shared/events";
import type { NewTab, Shortcut } from "@/types/actions";
import type { Destination } from "@/types/navigation";

// Space chooses a menu item, but browsers only follow a link on Enter.
const follow = (event: KeyboardEvent<HTMLAnchorElement>) => {
	if (event.key === " " && plain(event) && !event.defaultPrevented) {
		event.preventDefault();
		event.currentTarget.click();
	}
};

/**
 * One place to go in a Menu, as a real link: it opens in a new tab with the usual keys and works before scripts load.
 * A plain press closes the menu. Put an optional decorative Icon before the label.
 *
 * @use A page, a section or a file that a Menu leads to, such as "Settings" in an account menu.
 * @instead MenuItem when something happens on this page.
 * @instead Sidebar to move between the pages of an app.
 * @avoid Leading to a page that nothing else leads to. Many people never open the menu.
 */
const MenuLink = ({
	children,
	className,
	href,
	newTabLabel = "",
	onClick,
	onKeyDown,
	shortcut,
	...props
}: Destination & NewTab & Shortcut): ReactElement => (
	<a
		{...(newTabLabel === "" ? {} : { target: "_blank" })}
		{...props}
		className={classes("baui-menu-item", className)}
		href={href}
		role="menuitem"
		onClick={(event) => {
			onClick?.(event);
			// A router cancels the click and changes the page itself, so the menu closes then too.
			if (plain(event)) {
				event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
			}
		}}
		onKeyDown={(event) => {
			onKeyDown?.(event);
			follow(event);
		}}
	>
		{children}
		<NewTabMark label={newTabLabel} />
		<ShortcutKeys keys={shortcut} />
	</a>
);

export default MenuLink;
