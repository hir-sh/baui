import "../forma/layout.css";

import { useState } from "react";

import * as Ui from "../../src";
import { image } from "../forma/data";

const parcel = {
	en: {
		title: "Sophia Ellis",
		items: [
			["Arc headphones", "Silver, shelf A1"],
			["Field backpack", "2 pieces, shelf C3"],
			["Pulse watch", "Shelf D7"],
		],
		wish: ["A wish from Sophia", "It is a present. Please leave the prices out."],
		address: ["12 Harbour Street", "Bristol"],
		paid: ["Paid by card", "$886", "4 pieces, free shipping"],
	},
	ar: {
		title: "صوفيا إليس",
		items: [
			["سماعات آرك", "فضي، الرف أ١"],
			["حقيبة ظهر فيلد", "قطعتان، الرف ج٣"],
			["ساعة بلس", "الرف د٧"],
		],
		wish: ["أمنية من صوفيا", "هذه هدية، من فضلك لا تضع الأسعار."],
		address: ["١٢ شارع الميناء", "بريستول"],
		paid: ["دُفع بالبطاقة", "٨٨٦ دولارًا", "٤ قطع، شحن مجاني"],
	},
} as const;

const goods = [
	{ id: "headphones", tone: "lavender", columns: 6, narrow: "full" },
	{ id: "backpack", tone: "peach", columns: 3, narrow: "half" },
	{ id: "watch", tone: "mint", columns: 3, narrow: "half" },
] as const;

/** One order. A press on a product ticks it off once it is in the box. */
export const Parcel = ({ lang }: { lang: keyof typeof parcel }) => {
	const text = parcel[lang];
	const [packed, setPacked] = useState<readonly string[]>(["headphones", "backpack"]);
	return (
		<Ui.Stack className="store" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
			<Ui.Heading level={1}>{text.title}</Ui.Heading>
			<Ui.Bento>
				{goods.map(({ columns, id, narrow, tone }, index) => (
					<Ui.BentoItem key={id} columns={columns} mediumRows={index === 0 ? 2 : 1} narrow={narrow} rows={2}>
						<Ui.Tile
							description={text.items[index]?.[1]}
							image={image(id)}
							imagePosition="below"
							pressed={packed.includes(id)}
							title={text.items[index]?.[0]}
							tone={tone}
							onClick={() => {
								const others = packed.filter((item) => item !== id);
								setPacked(packed.includes(id) ? others : [...others, id]);
							}}
						/>
					</Ui.BentoItem>
				))}
				<Ui.BentoItem columns={4}>
					<Ui.Tile description={text.wish[1]} title={text.wish[0]} tone="sand" />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Ui.Tile description={text.address[1]} title={text.address[0]} tone="blue" />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4} medium="full">
					<Ui.Tile title={text.paid[0]} value={text.paid[1]}>
						{text.paid[2]}
					</Ui.Tile>
				</Ui.BentoItem>
			</Ui.Bento>
		</Ui.Stack>
	);
};
