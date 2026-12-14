import { example } from "@stories/example";
import { player, track } from "@stories/media";

import Text from "@/components/foundations/Text";
import Stack from "@/components/layout/Stack";

import Audio from "./Audio";

export default { title: "Media/Audio", component: Audio };

export const Playground = example(
	"Audio",
	{ ...player, src: "./chime.wav", captions: { ...track, src: "./chime.vtt" } },
	(props) => (
		<Stack>
			<Audio {...props} />
			<Text>Transcript: Three rising notes.</Text>
		</Stack>
	),
);
