import * as Ui from "../../../src";
import { bestSellers, between } from "../data/stats";
import { Card, Thumb } from "../parts";
import { useText } from "../text";
import { type Range, ranges } from "./ranges";

export const Best = ({ range }: { range: Range }) => {
	const { count, money, of, say } = useText();
	const list = bestSellers(between(1 - ranges[range], 0)).slice(0, 8);
	return (
		<Card
			action={
				<Ui.Link href="#products" variant="quiet">
					{say("Products", "المنتجات")}
				</Ui.Link>
			}
			id="best"
			title={say("Best sellers", "الأكثر مبيعًا")}
		>
			<Ui.DataTable compact>
				<thead>
					<tr>
						<th scope="col">{say("Product", "المنتج")}</th>
						<th scope="col">{say("Compared", "مقارنة")}</th>
						<th data-cell="amount" scope="col">
							{say("Sales", "المبيعات")}
						</th>
					</tr>
				</thead>
				<tbody>
					{list.map(({ pieces, product, value }) => (
						<tr key={product.id}>
							<th data-cell="primary" scope="row">
								<Thumb product={product} />
								<Ui.Link href={`#products/${product.id}`}>{of(product.name)}</Ui.Link>
							</th>
							<td data-cell="secondary">
								<Ui.Meter
									aria-label={of(product.name)}
									max={list[0]?.value ?? 1}
									tone="lavender"
									value={value}
									valueLabel={say(`${count(pieces)} pieces`, `${count(pieces)} قطعة`)}
								/>
							</td>
							<td data-cell="amount">{money(value)}</td>
						</tr>
					))}
				</tbody>
			</Ui.DataTable>
		</Card>
	);
};
