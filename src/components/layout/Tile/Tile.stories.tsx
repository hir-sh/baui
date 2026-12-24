import { choice, example, translated } from "@stories/example";
import { image } from "@stories/forma/data";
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
		title: "Arc headphones",
		description: "4 left, gone by Friday",
		image: image("headphones"),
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
	title: "سماعات آرك اللاسلكية العازلة للضوضاء",
	description: "بقي ٤ وتنفد يوم الجمعة",
});

/** A link, a toggle button and a tile with its own button. */
export const Uses = {
	render: () => (
		<Grid minColumnWidth="lg">
			<Tile
				description="Retro sneakers"
				href="#products"
				image={image("sneakers")}
				title="Selling best"
				tone="lavender"
			>
				76 sold
			</Tile>
			<Tile
				description="2 pieces, shelf C3"
				image={image("backpack")}
				title="Field backpack"
				tone="peach"
				pressed
			/>
			<Tile description="Shelf D7" image={image("watch")} pressed={false} title="Pulse watch" tone="mint" />
			<Tile description="4 left, gone by Friday" image={image("headphones")} title="Arc headphones" tone="blue">
				<Button>Order 40</Button>
			</Tile>
			<Tile
				title="Paid by card"
				value={
					<>
						$886 <Badge tone="success">Paid</Badge>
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
				description="$449"
				href="#products"
				image={image("headphones")}
				imagePosition="below"
				title="Arc wireless headphones with noise cancelling"
				tone="lavender"
			>
				14 in stock
			</Tile>
			<Tile
				description="Shelf D7"
				image={image("watch")}
				imagePosition="below"
				title="Pulse watch"
				tone="mint"
				pressed
			/>
			<Tile description="$79" image={image("backpack")} imagePosition="below" title="Field backpack" />
		</Grid>
	),
};
