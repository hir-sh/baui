import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type ListProps = ComponentPropsWithRef<"ol"> & { expanded?: boolean; bleed?: boolean };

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
