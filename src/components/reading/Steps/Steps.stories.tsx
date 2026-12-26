import { example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";

import Steps from "./Steps";

export default { title: "Reading/Steps", component: Steps };

export const Playground = example(
	"Steps",
	{
		headingLevel: 2,
		steps: [
			{ title: "Open your order", content: "The link is in the email we sent you." },
			{ title: "Choose what goes back", content: "You can keep some of it. We take the rest off the bill." },
			{ title: "Print the label and stick it on the box" },
		],
	},
	(props) => (
		<Panel>
			<Steps {...props} />
		</Panel>
	),
);

export const Translated = translated(Playground, {
	steps: [
		{ title: "افتح طلبك", content: "الرابط في الرسالة التي أرسلناها إليك." },
		{ title: "اختر ما تريد إعادته", content: "يمكنك الاحتفاظ ببعضه. نخصم الباقي من الفاتورة." },
		{ title: "اطبع الملصق وألصقه على العلبة" },
	],
});
