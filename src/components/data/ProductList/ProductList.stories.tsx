import { example } from "@stories/example";
import { products } from "@stories/samples";

import Panel from "@/components/layout/Panel";

import ProductList from "./ProductList";

export default { title: "Data/ProductList", component: ProductList };

export const Playground = example("ProductList", { expanded: false, bleed: false }, (props) => (
	<Panel>
		<ProductList {...props}>{products}</ProductList>
	</Panel>
));
