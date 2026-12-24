import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Disclosure from "./Disclosure";

export default { title: "Feedback/Disclosure", component: Disclosure };

export const Playground = example(
	"Disclosure",
	{
		summary: "When will my order arrive?",
		children: "Delivery takes three working days after dispatch.",
		open: true,
		onOpenChange: fn(),
	},
	(props) => (
		<Panel
			aria-labelledby="disclosure-delivery"
			dir={props.dir}
			lang={props.lang}
			style={{ maxInlineSize: "32rem" }}
		>
			<Stack gap="md">
				<Heading id="disclosure-delivery">{props.lang === "ar" ? "التوصيل" : "Delivery"}</Heading>
				<Disclosure {...props} />
			</Stack>
		</Panel>
	),
	{ onOpenChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } } },
);

export const Translated = translated(Playground, {
	summary: "متى سيصل طلبي بعد تأكيد الشحن؟",
	children: "يستغرق التوصيل ثلاثة أيام عمل من تاريخ الشحن.",
});
