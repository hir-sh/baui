import * as Ui from "../src";
import type { RichTextLabels } from "../src/editor";
import { orderHours } from "./hours";
import { bag, sales } from "./samples";

export const metric = {
	label: "إجمالي إيرادات المتجر",
	value: "٢٤٬٨٦٠ دولار",
	tone: "lavender",
	trend: { direction: "up", value: "٨٫٢٪", label: "ارتفاع بنسبة ٨٫٢ بالمئة هذا الأسبوع" },
} as const;
export const figures = (
	<>
		<Ui.Metric {...metric} />
		<Ui.Metric label="الطلبات المكتملة" tone="mint" value="٣٢٤" />
	</>
);
export const product = { ...bag, name: "حقيبة التسوق اليومية", detail: "تم بيع ٧٤ حقيبة", price: "٤٩ دولار" };
export const items = (
	<>
		<Ui.Product {...product} />
		<Ui.Product {...product} name="حقيبة السفر الكبيرة" />
	</>
);
export const heading = {
	children: <Ui.Heading>المنتجات الأكثر مبيعًا</Ui.Heading>,
	link: { children: "عرض الكل", href: "#products" },
};
export const panel = (
	<>
		<Ui.PanelHeader {...heading} />
		<Ui.ProductList>{items}</Ui.ProductList>
	</>
);
export const overview = (
	<>
		<Ui.MetricGrid aria-label="مؤشرات المتجر" compareLabel="مقارنة الكل">
			{figures}
		</Ui.MetricGrid>
		<Ui.Panel>{panel}</Ui.Panel>
	</>
);
export const records = (
	<>
		<caption>الطلبات المستلمة هذا الأسبوع</caption>
		<thead>
			<tr>
				<th>رقم الطلب</th>
				<th>العميل</th>
				<th>الحالة</th>
				<th>المبلغ</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<td data-cell="id">١٠٤٢</td>
				<td data-cell="primary">ليلى حسن</td>
				<td data-cell="status">
					<Ui.Badge tone="success">تم التسليم</Ui.Badge>
				</td>
				<td data-cell="amount">{product.price}</td>
			</tr>
		</tbody>
	</>
);
const days = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];
export const chart = {
	...sales,
	summary: "بلغت الإيرادات ذروتها يوم الخميس عند ٥١٠٠ دولار.",
	caption: "الإيرادات اليومية بالدولار",
	columnLabel: "اليوم",
	valueLabel: "الإيرادات",
	detailsLabel: "عرض المبالغ",
	comparisonLabel: "الأسبوع الماضي",
	limit: 4000,
	limitLabel: "الهدف اليومي ٤٠٠٠ دولار",
	yTicks: ["٠", "٣ آلاف", "٦ آلاف"],
	data: sales.data.map((day, index) => ({ ...day, label: days[index] ?? day.label })),
	formatValue: (value: number) => value.toLocaleString("ar-EG"),
};
export const breakdown = {
	"aria-label": "الإيرادات حسب القناة",
	formatValue: (value: number) => `${value.toLocaleString("ar-EG")} دولار`,
	items: [
		{ label: "المتجر الإلكتروني", value: 32210 },
		{ label: "المتاجر", value: 12690 },
		{ label: "السوق الإلكترونية", value: 6296 },
	],
	lang: "ar-EG",
	total: "٥١٬١٩٦ دولار",
};
export const ranking = {
	"aria-label": "المنتجات الأكثر مبيعًا",
	formatValue: breakdown.formatValue,
	labels: ["كرسي نوك للاسترخاء", "مصباح بليت للطاولة", "وسادة لوفت", "مزهرية لون", "كوب الصباح"],
	lang: "ar-EG",
};
export const heatmap = {
	...orderHours("ar-EG", "narrow"),
	caption: "الطلبات حسب اليوم والساعة",
	columnLabel: "الساعة",
	detailsLabel: "عرض الأعداد",
	formatValue: (value: number) => value.toLocaleString("ar-EG"),
	missingLabel: "مغلق",
	summary: "تصل معظم الطلبات يومي السبت والأحد نحو السابعة مساءً.",
	valueLabel: "الطلبات",
};
export const sparkline = "ارتفعت الإيرادات من ٢٠٥٠ إلى ٤٩٣٦ دولارًا في ١٤ يومًا";
export const channels = [
	{ key: "online", label: "المتجر الإلكتروني" },
	{ key: "shop", label: "المتاجر" },
	{ key: "market", label: "السوق الإلكترونية" },
];
export const periods = (
	<>
		<option>الأيام السبعة الماضية</option>
		<option>آخر ثلاثين يومًا</option>
	</>
);
export const views = (
	<>
		<Ui.Radio label="قائمة" name="filter-view" value="list" defaultChecked />
		<Ui.Radio label="شبكة" name="filter-view" value="grid" />
	</>
);
export const message = { sender: "ليلى حسن", meta: "١٠:١٥", children: "هل تم شحن طلبي ومتى يمكنني توقع وصوله؟" };
export const you = <Ui.VisuallyHidden>أنت</Ui.VisuallyHidden>;
export const history = (
	<>
		<Ui.ChatMessage {...message} />
		<Ui.ChatMessage {...message}>طلبت الحقيبة الزرقاء يوم الاثنين.</Ui.ChatMessage>
		<Ui.ChatMessage meta="١٠:١٧" sender={you} outgoing>
			سيصل طلبك يوم الجمعة.
		</Ui.ChatMessage>
	</>
);
export const composer = {
	label: "الرد على رسالة العميل",
	field: { name: "message", placeholder: "اكتب رسالة هنا", required: true },
};

export const editorWords: RichTextLabels = {
	toolbar: "التنسيق",
	selection: "النص المحدد",
	style: "نمط النص",
	text: "نص",
	heading: "عنوان",
	subheading: "عنوان فرعي",
	codeBlock: "مقطع برمجي",
	bold: "غامق",
	italic: "مائل",
	strike: "يتوسطه خط",
	link: "رابط",
	bulletList: "قائمة نقطية",
	numberedList: "قائمة مرقمة",
	quote: "اقتباس",
	insert: "إدراج",
	picture: "صورة",
	divider: "خط فاصل",
	undo: "تراجع",
	redo: "إعادة",
	html: "HTML",
	htmlHint: "أنت تعدّل شيفرة HTML.",
	address: "عنوان الرابط",
	addressHint: "example.com/page",
	description: "ماذا تُظهر الصورة",
	save: "حفظ",
	remove: "إزالة",
};
