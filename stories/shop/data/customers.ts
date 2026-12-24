import type { Pair } from "../text";

// The first eight pairs are the people on the pages. The other pairs combine into 576 different names.
const first: readonly Pair[] = [
	["Sophia", "صوفيا"],
	["James", "جيمس"],
	["Maya", "مايا"],
	["Noah", "نوح"],
	["Amelia", "أميليا"],
	["Lucas", "لوكاس"],
	["Zoe", "زوي"],
	["Omar", "عمر"],
	["Hannah", "هانا"],
	["Leo", "ليو"],
	["Priya", "بريا"],
	["Daniel", "دانيال"],
	["Freya", "فريا"],
	["Yusuf", "يوسف"],
	["Clara", "كلارا"],
	["Ben", "بن"],
	["Layla", "ليلى"],
	["Oscar", "أوسكار"],
	["Nora", "نورا"],
	["Felix", "فيليكس"],
	["Isla", "آيلا"],
	["Tom", "توم"],
	["Mina", "مينا"],
	["Ruth", "روث"],
];
const last: readonly Pair[] = [
	["Ellis", "إليس"],
	["Wilson", "ويلسون"],
	["Bennett", "بينيت"],
	["Taylor", "تايلور"],
	["Scott", "سكوت"],
	["Chen", "تشين"],
	["Grant", "غرانت"],
	["Haddad", "حداد"],
	["Morgan", "مورغان"],
	["Rossi", "روسي"],
	["Kapoor", "كابور"],
	["Hughes", "هيوز"],
	["Larsen", "لارسن"],
	["Demir", "دمير"],
	["Novak", "نوفاك"],
	["Archer", "آرتشر"],
	["Nasser", "ناصر"],
	["Quinn", "كوين"],
	["Fischer", "فيشر"],
	["Doyle", "دويل"],
	["Murray", "موراي"],
	["Price", "برايس"],
	["Sato", "ساتو"],
	["Whitfield", "ويتفيلد"],
];
const cities: readonly (readonly [city: Pair, country: Country])[] = [
	[["Bristol", "بريستول"], "gb"],
	[["York", "يورك"], "gb"],
	[["Leeds", "ليدز"], "gb"],
	[["Bath", "باث"], "gb"],
	[["Oxford", "أكسفورد"], "gb"],
	[["Manchester", "مانشستر"], "gb"],
	[["Cardiff", "كارديف"], "gb"],
	[["Durham", "دورهام"], "gb"],
	[["London", "لندن"], "gb"],
	[["Dublin", "دبلن"], "ie"],
	[["London", "لندن"], "gb"],
	[["Berlin", "برلين"], "de"],
	[["Edinburgh", "إدنبرة"], "gb"],
	[["Amsterdam", "أمستردام"], "nl"],
	[["London", "لندن"], "gb"],
	[["Lyon", "ليون"], "fr"],
	[["Glasgow", "غلاسكو"], "gb"],
];
const streets: readonly Pair[] = [
	["Harbour Street", "شارع الميناء"],
	["Mill Lane", "ممر الطاحونة"],
	["Garden Row", "صف الحدائق"],
	["Station Road", "طريق المحطة"],
	["Orchard Close", "حارة البستان"],
	["Canal Walk", "ممشى القناة"],
	["Park View", "إطلالة المتنزه"],
	["Bridge Street", "شارع الجسر"],
	["Chapel Hill", "تلة الكنيسة"],
];

export const countries = {
	gb: ["United Kingdom", "المملكة المتحدة"],
	ie: ["Ireland", "أيرلندا"],
	de: ["Germany", "ألمانيا"],
	nl: ["Netherlands", "هولندا"],
	fr: ["France", "فرنسا"],
} as const satisfies Record<string, Pair>;

export type Country = keyof typeof countries;

const portraits = ["sophia", "james", "maya", "noah", "amelia", "lucas"];
const numbers = [12, 8, 31, 5, 17, 2, 44, 9];

const at = <T>(items: readonly T[], index: number) => {
	const item = items[index % items.length];
	if (item === undefined) {
		throw new Error("The list is empty");
	}
	return item;
};

/** A customer by number. Everything about them follows from it, so no list has to be stored. */
export const customerOf = (id: number) => {
	const round = Math.floor(id / first.length);
	const [given, family] = [at(first, id), at(last, id + 7 * round)];
	const [city, country] = at(cities, id < numbers.length ? id : id * 5 + round);
	const street = at(streets, id + round);
	const number = numbers[id] ?? ((id * 13) % 88) + 1;
	const email = `${given[0]}.${family[0]}@example.com`.toLowerCase();
	const portrait = portraits[id];
	return {
		id,
		name: [`${given[0]} ${family[0]}`, `${given[1]} ${family[1]}`] as Pair,
		given,
		street: [`${String(number)} ${street[0]}`, `${street[1]} ${number.toLocaleString("ar-EG")}`] as Pair,
		city,
		country,
		email,
		portrait: portrait === undefined ? undefined : `./forma/${portrait}.webp`,
	};
};

export type Customer = ReturnType<typeof customerOf>;
