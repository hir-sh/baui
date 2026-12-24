import * as Ui from "../../../src";
import type { Order, State } from "../data/order";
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
const pickedForms = [
	{ one: "# order picked", other: "# orders picked" },
	{
		one: "طلب محدد",
		two: "طلبان محددان",
		few: "# طلبات محددة",
		many: "# طلبًا محددًا",
		other: "# طلب محدد",
	},
] as const;

/** What people do with several orders at once. */
export const Picked = ({
	onClear,
	onExport,
	orders,
}: {
	onClear: () => void;
	onExport: () => void;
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
		onClear();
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
		<Ui.Toolbar aria-label={say("Picked orders", "الطلبات المحددة")}>
			<Ui.Text weight="strong">{plural(orders.length, ...pickedForms)}</Ui.Text>
			{ready.length > 0 && (
				<Ui.Button variant="secondary" onClick={pack}>
					{say(`Mark ${count(ready.length)} as packed`, `تحديد ${count(ready.length)} كمغلّف`)}
				</Ui.Button>
			)}
			<Ui.Button variant="secondary" onClick={onExport}>
				{say("Export", "تصدير")}
			</Ui.Button>
			<Ui.Button variant="quiet" onClick={onClear}>
				{say("Clear", "مسح")}
			</Ui.Button>
		</Ui.Toolbar>
	);
};
