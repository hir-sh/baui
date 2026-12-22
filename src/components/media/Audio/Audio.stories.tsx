import { example, translated } from "@stories/example";
import { arabicLabels, labels, player, track } from "@stories/media";

import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Audio from "./Audio";

export default { title: "Media/Audio", component: Audio };

export const Playground = example(
	"Audio",
	{ ...player, "aria-label": "Voice note", src: "./chime.wav", captions: { ...track, src: "./chime.vtt" }, labels },
	(props) => (
		<Panel style={{ maxInlineSize: "32rem" }}>
			<Stack>
				<Audio {...props} />
				<Text size="sm" tone="muted">
					{props.lang === "ar-EG" ? "النص: ثلاث نغمات متصاعدة." : "Transcript: Three rising notes."}
				</Text>
			</Stack>
		</Panel>
	),
);

export const Translated = translated(Playground, {
	...arabicLabels,
	lang: "ar-EG",
	"aria-label": "صوت تنبيه وصول طلب جديد",
});

export const BrowserControls = { ...Playground, args: { ...Playground.args, labels: undefined } };
