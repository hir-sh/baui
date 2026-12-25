import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { picture } from "../data/products";
import { Faces } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import { packForms } from "../words";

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
			title={plural(toPack.length, ...packForms)}
			tone="mint"
			value={say(`Courier comes at ${time(16 * 60)}`, `يصل المندوب الساعة ${time(16 * 60)}`)}
		>
			<Ui.Stack gap="lg">
				<Faces people={toPack.map(({ customer }) => customerOf(customer))} />
				<Ui.Cluster>
					<Ui.Link href={`#orders/${String(first.id)}`} variant="primary">
						{say("Start packing", "ابدأ التغليف")}
					</Ui.Link>
				</Ui.Cluster>
			</Ui.Stack>
		</Ui.Tile>
	);
};
