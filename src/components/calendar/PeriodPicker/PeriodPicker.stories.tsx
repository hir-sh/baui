import { choice, example, translated } from "@stories/example";
import { useState } from "react";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";
import { type Period, periodDates } from "@/shared/calendar/periods";

import PeriodPicker from "./PeriodPicker";

export default { title: "Calendar/PeriodPicker", component: PeriodPicker };

const now = "2026-12-14";
const names = [
	["last-7-days", "Last 7 days", "آخر ٧ أيام"],
	["last-30-days", "Last 30 days", "آخر ٣٠ يومًا"],
	["month-to-date", "This month", "هذا الشهر"],
	["last-month", "Last month", "الشهر الماضي"],
	["year-to-date", "This year", "هذه السنة"],
] as const;
const presets = names.map(([value, label]) => ({ value, label }));

export const Playground = example(
	"PeriodPicker",
	{
		presets,
		labels: { name: "Period", start: "From", end: "To", apply: "Show" },
		lang: "en-GB",
		defaultValue: "last-30-days",
		max: now,
		icon: (
			<Icon>
				<path d="M7 3v3m10-3v3M4 10h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
			</Icon>
		),
		onValueChange: fn(),
	},
	({ lang, onValueChange, ...props }) => {
		const [period, setPeriod] = useState<Period>(props.defaultValue ?? "last-30-days");
		const dates = periodDates(period, { now });
		const format = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" });
		return (
			<Panel aria-labelledby="period-sales" dir={props.dir} lang={lang} style={{ maxInlineSize: "32rem" }}>
				<PanelHeader>
					<Heading id="period-sales">{lang.startsWith("ar") ? "المبيعات" : "Sales"}</Heading>
					<PeriodPicker
						{...props}
						lang={lang}
						onValueChange={(next) => {
							setPeriod(next);
							onValueChange?.(next);
						}}
					/>
				</PanelHeader>
				<Text>{dates && format.formatRange(Date.parse(dates.start), Date.parse(dates.end))}</Text>
			</Panel>
		);
	},
	{ onValueChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, {
	lang: "ar-EG",
	labels: { name: "الفترة", start: "من", end: "إلى", apply: "عرض" },
	presets: names.map(([value, , label]) => ({ value, label })),
});
