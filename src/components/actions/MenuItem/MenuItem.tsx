import type { ComponentPropsWithRef, ReactElement } from "react";

import ShortcutKeys from "@/components/actions/ShortcutKeys";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { check } from "@/shared/glyphs";
import type { Shortcut } from "@/types/actions";

type MenuItemProps = ComponentPropsWithRef<"button"> &
	Shortcut & {
		/** Danger marks a destructive action. Confirm it separately when it cannot be undone. */
		variant?: "danger";
		/** Make the item an independent option that stays open and shows a check when true. */
		checked?: boolean;
	};

/**
 * Use a verb for actions. Put an optional decorative Icon before the label.
 *
 * @use One action in a Menu, or with `checked` one option that goes on and off.
 * @instead MenuLink to go to another page.
 * @instead MenuGroup with `options` for one choice of several.
 * @avoid A label that needs a guess, such as "Options". Say what happens.
 */
const MenuItem = ({
	checked,
	children,
	className,
	onClick,
	role = checked === undefined ? "menuitem" : "menuitemcheckbox",
	shortcut,
	type = "button",
	variant,
	...props
}: MenuItemProps): ReactElement => (
	<button
		{...props}
		aria-checked={checked}
		className={classes("baui-menu-item", className)}
		data-variant={variant}
		role={role}
		type={type}
		onClick={(event) => {
			onClick?.(event);
			// An action or a choice ends the menu and returns focus to its trigger. Checkboxes stay open for more.
			if (role !== "menuitemcheckbox" && !event.defaultPrevented) {
				event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
			}
		}}
	>
		{children}
		<ShortcutKeys keys={shortcut} />
		{checked !== undefined && (
			<Icon className="baui-menu-check">
				<path d={check} />
			</Icon>
		)}
	</button>
);

export default MenuItem;
