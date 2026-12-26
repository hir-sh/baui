import { type MouseEvent, type ReactElement, useId } from "react";

import Tip from "@/components/feedback/Tip";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import { describe, filled } from "@/shared/content";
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
 * `primary`, so write `secondary` for the choice beside it, `quiet` for extras in panels and rows, and `danger` only
 * for the step that deletes something.
 * @tip Start the label with a verb and name the thing: "Send invoice", not "OK" or "Submit".
 * @tip Set `loading` while it works, so nobody presses twice.
 * @tip Say why it waits in `tip`, with `aria-disabled` instead of `disabled`, so people can still reach it.
 * @avoid Two `primary` ones in view. Then nobody knows what comes next.
 * @avoid Going to another page from `onClick`. A Link also opens in a new tab and works without scripts.
 */
const Button = ({
	children,
	className,
	endIcon,
	fullWidth,
	loading,
	loadingLabel,
	startIcon,
	tip,
	type = "button",
	variant,
	...props
}: ButtonProps): ReactElement => {
	const tipId = useId();
	return (
		<>
			{filled(tip) && <Tip id={tipId}>{tip}</Tip>}
			<button
				{...props}
				{...(loading === true ? busy : {})}
				aria-describedby={describe(props, tip, tipId)}
				className={classes("baui-action", className)}
				data-full-width={fullWidth}
				data-variant={variant}
				type={type}
			>
				{startIcon}
				{children}
				{endIcon}
			</button>
			{/* The region exists before the state changes, so screen readers announce the label. */}
			{loadingLabel !== undefined && (
				<VisuallyHidden>
					<output>{loading === true ? loadingLabel : null}</output>
				</VisuallyHidden>
			)}
		</>
	);
};

export default Button;
