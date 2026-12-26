import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Tiles of different sizes on twelve columns, for an overview. Put each tile in a BentoItem. Tiles keep the order
 * you write, so let the columns of each row add up to 12, and put a tall tile before the low ones that stand beside
 * it.
 *
 * @use An overview of different things at a glance, such as the start page of an app or the features on a landing page.
 * @instead Grid for cards that are all of one kind and size.
 * @instead Dashboard for one wide panel beside a narrow one.
 * @instead List for many similar things to work through.
 * @tip Give the most important tile the most room and a picture. Mix tinted Tiles with plain Panels.
 * @tip Fill every row to 12 columns. A tile with little text looks best in 3 to 5 columns.
 * @avoid Four equal tiles in a row. It looks like a template.
 * @avoid Two tiles of one tone side by side.
 */
const Bento = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-bento", className)} />
);

export default Bento;
