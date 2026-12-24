import type { Pair } from "../text";
import { catalog } from "./catalog";

export const groups = {
	seating: ["Seating", "المقاعد"],
	tables: ["Tables", "الطاولات"],
	lamps: ["Lamps", "المصابيح"],
	decoration: ["Decoration", "الديكور"],
	kitchen: ["Kitchen", "المطبخ"],
} as const satisfies Record<string, Pair>;

export type Group = keyof typeof groups;
export const groupNames: readonly Group[] = ["seating", "tables", "lamps", "decoration", "kitchen"];
export type Tone = "blue" | "lavender" | "mint" | "peach" | "sand";

export interface Variant {
	name: Pair;
	picture: string;
	/** Share of the pieces in stock. */
	share: number;
}

export interface Product {
	id: string;
	name: Pair;
	line: Pair;
	group: Group;
	tone: Tone;
	price: number;
	stock: number;
	shelf: string;
	/** How often customers pick it, next to the others. */
	weight: number;
	variants: readonly Variant[];
	/** The picture people chose for a new product, or null while it has none. */
	image?: string | null;
	/** Only the team sees a draft. */
	draft: boolean;
}

export const products: readonly Product[] = catalog.map(
	([id, name, line, group, tone, price, stock, shelf, weight, variants = []]) => ({
		id,
		name,
		line,
		group,
		tone,
		price,
		stock,
		shelf,
		weight,
		variants,
		draft: false,
	}),
);

const byId = new Map(products.map((product) => [product.id, product]));

export const productOf = (id: string) => {
	const product = byId.get(id);
	if (!product) {
		throw new Error(`There is no product called ${id}`);
	}
	return product;
};

export const picture = (name: string) => `./shop/${name}.webp`;
/** The picture as a prop of a Tile. */
export const imageOf = ({ id, image }: Product) => (image === null ? {} : { image: image ?? picture(id) });
