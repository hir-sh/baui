import { example } from "@stories/example";
import type { ComponentProps } from "react";

import Link from "@/components/actions/Link";
import Panel from "@/components/layout/Panel";

import Calendar from "./Calendar";

export default { title: "Data/Calendar", component: Calendar };

const defaults = { month: "2026-12", lang: "en-US", weekStartsOn: 1 } as const;
const dayLink: NonNullable<ComponentProps<typeof Calendar>["renderDay"]> = ({ date, day, label }) => (
	<Link aria-label={label} href={`#${date}`}>
		{day}
	</Link>
);

export const Playground = example(
	"Calendar",
	{ ...defaults, renderDay: dayLink },
	// Storybook lets users clear even a required select.
	({ lang = defaults.lang, month = defaults.month, ...props }: Partial<ComponentProps<typeof Calendar>>) => (
		<Panel dir={props.dir} lang={lang} style={{ maxInlineSize: "35rem" }}>
			<Calendar {...props} lang={lang} month={month} />
		</Panel>
	),
	{
		month: {
			control: "select",
			options: Array.from({ length: 12 }, (_, index) => `2026-${String(index + 1).padStart(2, "0")}`),
		},
		lang: { control: "select", options: ["en-US", "de-DE", "fr-FR", "ar-EG", "ja-JP"] },
		renderDay: {
			control: "select",
			options: ["Date", "Link"],
			mapping: {
				Date: undefined,
				Link: dayLink,
			},
		},
	},
);

export const Translated = {
	...Playground,
	args: { ...Playground.args, dir: "rtl", lang: "ar-EG", weekStartsOn: 6, caption: "مواعيد التسليم في ديسمبر ٢٠٢٦" },
};
