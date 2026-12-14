import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Use any native type, including date, search, range and color. */
const Input = ({ className, ...props }: ComponentPropsWithRef<"input">): ReactElement => (
	<input {...props} className={classes("baui-input", className)} />
);

export default Input;
