import type { ComponentPropsWithRef, ReactElement } from "react";

import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { check } from "@/shared/glyphs";

type MenuItemProps = ComponentPropsWithRef<"button"> & {
	/** Danger marks a destructive action. Confirm it separately when it cannot be undone. */
	variant?: "danger";
	/** Make the item an independent option that stays open and shows a check when true. */
	checked?: boolean;
};

/**
 * Use a verb for actions. Put an optional decorative Icon before the label.
 *
 * @use One action in a Menu, or with `checked` one option.
 */
const MenuItem = ({
	checked,
	children,
	className,
	onClick,
	type = "button",
	variant,
	...props
}: MenuItemProps): ReactElement => {
	const checkable = checked !== undefined;
	return (
		<button
			{...props}
			aria-checked={checked}
			className={classes("baui-menu-item", className)}
			data-variant={variant}
			role={checkable ? "menuitemcheckbox" : "menuitem"}
			type={type}
			onClick={(event) => {
				onClick?.(event);
				// An action ends the menu and returns focus to its trigger. Options stay open.
				if (!checkable && !event.defaultPrevented) {
					event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
				}
			}}
		>
			{children}
			{checkable && (
				<Icon className="baui-menu-check">
					<path d={check} />
				</Icon>
			)}
		</button>
	);
};

export default MenuItem;
