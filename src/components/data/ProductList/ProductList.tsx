import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type ListProps = ComponentPropsWithRef<"ol"> & {
	/** Show every product as a row on phones instead of the swipeable preview. */
	expanded?: boolean;
	/** Let the phone preview scroll to the screen edges when the list sits inside a page gutter. */
	bleed?: boolean;
};

/** Pair the phone preview with a link to an expanded list for access without swiping. Use bleed inside a page gutter. */
const ProductList = ({ bleed, className, expanded, ...props }: ListProps) => (
	<ol
		tabIndex={expanded === true ? undefined : 0}
		{...props}
		className={classes("baui-products", className)}
		data-bleed={bleed}
		data-expanded={expanded}
	/>
);

export default ProductList;
