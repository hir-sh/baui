import type { ComponentPropsWithRef, KeyboardEvent, ToggleEvent } from "react";

import Popup, { type PopupState } from "@/components/feedback/Popup";
import { classes } from "@/shared/classes";
import { direct } from "@/shared/events";
import { rove, seek } from "@/shared/rove";

type MenuProps = ComponentPropsWithRef<"div"> &
	PopupState & {
		/** Matches the trigger's popoverTarget. */
		id: string;
		/** Names the menu, usually like its trigger. */
		"aria-label": string;
	};

const items = "[role^=menuitem]:not(:disabled, [aria-disabled=true])";
const steps = { ArrowDown: 1, ArrowUp: -1 };

// The popover opens, closes on Escape or an outside click and returns focus without scripts.
// Menu roles also expect arrow keys, a jump to the typed letter, focus on the first item and closing on Tab.
const move = (event: KeyboardEvent<HTMLDivElement>) => {
	const menu = event.currentTarget;
	if (event.key === "Tab") {
		menu.hidePopover();
		return;
	}
	const options = [...menu.querySelectorAll<HTMLElement>(items)];
	const from = options.findIndex((item) => item === event.target);
	// A field that an app puts into the menu keeps its letters.
	const typed = from !== -1 || event.target === menu;
	const labels = typed ? options.map((item) => item.textContent) : [];
	const next = rove(event, steps, options.length, from) ?? seek(event, labels, from);
	if (next !== undefined) {
		event.preventDefault();
		options[next]?.focus();
	}
};

const focusFirst = (event: ToggleEvent<HTMLDivElement>) => {
	if (event.newState === "open") {
		event.currentTarget.querySelector<HTMLElement>(items)?.focus();
	}
};

/**
 * Offer a short list of actions or options behind one button, such as row actions. Give the trigger popoverTarget
 * set to this id and aria-haspopup="menu", then render the menu right after it.
 *
 * @use Two or more actions needed now and then, behind one button.
 * @instead Button when there is a single action, or for the main one.
 * @instead Select to choose a value in a form.
 * @instead Sidebar to move between the pages of an app.
 * @instead Navbar to move between the pages of a website.
 * @tip Use MenuItem for what happens here, MenuLink for places to go and MenuGroup for a heading or one choice.
 * @tip Put the action that deletes something last, as `variant="danger"`.
 * @avoid Hiding the one thing most people came for in it.
 */
const Menu = ({ className, onKeyDown, onToggle, ...props }: MenuProps) => (
	<Popup
		{...props}
		as="div"
		className={classes("baui-menu", className)}
		role="menu"
		tabIndex={-1}
		onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
			onKeyDown?.(event);
			move(event);
		}}
		onToggle={(event: ToggleEvent<HTMLDivElement>) => {
			onToggle?.(event);
			direct(focusFirst)(event);
		}}
	/>
);

export default Menu;
