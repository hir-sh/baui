import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type ListProps = ComponentPropsWithRef<"ol"> & {
	/** Show the whole catalog as a grid of tiles instead of short rows, which phones show as tiles to swipe through. A tile can take two columns with gridColumn "span 2" in its style. */
	expanded?: boolean;
	/** Let the phone preview scroll to the screen edges when the list sits inside a page gutter. */
	bleed?: boolean;
};

/**
 * Pair the phone preview with a link to an expanded list for access without swiping. Use bleed inside a page gutter.
 *
 * @use A short ranking of articles with picture, detail and price.
 * @instead Bento of Tiles for a shop window.
 * @instead DataGrid to manage a stock.
 * @avoid More than about six articles. Show the first ones and link to all.
 */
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
