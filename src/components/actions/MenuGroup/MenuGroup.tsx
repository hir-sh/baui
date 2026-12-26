import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import MenuItem from "@/components/actions/MenuItem";
import { useControlled } from "@/hooks/useControlled";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

/** One value to choose in a MenuGroup. */
export interface MenuOption {
	value: string;
	label: ReactNode;
	disabled?: boolean;
}

type MenuGroupProps = Omit<ComponentPropsWithRef<"fieldset">, "defaultValue"> & {
	/** Heading above the items, which also names the group. Without one, name the group with aria-label. */
	label?: ReactNode;
	/** Values to choose one from, shown before any children. A press on one closes the menu. */
	options?: readonly MenuOption[];
	/** The chosen value when you control the state. Pair with onValueChange. */
	value?: string;
	/** The value chosen at first when the group keeps its own state. */
	defaultValue?: string;
	/** Called with the new value when someone chooses another one. */
	onValueChange?: (value: string) => void;
};

const none: readonly MenuOption[] = [];

/**
 * Items of a Menu that belong together, under a small heading. Pass `options` for one choice of several, or MenuItem
 * and MenuLink as children.
 *
 * @use Parts of a longer Menu, or one choice in it, such as what a list is sorted by.
 * @instead Segmented for two to four short options that fit on the page.
 * @instead Select to choose a value in a form.
 * @tip Use `checked` on a MenuItem for options that go on and off by themselves.
 * @avoid Headings in a menu of three or four items.
 */
const MenuGroup = ({
	children,
	className,
	defaultValue,
	label,
	onValueChange,
	options = none,
	value,
	...props
}: MenuGroupProps): ReactElement => {
	const [chosen, choose] = useControlled<string, string | undefined>(value, () => defaultValue, onValueChange);
	return (
		<fieldset {...props} className={classes("baui-menu-group", className)}>
			{filled(label) && <legend>{label}</legend>}
			{options.map((option) => {
				const checked = option.value === chosen;
				return (
					<MenuItem
						key={option.value}
						aria-checked={checked}
						checked={checked}
						disabled={option.disabled}
						role="menuitemradio"
						onClick={() => {
							if (!checked) {
								choose(option.value);
							}
						}}
					>
						{option.label}
					</MenuItem>
				);
			})}
			{children}
		</fieldset>
	);
};

export default MenuGroup;
