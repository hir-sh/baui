import { useText } from "../text";

export const ranges = { month: 28, quarter: 91, year: 364 } as const;

export type Range = keyof typeof ranges;

export const steps = { month: 1, quarter: 7, year: 28 } as const;

export const useWords = () => {
	const { say } = useText();
	return {
		month: say("4 weeks", "٤ أسابيع"),
		quarter: say("3 months", "٣ أشهر"),
		year: say("1 year", "سنة"),
		details: say("Show all numbers", "عرض كل الأرقام"),
	};
};
