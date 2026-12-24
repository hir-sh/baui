import * as Ui from "../../../src";
import { picture } from "../data/products";
import { useShop } from "../shop";
import { useText } from "../text";

export const Pack = () => {
	const { plural, say, time } = useText();
	const { toPack } = useShop();
	const [first] = toPack;
	if (!first) {
		return (
			<Ui.Tile
				image={picture("stool")}
				title={say("Everything is packed", "كل شيء مغلّف")}
				tone="mint"
				value={say("Time for a tea", "حان وقت الشاي")}
			/>
		);
	}
	return (
		<Ui.Tile
			image={picture("lounge-chair")}
			title={plural(
				toPack.length,
				{ one: "# order to pack", other: "# orders to pack" },
				{ one: "طلب واحد للتغليف", two: "طلبان للتغليف", few: "# طلبات للتغليف", other: "# طلبًا للتغليف" },
			)}
			tone="mint"
			value={say(`Courier comes at ${time(16 * 60)}`, `يصل المندوب الساعة ${time(16 * 60)}`)}
		>
			<Ui.Link href={`#orders/${String(first.id)}`} variant="primary">
				{say("Start packing", "ابدأ التغليف")}
			</Ui.Link>
		</Ui.Tile>
	);
};
