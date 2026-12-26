import { example, translated } from "@stories/example";

import Link from "@/components/actions/Link";
import Badge from "@/components/data/Badge";

import CompareTable from "./CompareTable";

export default { title: "Data/CompareTable", component: CompareTable };

const choose = (label: string, variant: "primary" | "secondary") => (
	<Link href="#choose" variant={variant}>
		{label}
	</Link>
);

export const Playground = example(
	"CompareTable",
	{
		label: "Plans side by side",
		items: [
			{ id: "solo", title: "Solo", description: "Free", action: choose("Start with Solo", "secondary") },
			{
				id: "studio",
				title: "Studio",
				badge: <Badge tone="mint">Most popular</Badge>,
				description: "€12 a month",
				action: choose("Try Studio", "primary"),
			},
			{ id: "team", title: "Team", description: "€29 a month", action: choose("Try Team", "secondary") },
		],
		highlighted: "studio",
		rows: [
			{ group: "Invoices", label: "Each month", values: { solo: "5", studio: "Unlimited", team: "Unlimited" } },
			{
				label: "Reminders",
				help: "In your own words from Studio on",
				values: { solo: true, studio: true, team: true },
			},
			{ label: "Tax set aside", values: { solo: false, studio: true, team: true } },
			{ group: "Working together", label: "People", values: { solo: "1", studio: "1", team: "Up to 10" } },
			{ label: "Login for your accountant", values: { solo: false, studio: false, team: true } },
		],
		labels: { yes: "Included", no: "Not included" },
	},
	(props) => <CompareTable {...props} />,
);

export const Translated = translated(Playground, {
	label: "مقارنة الباقات",
	items: [
		{ id: "solo", title: "فردي", description: "مجاني", action: choose("ابدأ مجانا", "secondary") },
		{
			id: "studio",
			title: "استوديو",
			badge: <Badge tone="mint">الأكثر طلبا</Badge>,
			description: "١٢ € شهريا",
			action: choose("جرب استوديو", "primary"),
		},
	],
	rows: [
		{ group: "الفواتير", label: "كل شهر", values: { solo: "٥", studio: "بلا حد" } },
		{ label: "تذكيرات", help: "بكلماتك في باقة استوديو", values: { solo: true, studio: true } },
		{ label: "تخصيص الضريبة", values: { solo: false, studio: true } },
	],
	labels: { yes: "متضمن", no: "غير متضمن" },
});
