import { example, translated } from "@stories/example";

import Text from "./Text";

export default { title: "Foundations/Text", component: Text };

export const Playground = example(
	"Text",
	{ children: "Up 12.5% this month", size: "body", tone: "positive", tabular: true },
	(props) => <Text {...props} />,
);

export const Translated = translated(Playground, { children: "ارتفعت المبيعات بنسبة اثني عشر بالمئة هذا الشهر" });

const note = "Leave the parcel with the neighbour at number 12 if nobody answers the door after two rings.";

export const Clamped = example("Text", { children: note, lines: 2, title: note, tone: "muted" }, (props) => (
	<div style={{ maxWidth: "16rem" }}>
		<Text {...props} />
	</div>
));

export const Warning = {
	...Playground,
	args: { ...Playground.args, children: "Low stock: 3 left", tone: "warning", weight: "medium" },
};
