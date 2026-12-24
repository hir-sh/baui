import type { Pair } from "../text";

export interface Message {
	id: string;
	from: "customer" | "shop";
	day: number;
	minutes: number;
	text: Pair;
	/** A picture or a product that the message shows. */
	picture?: string;
	product?: string;
}

export interface Conversation {
	id: string;
	customer: number;
	subject: Pair;
	unread: number;
	archived?: boolean;
	messages: readonly Message[];
	answers: readonly Pair[];
}

type Said = readonly [
	from: "customer" | "shop",
	day: number,
	hour: number,
	minute: number,
	text: Pair,
	extra?: Pick<Message, "picture" | "product">,
];

const talk = (
	about: Omit<Conversation, "answers" | "messages">,
	said: readonly Said[],
	answers: readonly Pair[] = [],
): Conversation => ({
	...about,
	answers,
	messages: said.map(([from, day, hour, minute, text, extra], index) => ({
		id: `${about.id}-${String(index)}`,
		from,
		day,
		minutes: hour * 60 + minute,
		text,
		...extra,
	})),
});

export const conversations: readonly Conversation[] = [
	talk(
		{ id: "maya", customer: 2, unread: 1, subject: ["Lune vase in white", "مزهرية لون باللون الأبيض"] },
		[
			[
				"customer",
				-3,
				14,
				12,
				[
					"Hello! I love the apricot vase I bought in the summer.",
					"مرحبًا! أحببت المزهرية المشمشية التي اشتريتها في الصيف.",
				],
			],
			[
				"shop",
				-3,
				14,
				40,
				["That makes our day, thank you! How do you use it?", "أسعدتنا كثيرًا، شكرًا لك! كيف تستخدمينها؟"],
			],
			[
				"customer",
				-3,
				15,
				5,
				["It stands by the window with dried flowers.", "وضعتها عند النافذة مع زهور مجففة."],
				{ picture: "colors/vase-apricot" },
			],
			[
				"customer",
				0,
				6,
				48,
				[
					"Does the Lune vase also come in white? It would be a present for my sister.",
					"هل تتوفر مزهرية لون باللون الأبيض أيضًا؟ أريدها هدية لأختي.",
				],
				{ product: "vase" },
			],
		],
		[
			["Yes, white arrives in January.", "نعم، يصل اللون الأبيض في يناير."],
			["Not yet, but apricot is here today.", "ليس بعد، لكن المشمشي متوفر اليوم."],
		],
	),
	talk(
		{ id: "james", customer: 1, unread: 1, subject: ["Delivery on Saturday", "التوصيل يوم السبت"] },
		[
			[
				"customer",
				0,
				8,
				14,
				[
					"I just ordered the Column side table. Can it arrive on a Saturday?",
					"طلبت للتو طاولة كولوم الجانبية. هل يمكن أن تصل يوم السبت؟",
				],
			],
			["customer", 0, 8, 15, ["I am at work during the week.", "أنا في العمل خلال الأسبوع."]],
		],
		[
			["Yes, Saturday between 9 and 12 works.", "نعم، يناسبنا السبت بين ٩ و١٢."],
			["The courier can leave it with a neighbour.", "يمكن للمندوب تركها لدى أحد الجيران."],
		],
	),
	talk({ id: "omar", customer: 7, unread: 0, subject: ["Where is my clock?", "أين ساعتي؟"] }, [
		["customer", -1, 17, 2, ["Good evening, has my wall clock left yet?", "مساء الخير، هل خرجت ساعة الحائط بعد؟"]],
		[
			"shop",
			-1,
			17,
			20,
			["Not yet. It leaves tomorrow and arrives on Wednesday.", "ليس بعد. تخرج غدًا وتصل يوم الأربعاء."],
		],
		["customer", -1, 17, 21, ["Perfect, thanks for the quick answer.", "ممتاز، شكرًا على الرد السريع."]],
	]),
	talk({ id: "amelia", customer: 4, unread: 0, subject: ["Two more Ada chairs", "كرسيان آخران من آدا"] }, [
		[
			"customer",
			-2,
			10,
			30,
			[
				"The chairs arrived. They look great around our old table.",
				"وصلت الكراسي. تبدو رائعة حول طاولتنا القديمة.",
			],
			{ picture: "dining-chair" },
		],
		[
			"shop",
			-2,
			10,
			52,
			[
				"What a lovely corner! Would you like to see a cushion that fits?",
				"يا لها من زاوية جميلة! هل ترغبين في رؤية وسادة تناسبها؟",
			],
		],
		[
			"customer",
			-2,
			11,
			4,
			["Yes please. And I am thinking about two more chairs.", "نعم من فضلك. وأفكر في كرسيين إضافيين."],
		],
		[
			"shop",
			-2,
			11,
			15,
			["We have 26 left, so there is no rush.", "لدينا ٢٦ كرسيًا، فلا داعي للعجلة."],
			{ product: "cushion" },
		],
	]),
	talk({ id: "lucas", customer: 5, unread: 0, subject: ["Planter with a crack", "أصيص به شرخ"] }, [
		[
			"customer",
			-5,
			9,
			41,
			["The planter has a small crack at the rim.", "في حافة الأصيص شرخ صغير."],
			{ picture: "planter" },
		],
		[
			"shop",
			-5,
			9,
			58,
			[
				"I am sorry! A new one leaves today. Please keep the old one.",
				"نعتذر منك! يخرج أصيص جديد اليوم. احتفظ بالقديم من فضلك.",
			],
		],
		["customer", -5, 10, 10, ["That is very kind. Thank you!", "هذا لطف كبير منكم. شكرًا!"]],
	]),
	talk({ id: "zoe", customer: 6, unread: 0, subject: ["Bulb for the Halm lamp", "لمبة لمصباح هالم"] }, [
		["customer", -6, 19, 33, ["Which bulb fits the Halm floor lamp?", "أي لمبة تناسب مصباح هالم الأرضي؟"]],
		[
			"shop",
			-5,
			8,
			45,
			["An E27 with up to 40 watts. Warm white looks best.", "لمبة E27 حتى ٤٠ واط. الأبيض الدافئ هو الأجمل."],
		],
	]),
	talk({ id: "noah", customer: 3, unread: 0, subject: ["Invoice for the studio", "فاتورة للاستوديو"] }, [
		[
			"customer",
			-8,
			12,
			20,
			["Could the invoice go to Taylor Studio?", "هل يمكن إصدار الفاتورة باسم استوديو تايلور؟"],
		],
		["shop", -8, 12, 31, ["Done. You find the new one in your account.", "تم. تجد الفاتورة الجديدة في حسابك."]],
	]),
	talk({ id: "sophia", customer: 0, unread: 0, subject: ["Thank you", "شكرًا لكم"] }, [
		[
			"customer",
			-12,
			20,
			15,
			["The lamp is even prettier in the evening.", "المصباح أجمل في المساء."],
			{ picture: "table-lamp" },
		],
		["shop", -11, 9, 5, ["We are happy to hear that!", "يسعدنا سماع ذلك!"]],
	]),
];
