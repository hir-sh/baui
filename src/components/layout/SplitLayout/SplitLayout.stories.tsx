import { choice, example, translated } from "@stories/example";
import { splitOrders } from "@stories/split";

import SplitLayout from "./SplitLayout";

export default { title: "Layout/SplitLayout", component: SplitLayout };

const { ar, en } = splitOrders;

/** The address names an order, so the order is open. In a narrow window it takes the place of the list. */
export const Playground = example("SplitLayout", { ...en, open: true }, (props) => <SplitLayout {...props} />, {
	children: { control: false },
	list: choice("Orders", en.list),
});

export const Translated = translated(Playground, ar);

/** The address of the list itself. A narrow window shows only the list. */
export const NothingOpen = { ...Playground, args: { ...Playground.args, open: false }, name: "Nothing open" };
