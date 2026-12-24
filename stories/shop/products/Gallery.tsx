import { useState } from "react";

import * as Ui from "../../../src";
import { imageOf, picture, type Product } from "../data/products";
import { useText } from "../text";

export const Gallery = ({ product }: { product: Product }) => {
	const { money, of, say } = useText();
	const [chosen, setChosen] = useState(product.variants[0]?.picture);
	return (
		<Ui.Tile
			{...(chosen === undefined ? imageOf(product) : { image: picture(chosen) })}
			imagePosition="below"
			title={product.image === null ? say("No picture yet", "لا صورة بعد") : of(product.line)}
			tone={product.tone}
			value={money(product.price)}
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
