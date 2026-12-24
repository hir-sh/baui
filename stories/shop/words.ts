/** Counted things in both languages, for plural(value, ...orders). */
export const orderForms = [
	{ one: "# order", other: "# orders" },
	{ zero: "لا طلبات", one: "طلب واحد", two: "طلبان", few: "# طلبات", other: "# طلبًا" },
] as const;

export const pieceForms = [
	{ one: "# piece", other: "# pieces" },
	{ one: "قطعة واحدة", two: "قطعتان", few: "# قطع", other: "# قطعة" },
] as const;
