import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import type { Order } from "../data/order";
import { productOf } from "../data/products";
import { reviews } from "../data/reviews";
import { average, change, spans } from "../data/stats";
import { icon, useTrend } from "../parts";
import { useText } from "../text";

export const Praise = () => {
	const { count, of, say } = useText();
	const [review] = reviews;
	if (!review) {
		return undefined;
	}
	return (
		<Ui.Panel aria-labelledby="praise-title" tone="sand">
			<Ui.Stack gap="lg">
				<Ui.Heading id="praise-title" size={3}>
					{say(
						`${of(customerOf(review.customer).given)} about the ${of(productOf(review.product).name)}`,
						`${of(customerOf(review.customer).given)} عن ${of(productOf(review.product).name)}`,
					)}
				</Ui.Heading>
				<Ui.Heading level={3} size={2}>
					{of(review.text)}
				</Ui.Heading>
				<Ui.Badge icon={icon("star")} tone="warning">
					{say(`${String(review.stars)} of 5 stars`, `${count(review.stars)} من ٥ نجوم`)}
				</Ui.Badge>
			</Ui.Stack>
		</Ui.Panel>
	);
};

/** One number of the last four weeks against the four weeks before. */
export const Figure = ({ kind }: { kind: "orders" | "value" }) => {
	const { count, money, say } = useText();
	const trend = useTrend();
	const month = spans("month");
	const measure = (list: readonly Order[]) => (kind === "orders" ? list.length : average(list));
	const [current, before] = [measure(month.now), measure(month.before)];
	return (
		<Ui.Metric
			label={
				kind === "orders"
					? say("Orders in 4 weeks", "الطلبات خلال ٤ أسابيع")
					: say("Average order", "متوسط الطلب")
			}
			tone={kind === "orders" ? "mint" : "blue"}
			trend={trend(change(current, before))}
			value={kind === "orders" ? count(current) : money(current)}
		/>
	);
};
