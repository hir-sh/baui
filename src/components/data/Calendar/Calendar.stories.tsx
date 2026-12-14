import { example } from "@stories/example";
import type { ComponentProps } from "react";

import Link from "@/components/actions/Link";

import Calendar from "./Calendar";

export default { title: "Data/Calendar", component: Calendar };

const defaults = { month: "2026-12", lang: "en-US", weekStartsOn: 1 } as const;

export const Playground = example(
	"Calendar",
	defaults,
	// Storybook lets users clear even a required select.
	({ lang = defaults.lang, month = defaults.month, ...props }: Partial<ComponentProps<typeof Calendar>>) => (
		<Calendar {...props} lang={lang} month={month} />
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
				Link: ({ date, day, label }: { date: string; day: string; label: string }) => (
					<Link aria-label={label} href={`#${date}`}>
						{day}
					</Link>
				),
			},
		},
	},
);
