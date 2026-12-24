import type { Order } from "../data/order";
import { useText } from "../text";

export const pictureOf = ({ product, variant }: Order["lines"][number]) =>
	product.variants.find(({ name }) => name === variant)?.picture ?? product.id;

export const useContents = () => {
	const { count, of } = useText();
	return ({ lines }: Order) => {
		const [line] = lines;
		if (!line) {
			return "";
		}
		const more = lines.length - 1;
		return more ? `${of(line.product.name)} + ${count(more)}` : of(line.product.name);
	};
};
