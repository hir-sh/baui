import * as Ui from "../../../src";
import { imageOf, picture } from "../data/products";
import { bestSellers, daysLeft, spans } from "../data/stats";
import { useShop } from "../shop";
import { useText } from "../text";

/** The product that sells out first. */
export const useLow = () => {
	const { count, say, weekday } = useText();
	const { catalog, ordered } = useShop();
	const [low] = catalog
		.map((product) => ({ product, days: daysLeft(product, product.stock) }))
		.filter(({ days }) => days < 7)
		.toSorted((a, b) => a.days - b.days);
	if (!low) {
		return undefined;
	}
	const { days, product } = low;
	const coming = ordered.includes(product.id);
	const left = count(product.stock);
	return {
		product,
		coming,
		text: coming
			? say("40 more arrive tomorrow", "تصل ٤٠ قطعة أخرى غدًا")
			: say(`${left} left, gone by ${weekday(days)}`, `بقيت ${left} وتنفد يوم ${weekday(days)}`),
	};
};

export const LowStock = () => {
	const { of, say } = useText();
	const { restock } = useShop();
	const low = useLow();
	if (!low) {
		return (
			<Ui.Tile
				description={say("Nothing sells out this week", "لا شيء ينفد هذا الأسبوع")}
				href="#products"
				title={say("Enough of everything", "المخزون كافٍ")}
				tone="blue"
			/>
		);
	}
	const { coming, product, text } = low;
	return (
		<Ui.Tile description={text} {...imageOf(product)} title={of(product.name)} tone="blue">
			<Ui.Button
				variant={coming ? "secondary" : "primary"}
				onClick={() => {
					restock(product.id);
				}}
			>
				{coming ? say("Undo", "تراجع") : say("Order 40", "اطلب ٤٠")}
			</Ui.Button>
		</Ui.Tile>
	);
};

export const Best = () => {
	const { of, plural, say } = useText();
	const [best] = bestSellers(spans("month").now);
	if (!best) {
		return undefined;
	}
	const { pieces, product } = best;
	return (
		<Ui.Tile
			description={of(product.name)}
			href={`#products/${product.id}`}
			image={picture(product.id)}
			title={say("Best seller", "الأكثر مبيعًا")}
			tone="lavender"
		>
			{plural(
				pieces,
				{ one: "# sold in 4 weeks", other: "# sold in 4 weeks" },
				{ one: "بيعت قطعة خلال ٤ أسابيع", few: "بيعت # قطع خلال ٤ أسابيع", other: "بيعت # قطعة خلال ٤ أسابيع" },
			)}
		</Ui.Tile>
	);
};
