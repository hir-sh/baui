import * as Ui from "../../../src";
import type { Product } from "../data/products";
import { daysLeft } from "../data/stats";
import { Card } from "../parts";
import { tell, useShop } from "../shop";
import { useText } from "../text";

// Rounds up to each color and not each color alone, so the pieces add up to the stock.
const stockByColor = ({ stock, variants }: Product) => {
	let share = 0;
	return variants.map((variant) => {
		const before = Math.round(stock * share);
		share += variant.share;
		return { left: Math.round(stock * share) - before, name: variant.name };
	});
};

export const Stock = ({ product }: { product: Product }) => {
	const { count, of, plural, say } = useText();
	const { ordered, restock } = useShop();
	const { stock } = product;
	const days = daysLeft(product, stock);
	const coming = ordered.includes(product.id);
	const parts = product.variants.length
		? stockByColor(product).map(({ left, name }) => ({ left, name: of(name) }))
		: [{ name: say("On the shelf", "على الرف"), left: stock }];
	return (
		<Card id="stock" title={say("Stock", "المخزون")}>
			<Ui.Stack>
				<Ui.Metric label={say("Pieces left", "القطع المتبقية")} tone="neutral" value={count(stock)} />
				<Ui.Stack gap="md">
					{parts.map(({ left, name }) => (
						<Ui.Meter
							key={name}
							label={name}
							max={Math.max(stock, 1)}
							value={left}
							valueLabel={count(left)}
							{...(left < 3 && { tone: "warning" as const })}
						/>
					))}
				</Ui.Stack>
				<Ui.Text tone="muted">
					{coming && say("40 more arrive tomorrow.", "تصل ٤٠ قطعة أخرى غدًا.")}
					{!coming &&
						days === Infinity &&
						say("Nothing sold in the last four weeks.", "لم يُبع شيء خلال آخر أربعة أسابيع.")}
					{!coming &&
						days < Infinity &&
						plural(
							days,
							{ one: "Lasts # more day.", other: "Lasts # more days." },
							{
								one: "يكفي ليوم واحد.",
								two: "يكفي ليومين.",
								few: "يكفي # أيام.",
								many: "يكفي # يومًا.",
								other: "يكفي # يوم.",
							},
						)}
				</Ui.Text>
				<Ui.Button
					variant="secondary"
					fullWidth
					onClick={() => {
						restock(product.id);
						if (!coming) {
							tell(say("40 pieces ordered", "طُلبت ٤٠ قطعة"), { tone: "success" });
						}
					}}
				>
					{coming ? say("Cancel the delivery", "إلغاء التوريد") : say("Order 40 more", "اطلب ٤٠ أخرى")}
				</Ui.Button>
			</Ui.Stack>
		</Card>
	);
};
