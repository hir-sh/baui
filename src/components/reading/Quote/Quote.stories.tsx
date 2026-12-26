import { example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";

import Quote from "./Quote";

export default { title: "Reading/Quote", component: Quote };

export const Playground = example(
	"Quote",
	{
		children: "We close the books on Friday now, not on Sunday night.",
		by: "Ines Moreau",
		detail: "Runs a bakery with 14 people",
		media: <Avatar alt="" name="Ines Moreau" size="xl" />,
		size: "lg",
	},
	(props) => (
		<Panel>
			<Quote {...props} />
		</Panel>
	),
);

export const Translated = translated(Playground, {
	children: "نُغلق الدفاتر الآن يوم الجمعة، لا ليلة الأحد.",
	by: "إيناس مورو",
	detail: "تدير مخبزًا يعمل فيه ١٤ شخصًا",
	media: <Avatar alt="" name="إيناس مورو" size="xl" />,
});
