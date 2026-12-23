import { type ChartSummary, formats } from "../format";

const f = formats("ar-EG");

export const chart = {
	stockTrend: (from: number, to: number) => `تغيّر المخزون من ${f.count(from)} إلى ${f.count(to)} في ١٤ يومًا`,
	title: "الإيرادات",
	details: "التفاصيل",
	detailsLabel: "تفاصيل الإيرادات",
	current: "الفترة الحالية",
	previous: "الفترة السابقة",
	type: "نوع مخطط الإيرادات",
	line: "مخطط خطي",
	bar: "مخطط أعمدة",
	range: f.days,
	date: "التاريخ",
	amounts: "المبالغ اليومية",
	csvHeader: "التاريخ,الإيرادات (دولار أمريكي),الفترة السابقة (دولار أمريكي)",
	tick: f.count,
	caption: (range: string) => `الإيرادات اليومية بالدولار الأمريكي، ${range}`,
	summary: ({ day, peak, previous, range, total }: ChartSummary) =>
		`بلغت الإيرادات ${total} في الفترة ${range}، ارتفاعًا من ${previous}. وكانت الذروة ${peak} في ${day}.`,
	goal: (amount: string) => `الهدف اليومي ${amount}`,
	closed: "مغلق",
	channelCaption: (range: string) => `الإيرادات اليومية بالدولار الأمريكي حسب قناة البيع، ${range}`,
	channelSummary: (range: string, share: string) => `حقق المتجر الإلكتروني ${share} من الإيرادات في الفترة ${range}.`,
};
