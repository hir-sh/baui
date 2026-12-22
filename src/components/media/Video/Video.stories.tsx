import { example, translated } from "@stories/example";
import { arabicVideoLabels, player, track, videoLabels } from "@stories/media";

import Panel from "@/components/layout/Panel";

import Video from "./Video";

export default { title: "Media/Video", component: Video };

export const Playground = example(
	"Video",
	{
		...player,
		"aria-label": "Revenue by week",
		src: "./chart.webm",
		captions: { ...track, src: "./chart.vtt" },
		labels: videoLabels,
	},
	(props) => (
		<Panel style={{ maxInlineSize: "38rem" }}>
			<Video {...props} />
		</Panel>
	),
);

export const Translated = translated(Playground, {
	...arabicVideoLabels,
	lang: "ar-EG",
	"aria-label": "عرض تطور إيرادات المتجر",
});

export const NotLoaded = { ...Playground, args: { ...Playground.args, preload: "none" } };

export const BrowserControls = { ...Playground, args: { ...Playground.args, labels: undefined } };
