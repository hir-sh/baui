import { choice, example, translated } from "@stories/example";
import { picture } from "@stories/shop/data/products";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import Grid from "@/components/layout/Grid";

import Tile from "./Tile";

export default { title: "Layout/Tile", component: Tile };

const press = fn();

export const Playground = example(
	"Tile",
	{
		title: "Lune vase",
		description: "4 left, gone by Friday",
		image: picture("vase"),
		imageFit: "contain",
		imagePosition: "beside",
		tone: "blue",
		headingLevel: 2,
	},
	(props) => (
		<Grid columns={2} minColumnWidth="lg">
			<Tile {...props} />
		</Grid>
	),
	{ onClick: choice("Log the press", press) },
);

export const Translated = translated(Playground, {
	title: "مزهرية لون من الخزف الحجري غير اللامع",
	description: "بقي ٤ وتنفد يوم الجمعة",
});

/** A link, a toggle button and a tile with its own button. */
export const Uses = {
	render: () => (
		<Grid minColumnWidth="lg">
			<Tile
				description="Pleat table lamp"
				href="#products"
				image={picture("table-lamp")}
				title="Selling best"
				tone="lavender"
			>
				76 sold
			</Tile>
			<Tile
				description="2 pieces, shelf C3"
				image={picture("cushion")}
				title="Loft cushion"
				tone="peach"
				pressed
			/>
			<Tile description="Shelf D7" image={picture("mug")} pressed={false} title="Morning mug" tone="mint" />
			<Tile description="4 left, gone by Friday" image={picture("vase")} title="Lune vase" tone="blue">
				<Button>Order 40</Button>
			</Tile>
			<Tile
				title="Paid by card"
				value={
					<>
						£689 <Badge tone="success">Paid</Badge>
					</>
				}
			>
				4 pieces, free shipping
			</Tile>
			<Tile
				description="It is a present. Please leave the prices out."
				title="A wish from Sophia"
				tone="yellow"
			/>
		</Grid>
	),
};

/** The picture fills the space below the text. */
export const Below = {
	render: () => (
		<Grid minColumnWidth="sm">
			<Tile
				description="£449"
				href="#products"
				image={picture("lounge-chair")}
				imagePosition="below"
				title="Nook lounge chair with a bouclé cover"
				tone="lavender"
			>
				14 in stock
			</Tile>
			<Tile
				description="Shelf D7"
				image={picture("mug")}
				imagePosition="below"
				title="Morning mug"
				tone="mint"
				pressed
			/>
			<Tile description="£80" image={picture("cushion")} imagePosition="below" title="Loft cushion" />
		</Grid>
	),
};

/** A photo fills its corner, or the space below the text. */
export const Photo = {
	render: () => (
		<Grid minColumnWidth="sm">
			<Tile
				description="42 seconds"
				href="#arrivals"
				image="./arrivals.webp"
				imageFit="cover"
				title="New arrivals"
				tone="blue"
			/>
			<Tile
				description="42 seconds"
				href="#arrivals"
				image="./arrivals.webp"
				imageFit="cover"
				imagePosition="below"
				title="New arrivals"
			/>
		</Grid>
	),
};
