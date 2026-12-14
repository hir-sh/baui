import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { ButtonProps } from "@/types/actions";

/** Native action. Set type="submit" explicitly for form submission. */
const Button = ({ className, type = "button", variant, ...props }: ButtonProps): ReactElement => (
	<button {...props} className={classes("baui-action", className)} data-variant={variant} type={type} />
);

export default Button;
