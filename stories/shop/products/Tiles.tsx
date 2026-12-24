import * as Ui from "../../../src";
import { imageOf, type Product } from "../data/products";
import { useText } from "../text";
import { StockBadge } from "./StockBadge";

export const Tiles = ({ list }: { list: readonly Product[] }) => {
	const { money, of } = useText();
	return (
		<Ui.Bento>
			{list.map((product, index) => (
				<Ui.BentoItem
					key={product.id}
					columns={index === 0 ? 6 : 3}
					medium="half"
					narrow={index === 0 ? "full" : "half"}
					rows={index === 0 ? 2 : 1}
				>
					<Ui.Tile
						description={money(product.price)}
						href={`#products/${product.id}`}
						{...imageOf(product)}
						imagePosition={index === 0 ? "below" : "beside"}
						title={of(product.name)}
						tone={product.tone}
					>
						{(index === 0 || product.stock < 10 || product.draft) && <StockBadge product={product} />}
					</Ui.Tile>
				</Ui.BentoItem>
			))}
		</Ui.Bento>
	);
};
