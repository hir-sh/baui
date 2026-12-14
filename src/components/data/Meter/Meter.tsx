import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Show a level such as storage usage. Give it a visible label and a localized reading. Use Progress for ongoing work. */
const Meter = ({ className, ...props }: ComponentPropsWithRef<"meter"> & { value: number }) => (
	<meter {...props} className={classes("baui-meter", className)} />
);

export default Meter;
