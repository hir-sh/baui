import { example } from "@stories/example";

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
	},
	(props) => (
		<Panel aria-labelledby="delivery" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Stack gap="md">
				<Heading id="delivery">{props.lang === "ar" ? "التوصيل" : "Delivery"}</Heading>
				<Disclosure {...props} />
			</Stack>
		</Panel>
	),
);

export const Translated = {
	...Playground,
	args: {
		dir: "rtl",
		lang: "ar",
		open: true,
		summary: "متى سيصل طلبي بعد تأكيد الشحن؟",
		children: "يستغرق التوصيل ثلاثة أيام عمل من تاريخ الشحن.",
	},
};
