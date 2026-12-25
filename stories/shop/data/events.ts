import type { Pair } from "../text";
import type { Product } from "./products";
import { isWorkday } from "./shipping";

export const kinds = {
	delivery: ["Deliveries", "التوصيل"],
	meeting: ["Meetings", "الاجتماعات"],
	sale: ["Sales", "التخفيضات"],
	stock: ["Stock", "المخزون"],
	shop: ["Shop", "المتجر"],
} as const satisfies Record<string, Pair>;

export type Kind = keyof typeof kinds;

export const kindTones = {
	delivery: "mint",
	meeting: "blue",
	sale: "peach",
	stock: "lavender",
	shop: "yellow",
} as const;
export const kindIcons = { delivery: "truck", meeting: "users", sale: "tag", stock: "package", shop: "store" } as const;

export interface Plan {
	id: string;
	kind: Kind;
	title: Pair;
	place?: Pair;
	day: number;
	/** Minutes from midnight. A plan without them takes the whole day. */
	from?: number;
	to?: number;
	/** The last day of a plan that takes several. */
	until?: number;
}

const at = (hour: number, minute = 0) => hour * 60 + minute;

/** What the shop orders arrives on the next morning. */
export const arrival = ({ id, name }: Product): Plan => ({
	id: `stock-${id}`,
	kind: "stock",
	title: [`40 × ${name[0]} arrive`, `وصول ٤٠ × ${name[1]}`],
	day: 1,
	from: at(9),
	to: at(9, 30),
});

const pickup = (day: number): Plan => ({
	id: `pickup${String(day)}`,
	kind: "delivery",
	title: ["Courier picks up", "المندوب يستلم الطرود"],
	place: ["Back door", "الباب الخلفي"],
	day,
	from: at(16),
	to: at(16, 30),
});

const workdays = Array.from({ length: 34 }, (_, index) => index - 14).filter(isWorkday);

export const plans: readonly Plan[] = [
	...workdays.map(pickup),
	{ id: "window", kind: "shop", title: ["New shop window", "واجهة متجر جديدة"], day: -13, from: at(9), to: at(12) },
	{
		id: "photos",
		kind: "meeting",
		title: ["Photo day: lamps", "يوم تصوير المصابيح"],
		place: ["Studio Larsen", "استوديو لارسن"],
		day: -11,
		from: at(10),
		to: at(15),
	},
	{
		id: "chairs",
		kind: "stock",
		title: ["30 Ada chairs arrive", "وصول ٣٠ كرسي آدا"],
		day: -10,
		from: at(8, 30),
		to: at(9, 30),
	},
	{ id: "advent", kind: "sale", title: ["Advent weekend", "عطلة نهاية أسبوع الميلاد"], day: -9, until: -8 },
	{ id: "tax", kind: "meeting", title: ["Tax adviser", "المستشار الضريبي"], day: -6, from: at(11), to: at(12) },
	{
		id: "newsletter",
		kind: "sale",
		title: ["Newsletter: gifts under £50", "النشرة: هدايا بأقل من ٥٠ جنيهًا"],
		day: -5,
		from: at(9),
		to: at(9, 30),
	},
	{ id: "count", kind: "stock", title: ["Count the stock", "جرد المخزون"], day: -3, from: at(14), to: at(17) },
	{
		id: "weaver",
		kind: "meeting",
		title: ["Call with the weaver", "مكالمة مع النسّاج"],
		place: ["Prices for spring fabric", "أسعار أقمشة الربيع"],
		day: 0,
		from: at(10),
		to: at(10, 45),
	},
	{
		id: "lunch",
		kind: "meeting",
		title: ["Lunch with Noah", "غداء مع نوح"],
		place: ["Harbour café", "مقهى الميناء"],
		day: 0,
		from: at(12, 30),
		to: at(13, 30),
	},
	{
		id: "winter",
		kind: "sale",
		title: ["Winter sale", "تخفيضات الشتاء"],
		place: ["12 products, 20% off", "١٢ منتجًا بخصم ٢٠٪"],
		day: 0,
		from: at(18),
		to: at(19),
	},
	{
		id: "stools",
		kind: "stock",
		title: ["Stools arrive", "وصول المقاعد"],
		place: ["12 pieces for the winter sale", "١٢ قطعة لتخفيضات الشتاء"],
		day: 1,
		from: at(9),
		to: at(11),
	},
	{
		id: "spring",
		kind: "meeting",
		title: ["Spring photos", "صور الربيع"],
		place: ["Studio Larsen", "استوديو لارسن"],
		day: 1,
		from: at(10),
		to: at(12, 30),
	},
	{
		id: "wrapping",
		kind: "shop",
		title: ["Gift wrapping", "تغليف الهدايا"],
		place: ["At the till", "عند الصندوق"],
		day: 3,
		until: 5,
	},
	{
		id: "florist",
		kind: "meeting",
		title: ["Florist brings the tree", "بائع الزهور يحضر الشجرة"],
		day: 4,
		from: at(9, 30),
		to: at(10),
	},
	{
		id: "team",
		kind: "meeting",
		title: ["Team breakfast", "فطور الفريق"],
		place: ["Upstairs", "الطابق العلوي"],
		day: 2,
		from: at(8, 30),
		to: at(9, 15),
	},
	{
		id: "cutoff",
		kind: "delivery",
		title: ["Last day to order for Christmas", "آخر يوم للطلب قبل عيد الميلاد"],
		day: 6,
	},
	{ id: "late", kind: "shop", title: ["Open until 21:00", "مفتوح حتى ٢١:٠٠"], day: 3, from: at(18), to: at(21) },
	{
		id: "party",
		kind: "shop",
		title: ["Evening for regulars", "أمسية للعملاء الدائمين"],
		place: ["30 guests", "٣٠ ضيفًا"],
		day: 4,
		from: at(19),
		to: at(22),
	},
	{
		id: "potter",
		kind: "meeting",
		title: ["Visit the potter", "زيارة الخزّاف"],
		place: ["Bath", "باث"],
		day: 8,
		from: at(11),
		to: at(13),
	},
	{ id: "closed", kind: "shop", title: ["Shop closed", "المتجر مغلق"], day: 11, until: 14 },
	{ id: "january", kind: "sale", title: ["January sale", "تخفيضات يناير"], day: 18, until: 25 },
	{
		id: "review",
		kind: "meeting",
		title: ["Look back at 2026", "نظرة على عام ٢٠٢٦"],
		day: 16,
		from: at(10),
		to: at(11, 30),
	},
];
