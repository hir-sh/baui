import type { Pair } from "../text";

export const team: readonly { id: string; name: Pair; role: Pair; email: string; portrait?: string; seen: number }[] = [
	{
		id: "elena",
		name: ["Elena Hart", "إيلينا هارت"],
		role: ["Owner", "المالكة"],
		email: "elena@forma.example",
		portrait: "./forma/profile.webp",
		seen: 0,
	},
	{
		id: "sam",
		name: ["Sam Okafor", "سام أوكافور"],
		role: ["Warehouse", "المستودع"],
		email: "sam@forma.example",
		seen: 0,
	},
	{
		id: "ines",
		name: ["Ines Moreau", "إيناس مورو"],
		role: ["Customer care", "خدمة العملاء"],
		email: "ines@forma.example",
		seen: -1,
	},
	{
		id: "jonas",
		name: ["Jonas Berg", "يوناس بيرغ"],
		role: ["Marketing", "التسويق"],
		email: "jonas@forma.example",
		seen: -3,
	},
];
