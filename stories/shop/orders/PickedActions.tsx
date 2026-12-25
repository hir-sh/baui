import * as Ui from "../../../src";
import type { Order, State } from "../data/order";
import { icon } from "../parts";
import { tell, useShop } from "../shop";
import { useText } from "../text";

const packedForms = [
	{ one: "# order packed", other: "# orders packed" },
	{
		one: "تم تغليف طلب",
		two: "تم تغليف طلبين",
		few: "تم تغليف # طلبات",
		many: "تم تغليف # طلبًا",
		other: "تم تغليف # طلب",
	},
] as const;

/** What people do with several orders at once. */
export const PickedActions = ({
	file,
	onDone,
	orders,
}: {
	/** URL of the orders as a file. */
	file: string;
	onDone: () => void;
	orders: readonly Order[];
}) => {
	const { count, plural, say } = useText();
	const { setState, stateOf } = useShop();
	const ready = orders.filter((order) => stateOf(order) === "new");
	const mark = (state: State) => {
		for (const { id } of ready) {
			setState(id, state);
		}
	};
	const pack = () => {
		mark("packed");
		onDone();
		tell(plural(ready.length, ...packedForms), {
			tone: "success",
			action: {
				label: say("Undo", "تراجع"),
				onAction: () => {
					mark("new");
				},
			},
		});
	};
	return (
		<>
			<Ui.Link download="orders.csv" href={file} variant="secondary">
				{icon("download")} {say("Export", "تصدير")}
			</Ui.Link>
			{ready.length > 0 && (
				<Ui.Button onClick={pack}>
					{say(`Mark ${count(ready.length)} as packed`, `تحديد ${count(ready.length)} كمغلّف`)}
				</Ui.Button>
			)}
		</>
	);
};
