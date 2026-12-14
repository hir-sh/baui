import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { bag } from "@stories/samples";

import ProductList from "@/components/data/ProductList";

import Product from "./Product";

export default { title: "Data/Product", component: Product };

export const Playground = example("Product", bag, (props) => (
	<ProductList>
		<Product {...props} />
	</ProductList>
));

export const Translated = translated(Playground, { ...ar.product });
