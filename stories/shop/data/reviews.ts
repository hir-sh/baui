import type { Pair } from "../text";

/** What customers wrote. Home shows the first one. */
export const reviews: readonly { product: string; customer: number; day: number; stars: number; text: Pair }[] = [
	{
		product: "table-lamp",
		customer: 0,
		day: -1,
		stars: 5,
		text: ["Warm light, and the pleats look like paper art.", "ضوء دافئ، والطيات تبدو كعمل فني من الورق."],
	},
	{
		product: "lounge-chair",
		customer: 8,
		day: -4,
		stars: 5,
		text: ["Nobody in this house reads anywhere else now.", "لم يعد أحد في البيت يقرأ في مكان آخر."],
	},
	{
		product: "dining-chair",
		customer: 4,
		day: -2,
		stars: 5,
		text: ["Light, sturdy and easy to clean.", "خفيف ومتين وسهل التنظيف."],
	},
	{
		product: "planter",
		customer: 5,
		day: -1,
		stars: 4,
		text: ["Beautiful clay. The second one arrived without a crack.", "طين جميل. وصل الثاني دون أي شرخ."],
	},
	{ product: "vase", customer: 2, day: -9, stars: 5, text: ["Simple, heavy and calm.", "بسيطة وثقيلة وهادئة."] },
	{
		product: "mug",
		customer: 11,
		day: -10,
		stars: 4,
		text: ["A little small for my tea, but lovely to hold.", "صغير قليلًا على كوب الشاي، لكنه مريح في اليد."],
	},
	{
		product: "table-lamp",
		customer: 14,
		day: -16,
		stars: 4,
		text: ["Pretty. The cable could be longer.", "جميل. ليت السلك أطول قليلًا."],
	},
	{
		product: "cushion",
		customer: 9,
		day: -18,
		stars: 5,
		text: ["Soft wool that keeps its shape.", "صوف ناعم يحافظ على شكله."],
	},
];
