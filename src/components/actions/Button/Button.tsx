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

/** Native action. Set type="submit" explicitly for form submission. */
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
