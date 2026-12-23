import { formats, plural } from "../format";

const f = formats("ar-EG");

export const levels = {
	title: "كل المنتجات",
	product: "المنتج",
	category: "الفئة",
	status: "الحالة",
	low: "منخفض",
	enough: "كافٍ",
	sold: `المبيعات في ${f.count(14)} يومًا`,
	stock: "المتوفر",
	value: "قيمة المخزون",
	total: "الإجمالي",
	grid: {
		pages: "صفحات المنتجات",
		previous: "الصفحة السابقة",
		next: "الصفحة التالية",
		range: (first: number, last: number) =>
			plural(f, last - first + 1, {
				zero: "لا منتجات",
				one: "منتج واحد",
				two: "منتجان",
				few: "# منتجات",
				many: "# منتجًا",
				other: "# منتج",
			}),
	},
};
