import * as Ui from "../../../src";
import type { Product } from "../data/products";
import { sold } from "../data/stats";
import { useText } from "../text";

const orders = {
	sold: (a: Product, b: Product) => sold(b, -83, 0) - sold(a, -83, 0),
	price: (a: Product, b: Product) => a.price - b.price,
	stock: (a: Product, b: Product) => a.stock - b.stock,
};
export type Order = keyof typeof orders;
const isOrder = (value: string): value is Order => value in orders;

export const inOrder = (list: readonly Product[], order: Order) => list.toSorted(orders[order]);

/** The order of the pictures. The list has its own in the head of each column. */
export const Sort = ({ onChange, value }: { onChange: (order: Order) => void; value: Order }) => {
	const { say } = useText();
	const label = say("Sort", "ترتيب");
	return (
		<>
			<Ui.Button aria-haspopup="menu" popoverTarget="product-sort" variant="secondary">
				{label}
			</Ui.Button>
			<Ui.Menu aria-label={label} id="product-sort">
				<Ui.MenuGroup
					label={say("Show first", "اعرض أولًا")}
					options={[
						{ label: say("Best sellers", "الأكثر مبيعًا"), value: "sold" },
						{ label: say("Lowest price", "الأقل سعرًا"), value: "price" },
						{ label: say("Lowest stock", "الأقل مخزونًا"), value: "stock" },
					]}
					value={value}
					onValueChange={(next) => {
						if (isOrder(next)) {
							onChange(next);
						}
					}}
				/>
			</Ui.Menu>
		</>
	);
};
