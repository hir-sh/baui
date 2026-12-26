import { example, translated } from "@stories/example";

import Picture from "./Picture";

export default { title: "Media/Picture", component: Picture };

export const Playground = example(
	"Picture",
	{
		src: "./shop/lounge-chair.webp",
		alt: "A lounge chair in purple velvet",
		ratio: "landscape",
		fit: "contain",
		tone: "peach",
		caption: "The Mira chair, in the shop from March",
	},
	(props) => (
		<div style={{ maxInlineSize: "32rem" }}>
			<Picture {...props} />
		</div>
	),
);

export const Translated = translated(Playground, {
	alt: "كرسي مريح من المخمل البنفسجي",
	caption: "كرسي ميرا، في المتجر ابتداءً من مارس",
});

/** The words of a picture stand in its place when it does not load. */
export const Missing = {
	render: () => (
		<div style={{ maxInlineSize: "32rem" }}>
			<Picture alt="A lounge chair in purple velvet" ratio="wide" tone="mint" />
		</div>
	),
};
