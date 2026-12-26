import { example, translated } from "@stories/example";

import Stars from "./Stars";

export default { title: "Data/Stars", component: Stars };

export const Playground = example(
	"Stars",
	{ label: "4.5 out of 5 stars", value: 4.5, max: 5, children: "4.5 · 128 reviews" },
	(props) => <Stars {...props} />,
	{ value: { control: { type: "range", min: 0, max: 5, step: 0.1 } } },
);

export const Translated = translated(Playground, { label: "٤٫٥ من ٥ نجوم", children: "٤٫٥ · ١٢٨ تقييمًا" });
