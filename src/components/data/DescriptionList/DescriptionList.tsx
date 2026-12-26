import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type DescriptionListProps = ComponentPropsWithRef<"dl"> & {
	/** Set end for amounts in rows, such as an order summary, so they end in one line at the edge. */
	align?: "start" | "end";
	/** Rows put each term beside its details when there is room. Grid places short facts in columns. */
	layout?: "rows" | "grid";
};

/**
 * Show read-only facts about one record, such as an order summary. Wrap one dt and its dd elements in each div. Keep
 * terms short and put values in the details.
 *
 * @use The facts about one thing, such as the price, the size and the stock of a product.
 * @instead DataTable for several things with the same facts.
 * @instead Metric for a number that matters by itself.
 * @avoid Rows without a value. Leave them out instead of printing a dash.
 */
const DescriptionList = ({ align, className, layout = "rows", ...props }: DescriptionListProps): ReactElement => (
	<dl {...props} className={classes("baui-description-list", className)} data-align={align} data-layout={layout} />
);

export default DescriptionList;
