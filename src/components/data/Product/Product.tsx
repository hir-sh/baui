import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type ProductProps = Omit<ComponentPropsWithRef<"li">, "children"> & {
	/** Supporting line, such as units sold or what is in stock. A tile shows it below the picture. */
	detail: ReactNode;
	/** Page of the article. A press anywhere on it opens the page. */
	href?: string;
	/** Image URL. The image stays decorative because the name identifies the product. */
	image: string;
	/** Product name, the row's main text. */
	name: ReactNode;
	/** Formatted price. A tile shows it below the name, a row at its end. */
	price: ReactNode;
	/** Tint of the tile, or of the picture in a row. By default neighbors take turns. */
	tone?: "lavender" | "blue" | "mint" | "peach";
};

/**
 * Supply a decorative image URL, product name, supporting detail and formatted price.
 *
 * @use One article in a ProductList.
 */
const Product = ({ className, detail, href, image, name, price, tone, ...props }: ProductProps) => (
	<li
		{...props}
		className={classes("baui-product", className)}
		data-linked={href !== undefined || undefined}
		data-tone={tone}
	>
		<img alt="" src={image} />
		<div>
			<span>{href === undefined ? name : <a href={href}>{name}</a>}</span>
			<small>{detail}</small>
		</div>
		<strong>{price}</strong>
	</li>
);

export default Product;
