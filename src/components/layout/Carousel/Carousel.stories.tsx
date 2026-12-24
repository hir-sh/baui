import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Carousel from "./Carousel";

export default { title: "Layout/Carousel", component: Carousel };

const english = [
	["A refund waits for your OK", "Order #1038 asks for $49 back.", "Review refund"],
	["Three products are low on stock", "City tote, Travel bag and one more.", "Restock"],
	["A payout failed", "Check the bank details for this week's payout.", "Open payouts"],
	["A new review to answer", "Five stars for the City tote, with a question.", "Reply"],
];

const arabic = [
	["استرداد ينتظر موافقتك", "يطلب الطلب ١٠٣٨ استرداد ٤٩ دولارًا.", "مراجعة الاسترداد"],
	["ثلاثة منتجات قارب مخزونها على النفاد", "حقيبة المدينة وحقيبة السفر ومنتج آخر.", "إعادة التخزين"],
	["فشلت دفعة", "تحقق من بيانات البنك لدفعة هذا الأسبوع.", "فتح الدفعات"],
	["مراجعة جديدة للرد عليها", "خمس نجوم لحقيبة المدينة مع سؤال.", "رد"],
];

// One slide shows on phones, so the range collapses to a single number there.
const slash = (first: number, last: number, count: number) =>
	`${first === last ? String(first) : `${String(first)}–${String(last)}`} / ${String(count)}`;
const arabicPosition = (first: number, last: number, count: number) => {
	const digits = (value: number) => value.toLocaleString("ar-EG");
	return `${first === last ? digits(first) : `${digits(first)}–${digits(last)}`} من ${digits(count)}`;
};

export const Playground = example(
	"Carousel",
	{ "aria-label": "Needs your attention", nextLabel: "Next", position: slash, previousLabel: "Previous" },
	(props) => (
		<div style={{ maxInlineSize: "64rem" }}>
			<Carousel {...props}>
				{(props.lang === "ar" ? arabic : english).map(([title, detail, action]) => (
					<li key={title}>
						<Panel style={{ display: "grid" }}>
							{/* The text takes the free height, so the buttons of all slides stand in one line. */}
							<Stack style={{ gridTemplateRows: "auto 1fr auto" }}>
								<Heading level={3}>{title}</Heading>
								<Text>{detail}</Text>
								<Button variant="secondary">{action}</Button>
							</Stack>
						</Panel>
					</li>
				))}
			</Carousel>
		</div>
	),
	{
		position: {
			control: "select",
			options: ["Slash", "Arabic", "None"],
			mapping: { Slash: slash, Arabic: arabicPosition, None: undefined },
		},
	},
);

export const Translated = translated(Playground, {
	"aria-label": "بحاجة إلى انتباهك",
	nextLabel: "التالي",
	position: arabicPosition,
	previousLabel: "السابق",
});
