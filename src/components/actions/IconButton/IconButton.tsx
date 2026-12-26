import { type ReactElement, useId } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import type { ButtonProps } from "@/types/actions";

type IconButtonProps = Omit<ButtonProps, "endIcon" | "fullWidth" | "startIcon"> &
	({ "aria-label": string } | { "aria-labelledby": string }) & {
		/** Show a number on the icon, such as unread notifications. Hidden at 0 and shown as 99+ above 99. The name reads as the label followed by the number. */
		count?: number;
	};

// The visible count must be part of the name, after the label the app supplied.
const countedName = (props: ButtonProps, id: string, count: string) => {
	const labelledBy = props["aria-labelledby"];
	return labelledBy === undefined
		? { "aria-label": `${String(props["aria-label"])} ${count}` }
		: { "aria-labelledby": `${labelledBy} ${id}` };
};

/**
 * Square target for a single icon. Supply a translated name for the action with aria-label or aria-labelledby.
 *
 * @use A frequent action whose symbol everyone knows, such as close, search or more.
 * @instead Button when the symbol needs explaining or the action is the main one.
 * @instead Menu to put several actions behind one symbol.
 * @tip Name what it acts on: "Delete order 2048", not "Delete".
 * @tip Repeat the name as its `tip` where the symbol could mean several things.
 * @avoid More than three in a row. Put them into a Menu.
 */
const IconButton = ({
	children,
	className,
	count = 0,
	variant = "secondary",
	...props
}: IconButtonProps): ReactElement => {
	const id = useId();
	const counted = count > 0;
	const shown = count > 99 ? "99+" : String(count);
	return (
		<Button
			{...props}
			{...(counted ? countedName(props, id, shown) : {})}
			className={classes("baui-icon-button", className)}
			variant={variant}
		>
			{children}
			{counted && (
				<span className="baui-icon-button-count" id={id}>
					{shown}
				</span>
			)}
		</Button>
	);
};

export default IconButton;
