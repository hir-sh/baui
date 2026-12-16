import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type ProductProps = Omit<ComponentPropsWithRef<"li">, "children"> & {
	/** Muted supporting line under the name, e.g. units sold. */
	detail: ReactNode;
	/** Image URL. The image stays decorative because the name identifies the product. */
	image: string;
	/** Product name, the row's main text. */
	name: ReactNode;
	/** Formatted price, shown stronger at the end of the row. */
	price: ReactNode;
};

/** Supply a decorative image URL, product name, supporting detail and formatted price. */
const Product = ({ className, detail, image, name, price, ...props }: ProductProps) => (
	<li {...props} className={classes("baui-product", className)}>
		<img alt="" src={image} />
		<div>
			{name}
			<small>{detail}</small>
		</div>
		<strong>{price}</strong>
	</li>
);

export default Product;
