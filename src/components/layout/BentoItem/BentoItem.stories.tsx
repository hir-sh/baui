import { example, translated } from "@stories/example";
import { picture } from "@stories/shop/data/products";

import Bento from "@/components/layout/Bento";
import Tile from "@/components/layout/Tile";

import BentoItem from "./BentoItem";

export default { title: "Layout/BentoItem", component: BentoItem };

const words = {
	en: ["Nook lounge chair", "14 in stock", "Loft cushion", "46 in stock", "Morning mug", "112 in stock"],
	ar: ["كرسي نوك للاسترخاء", "١٤ في المخزون", "وسادة لوفت", "٤٦ في المخزون", "كوب الصباح", "١١٢ في المخزون"],
} as const;

export const Playground = example("BentoItem", { columns: 6, rows: 2, medium: "half", narrow: "full" }, (props) => {
	const text = words[props.lang === "ar" ? "ar" : "en"];
	return (
		<Bento dir={props.dir} lang={props.lang}>
			<BentoItem {...props}>
				<Tile
					description={text[1]}
					image={picture("lounge-chair")}
					imagePosition="below"
					title={text[0]}
					tone="lavender"
				/>
			</BentoItem>
			<BentoItem narrow="half">
				<Tile description={text[3]} image={picture("cushion")} title={text[2]} tone="peach" />
			</BentoItem>
			<BentoItem narrow="half">
				<Tile description={text[5]} image={picture("mug")} title={text[4]} tone="mint" />
			</BentoItem>
		</Bento>
	);
});

export const Translated = translated(Playground);
