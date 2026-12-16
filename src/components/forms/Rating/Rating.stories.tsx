import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Rating from "./Rating";

export default { title: "Forms/Rating", component: Rating };

// Report choices in the Actions panel, or leave the rating without a listener.
const listener = {
	onValueChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
};

export const Playground = example(
	"Rating",
	{
		"aria-label": "Rate order #1042",
		name: "rating",
		labels: ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"],
		defaultValue: 4,
		disabled: false,
		required: false,
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "28rem" }}>
			<Stack>
				<Heading>{props.lang === "ar" ? "كيف كان طلبك؟" : "How was your order?"}</Heading>
				<Rating {...props} />
			</Stack>
		</Panel>
	),
	listener,
);

export const Translated = translated(Playground, {
	"aria-label": "قيّم الطلب رقم ١٠٤٢",
	labels: ["نجمة واحدة", "نجمتان", "٣ نجوم", "٤ نجوم", "٥ نجوم"],
});
