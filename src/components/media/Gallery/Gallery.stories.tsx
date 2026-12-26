import { example, translated } from "@stories/example";

import Gallery from "./Gallery";

export default { title: "Media/Gallery", component: Gallery };

const files = ["lounge-chair", "dining-chair", "stool", "side-table", "floor-lamp"];
const english = ["A lounge chair", "A dining chair", "A stool", "A side table", "A floor lamp"];
const arabic = ["كرسي مريح", "كرسي طعام", "مقعد", "طاولة جانبية", "مصباح أرضي"];
const picturesOf = (names: string[]) =>
	files.map((file, place) => ({ alt: names[place] ?? "", src: `./shop/${file}.webp` }));

export const Playground = example(
	"Gallery",
	{
		"aria-label": "The spring collection",
		pictures: picturesOf(english),
		labels: {
			previous: "Previous picture",
			next: "Next picture",
			position: (current, count) => [current, count].join(" of "),
			open: "Enlarge",
			close: "Close",
		},
		ratio: "landscape",
		fit: "contain",
		tone: "lavender",
		hideThumbnails: false,
	},
	(props) => (
		<div style={{ maxInlineSize: "44rem" }}>
			<Gallery {...props} />
		</div>
	),
	{ labels: { control: "object" } },
);

const digits = new Intl.NumberFormat("ar-EG");

export const Translated = translated(Playground, {
	"aria-label": "مجموعة الربيع",
	pictures: picturesOf(arabic),
	labels: {
		previous: "الصورة السابقة",
		next: "الصورة التالية",
		position: (current: number, count: number) => `${digits.format(current)} من ${digits.format(count)}`,
		open: "تكبير",
		close: "إغلاق",
	},
});
