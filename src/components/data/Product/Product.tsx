import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type ProductProps = Omit<ComponentPropsWithRef<"li">, "children"> & {
	detail: ReactNode;
	image: string;
	name: ReactNode;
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
