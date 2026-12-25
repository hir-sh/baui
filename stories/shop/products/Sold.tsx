import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import type { Product } from "../data/products";
import { buyers, change, series, sold } from "../data/stats";
import { Card, Faces, useTrend } from "../parts";
import { useText } from "../text";
import { allNumbers } from "../words";

export const Sales = ({ product }: { product: Product }) => {
	const { count, day, days, of, say } = useText();
	const trend = useTrend();
	const weeks = series({ from: -83, to: 0 }, 12, (list) =>
		list.reduce(
			(total, { lines }) =>
				total +
				lines.filter((line) => line.product.id === product.id).reduce((sum, { pieces }) => sum + pieces, 0),
			0,
		),
	);
	const [total, before] = [sold(product, -83, 0), sold(product, -167, -84)];
	return (
		<Card
			action={<Faces people={buyers(product, -83, 0).map(customerOf)} />}
			id="sold"
			title={say("Sold in 12 weeks", "المبيع خلال ١٢ أسبوعًا")}
		>
			<Ui.Metric
				label={<Ui.VisuallyHidden>{say("Pieces", "القطع")}</Ui.VisuallyHidden>}
				tone="neutral"
				trend={trend(change(total, before))}
				value={count(total)}
			/>
			<Ui.Chart
				caption={say("Pieces sold each week", "القطع المباعة كل أسبوع")}
				columnLabel={say("Week", "الأسبوع")}
				data={weeks.map(({ from, to, value }) => ({ label: days(from, to), tickLabel: day(from), value }))}
				detailsLabel={of(allNumbers)}
				formatValue={count}
				summary={say(
					`${count(total)} pieces now, ${count(before)} in the twelve weeks before.`,
					`${count(total)} قطعة الآن مقابل ${count(before)} في الأسابيع الاثني عشر السابقة.`,
				)}
				valueLabel={say("Pieces", "القطع")}
				variant="bar"
				overview
			/>
		</Card>
	);
};
