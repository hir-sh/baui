import type { ReactElement } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import type { ButtonProps } from "@/types/actions";

/** Square target for a single icon. Supply a translated name for the action. */
const IconButton = ({
	className,
	variant = "secondary",
	...props
}: ButtonProps & { "aria-label": string }): ReactElement => (
	<Button {...props} className={classes("baui-icon-button", className)} variant={variant} />
);

export default IconButton;
