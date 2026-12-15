import { example, translated } from "@stories/example";
import { player, track } from "@stories/media";

import Video from "./Video";

export default { title: "Media/Video", component: Video };

export const Playground = example(
	"Video",
	{ ...player, src: "./chart.webm", captions: { ...track, src: "./chart.vtt" }, style: { maxWidth: "36rem" } },
	(props) => <Video {...props} />,
);

export const Translated = translated(Playground, { "aria-label": "عرض تطور إيرادات المتجر" });

export const NotLoaded = { ...Playground, args: { ...Playground.args, preload: "none" } };
