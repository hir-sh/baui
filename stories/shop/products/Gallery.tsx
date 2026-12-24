import { useState } from "react";

import * as Ui from "../../../src";
import { imageOf, picture, type Product } from "../data/products";
import { useText } from "../text";

/** The product in each of its colors. A picture that people add takes the place of the first one. */
export const Gallery = ({ product }: { product: Product }) => {
	const { of, say, tag } = useText();
	const first = product.variants[0]?.picture;
	const [chosen, setChosen] = useState(first);
	return (
		<Ui.Tile
			{...(chosen === undefined || chosen === first ? imageOf(product) : { image: picture(chosen) })}
			imagePosition="below"
			title={product.image === null ? say("No picture yet", "لا صورة بعد") : of(product.line)}
			tone={product.tone}
			value={tag(product.price)}
		>
			{chosen !== undefined && (
				<Ui.Segmented
					aria-label={say("Color", "اللون")}
					options={product.variants.map(({ name, picture: value }) => ({ label: of(name), value }))}
					value={chosen}
					onValueChange={setChosen}
				/>
			)}
		</Ui.Tile>
	);
};
