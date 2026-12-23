import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { products } from "@stories/samples";

import Panel from "@/components/layout/Panel";

import ProductList from "./ProductList";

export default { title: "Data/ProductList", component: ProductList };

export const Playground = example("ProductList", { expanded: false, bleed: false }, (props) => (
	<Panel>
		<ProductList {...props}>{props.lang === "ar" ? ar.items : products}</ProductList>
	</Panel>
));

/** The whole catalog as tiles. */
export const Expanded = example("ProductList", { expanded: true }, Playground.render);

export const Translated = translated(Playground);
