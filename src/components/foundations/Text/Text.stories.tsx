import { example, translated } from "@stories/example";

import Text from "./Text";

export default { title: "Foundations/Text", component: Text };

export const Playground = example(
	"Text",
	{ children: "Up 12.5% this month", size: "body", tone: "positive", tabular: true },
	(props) => <Text {...props} />,
);

export const Translated = translated(Playground, { children: "ارتفعت المبيعات بنسبة اثني عشر بالمئة هذا الشهر" });
