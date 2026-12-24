import { example, translated } from "@stories/example";
import { image } from "@stories/forma/data";

import Bento from "@/components/layout/Bento";
import Tile from "@/components/layout/Tile";

import BentoItem from "./BentoItem";

export default { title: "Layout/BentoItem", component: BentoItem };

const words = {
	en: ["Arc headphones", "4 left", "Field backpack", "52 in stock", "Pulse watch", "9 in stock"],
	ar: ["سماعات آرك", "بقي ٤", "حقيبة ظهر فيلد", "٥٢ في المخزون", "ساعة بلس", "٩ في المخزون"],
} as const;

export const Playground = example("BentoItem", { columns: 6, rows: 2, medium: "half", narrow: "full" }, (props) => {
	const text = words[props.lang === "ar" ? "ar" : "en"];
	return (
		<Bento dir={props.dir} lang={props.lang}>
			<BentoItem {...props}>
				<Tile
					description={text[1]}
					image={image("headphones")}
					imagePosition="below"
					title={text[0]}
					tone="lavender"
				/>
			</BentoItem>
			<BentoItem narrow="half">
				<Tile description={text[3]} image={image("backpack")} title={text[2]} tone="mint" />
			</BentoItem>
			<BentoItem narrow="half">
				<Tile description={text[5]} image={image("watch")} title={text[4]} tone="peach" />
			</BentoItem>
		</Bento>
	);
});

export const Translated = translated(Playground);
