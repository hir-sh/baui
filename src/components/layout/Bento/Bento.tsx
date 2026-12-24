import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Tiles of different sizes on twelve columns, for an overview. Put each tile in a BentoItem. Tiles keep the order you write,
 * so let the columns of each row add up to 12, and put a tall tile before the low ones that stand beside it.
 */
const Bento = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-bento", className)} />
);

export default Bento;
