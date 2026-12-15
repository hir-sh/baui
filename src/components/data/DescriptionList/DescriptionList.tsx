import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type DescriptionListProps = ComponentPropsWithRef<"dl"> & {
	/** Rows put each term beside its details when there is room. Grid places short facts in columns. */
	layout?: "rows" | "grid";
};

/**
 * Show read-only facts about one record, such as an order summary. Wrap one dt and its dd
 * elements in each div. Keep terms short and put values in the details.
 */
const DescriptionList = ({ className, layout = "rows", ...props }: DescriptionListProps): ReactElement => (
	<dl {...props} className={classes("baui-description-list", className)} data-layout={layout} />
);

export default DescriptionList;
