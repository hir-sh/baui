import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { Thumb } from "../parts";
import { useText } from "../text";
import { pieceForms } from "../words";
import { pictureOf } from "./contents";

/** What is in an order, without leaving the list. */
export const Glance = ({ order }: { order: Order }) => {
	const { money, of, plural } = useText();
	return (
		<Ui.List>
			{order.lines.map((line) => (
				<Ui.ListItem
					key={`${line.product.id}-${of(line.variant ?? line.product.name)}`}
					description={plural(line.pieces, ...pieceForms)}
					media={<Thumb name={pictureOf(line)} product={line.product} />}
					title={of(line.product.name)}
					trailing={money(line.pieces * line.product.price)}
				/>
			))}
		</Ui.List>
	);
};
