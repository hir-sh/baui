import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { groups, type Product } from "../data/products";
import { reviews } from "../data/reviews";
import { bestSellers, returned, spans } from "../data/stats";
import { Card, Portrait } from "../parts";
import { useText } from "../text";

export const Reviews = ({ product }: { product: Product }) => {
	const { count, join, of, say, when } = useText();
	const own = reviews.filter((review) => review.product === product.id);
	return (
		<Card id="reviews" title={say("What people say", "آراء العملاء")}>
			{own.length ? (
				<Ui.List variant="divided">
					{own.map(({ customer, day, stars, text }) => (
						<Ui.ListItem
							key={day}
							description={of(text)}
							media={<Portrait customer={customerOf(customer)} />}
							meta={join(of(customerOf(customer).name), when(day))}
							title={say(`${count(stars)} of 5 stars`, `${count(stars)} من ٥ نجوم`)}
						/>
					))}
				</Ui.List>
			) : (
				<Ui.EmptyState>
					<Ui.Heading level={3}>{say("No reviews yet", "لا آراء بعد")}</Ui.Heading>
					<p>
						{say(
							"Customers get a friendly question two weeks after the delivery.",
							"يصل العملاء سؤال لطيف بعد أسبوعين من التسليم.",
						)}
					</p>
				</Ui.EmptyState>
			)}
		</Card>
	);
};

export const Facts = ({ product }: { product: Product }) => {
	const { count, money, of, say } = useText();
	const year = spans("year").now;
	// What customers paid then, whatever the product costs today.
	const past = bestSellers(year).find((sale) => sale.product.id === product.id);
	const back = returned(year).filter(({ lines }) => lines.some((line) => line.product.id === product.id));
	const facts = [
		[say("Group", "المجموعة"), of(groups[product.group])],
		[say("Shelf", "الرف"), product.shelf],
		[say("Colors", "الألوان"), count(Math.max(product.variants.length, 1))],
		[say("Worth in stock", "قيمة المخزون"), money(product.stock * product.price)],
		[say("Sold in a year", "المبيع خلال سنة"), count(past?.pieces ?? 0)],
		[say("Sales in a year", "المبيعات خلال سنة"), money(past?.value ?? 0)],
		[say("Orders sent back", "طلبات مرتجعة"), count(back.length)],
	] as const;
	return (
		<Card id="facts" title={say("Details", "التفاصيل")}>
			<Ui.DescriptionList align="end">
				{facts.map(([term, value]) => (
					<div key={term}>
						<dt>{term}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</Ui.DescriptionList>
		</Card>
	);
};
