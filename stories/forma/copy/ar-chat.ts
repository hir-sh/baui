import { formats, plural } from "../format";

const f = formats("ar-EG");

export const chat = {
	messages: "الرسائل",
	unread: "غير مقروءة",
	unreadCount: (count: number) =>
		plural(f, count, {
			one: "رسالة واحدة غير مقروءة",
			two: "رسالتان غير مقروءتين",
			few: "# رسائل غير مقروءة",
			many: "# رسالة غير مقروءة",
			other: "# رسالة غير مقروءة",
		}),
	states: { waiting: "بانتظار ردك", solved: "تم الحل" },
	select: "تحديد",
	done: "تم",
	selectThread: (name: string) => `تحديد المحادثة مع ${name}`,
	selected: (count: number) => `المحدد: ${f.count(count)}`,
	markRead: "وضع علامة مقروءة",
	markUnread: "وضع علامة غير مقروءة",
	log: (name: string) => `محادثة مع ${name}`,
	threads: {
		sophia: { when: f.time(14, 9, 40), preview: "شكرًا! هل يمكن إرساله إلى مكتبي بدلًا من ذلك؟" },
		james: { when: f.time(14, 9, 12), preview: "هل يمكنني تغيير مقاس حذائي؟" },
		maya: { when: f.day(12), preview: "شكرًا، أعجبتني الساعة كثيرًا!" },
		noah: { when: f.day(9), preview: "هل يمكنني الدفع بالدولار الكندي؟" },
	},
	earlier: "تحميل الرسائل السابقة",
	loading: "جارٍ تحميل الرسائل السابقة",
	before: ["مرحبًا! هل تأتي ساعة بلس مع شاحن؟", "نعم، والشاحن موجود في العلبة."],
	yesterday: "أمس",
	today: "اليوم",
	lines: [
		"وصلت ساعة بلس، لكن الشاحن لم يكن في العلبة.",
		"نعتذر عن ذلك! سنرسل لك شاحنًا اليوم دون أي تكلفة.",
		"شكرًا! هل يمكن إرساله إلى مكتبي بدلًا من ذلك؟",
	],
	system: `أُضيف شاحن إلى الطلب #${f.code(1037)} مجانًا.`,
	you: "أنت",
	read: "تمت القراءة",
	sent: "تم الإرسال",
	typing: "صوفيا تكتب",
	latest: "أحدث الرسائل",
	suggested: "رد مقترح لم يُرسل بعد",
	suggestion: "بالتأكيد، لم يُشحن طلبك بعد. ما المقاس الذي تريده؟",
	edit: "تعديل",
	discard: "تجاهل",
	reply: "الرد",
	placeholder: "اكتب ردًا",
	hint: "Enter للإرسال، وShift+Enter لسطر جديد.",
	send: "إرسال",
};
