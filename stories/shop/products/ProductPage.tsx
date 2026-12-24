import { useState } from "react";

import * as Ui from "../../../src";
import type { Product } from "../data/products";
import { icon } from "../parts";
import { useText } from "../text";
import { Facts, Reviews } from "./Facts";
import { Gallery } from "./Gallery";
import { ProductForm } from "./ProductForm";
import { Sales } from "./Sold";
import { Stock } from "./Stock";

export const ProductPage = ({ product }: { product: Product }) => {
	const { of, say } = useText();
	const [editing, setEditing] = useState(false);
	return (
		<Ui.Stack>
			<div>
				<Ui.Breadcrumb aria-label={say("You are here", "موقعك")}>
					<Ui.BreadcrumbItem>
						<Ui.Link href="#products">{say("Products", "المنتجات")}</Ui.Link>
					</Ui.BreadcrumbItem>
					<Ui.BreadcrumbItem>{of(product.name)}</Ui.BreadcrumbItem>
				</Ui.Breadcrumb>
				<Ui.Cluster className="shop-head" justify="between">
					<Ui.Heading level={1}>{of(product.name)}</Ui.Heading>
					<Ui.ActionBar>
						<Ui.Button
							startIcon={icon("gear")}
							onClick={() => {
								setEditing(true);
							}}
						>
							{say("Edit", "تعديل")}
						</Ui.Button>
					</Ui.ActionBar>
				</Ui.Cluster>
			</div>
			<Ui.Bento>
				<Ui.BentoItem columns={7} rows={2}>
					<Gallery key={product.image} product={product} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={5} rows={2}>
					<Stock product={product} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={8}>
					<Sales product={product} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Facts product={product} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Reviews product={product} />
				</Ui.BentoItem>
			</Ui.Bento>
			<ProductForm
				open={editing}
				product={product}
				onClose={() => {
					setEditing(false);
				}}
			/>
		</Ui.Stack>
	);
};
