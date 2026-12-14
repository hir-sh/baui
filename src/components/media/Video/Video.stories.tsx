import { example } from "@stories/example";
import { player, track } from "@stories/media";

import Video from "./Video";

export default { title: "Media/Video", component: Video };

export const Playground = example(
	"Video",
	{ ...player, src: "./chart.webm", captions: { ...track, src: "./chart.vtt" }, style: { maxWidth: "36rem" } },
	(props) => <Video {...props} />,
);
