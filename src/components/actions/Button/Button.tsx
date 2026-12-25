import type { MouseEvent, ReactElement } from "react";

import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import type { ButtonProps } from "@/types/actions";

// Cancelling the click also cancels form submission, invoker commands and popover toggles,
// which follow its default action. Stopping it keeps row and card handlers quiet as well.
const ignore = (event: MouseEvent) => {
	event.preventDefault();
	event.stopPropagation();
};

const busy = { "aria-busy": true, "aria-disabled": true, onClick: ignore } as const;

/**
 * Native action. Set type="submit" explicitly for form submission.
 *
 * @use Something that happens on this page, such as saving, sending, adding or opening a dialog.
 * @instead Link to go to another page or file, also when it should look like a button.
 * @instead IconButton for an action whose symbol everyone knows.
 * @instead Switch to turn a setting on or off.
 * @instead Segmented to change between views of the same content.
 * @tip Use one `primary` per page, dialog or tile, for the step most people take next. Without a `variant` a Button is
 * `primary`, so write `secondary` for the choice beside it, `quiet` for extras in panels and rows, and `danger` only for
 * the step that deletes something.
 * @tip Start the label with a verb and name the thing: "Send invoice", not "OK" or "Submit".
 * @tip Set `loading` while it works, so nobody presses twice.
 */
const Button = ({
	children,
	className,
	endIcon,
	fullWidth,
	loading,
	loadingLabel,
	startIcon,
	type = "button",
	variant,
	...props
}: ButtonProps): ReactElement => {
	const button = (
		<button
			{...props}
			{...(loading === true ? busy : {})}
			className={classes("baui-action", className)}
			data-full-width={fullWidth}
			data-variant={variant}
			type={type}
		>
			{startIcon}
			{children}
			{endIcon}
		</button>
	);
	if (loadingLabel === undefined) {
		return button;
	}
	// The region exists before the state changes, so screen readers announce the label.
	return (
		<>
			{button}
			<VisuallyHidden>
				<output>{loading === true ? loadingLabel : null}</output>
			</VisuallyHidden>
		</>
	);
};

export default Button;
