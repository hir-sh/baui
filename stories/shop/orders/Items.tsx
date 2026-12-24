import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { picture } from "../data/products";
import { useShop } from "../shop";
import { useText } from "../text";
import { pieceForms } from "../words";
import { pictureOf } from "./contents";

const useDetail = () => {
	const { of, plural, say } = useText();
	return ({ pieces, product, variant }: Order["lines"][number]) =>
		[
			...(variant ? [of(variant)] : []),
			...(pieces > 1 || !variant ? [plural(pieces, ...pieceForms)] : []),
			say(`shelf ${product.shelf}`, `الرف ${product.shelf}`),
		].join(say(", ", "، "));
};

/** One tile for each product. Pressing it puts the product into the box. */
export const Items = ({ order }: { order: Order }) => {
	const { count, of } = useText();
	const { box, isBoxed, stateOf } = useShop();
	const detailOf = useDetail();
	const packing = stateOf(order) === "new";
	const { length } = order.lines;
	// The first of an odd number of tiles is twice as high, so the rows end together.
	const large = length % 2 === 1 ? 0 : undefined;
	return order.lines.map((line, index) => (
		<Ui.BentoItem
			key={line.product.id}
			columns={length === 1 ? 7 : 6}
			narrow={index === 0 || length === 2 ? "full" : "half"}
			rows={index === large ? 2 : 1}
		>
			<Ui.Tile
				description={detailOf(line)}
				image={picture(pictureOf(line))}
				imagePosition={index === large ? "below" : "beside"}
				title={of(line.product.name)}
				tone={line.product.tone}
				{...(packing
					? {
							pressed: isBoxed(order, line.product),
							onClick: () => {
								box(order.id, line.product.id);
							},
						}
					: { href: `#products/${line.product.id}`, children: `${count(line.pieces)} ×` })}
			/>
		</Ui.BentoItem>
	));
};
