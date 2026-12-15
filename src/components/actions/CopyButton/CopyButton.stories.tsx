import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import CopyButton from "./CopyButton";

export default { title: "Actions/CopyButton", component: CopyButton };

export const Playground = example(
	"CopyButton",
	{
		children: "Copy key",
		copiedLabel: "Copied",
		failedLabel: "Copy failed",
		value: "key_7f3a9c21e8b4",
		onClick: fn(),
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "28rem" }}>
			<Cluster justify="between" style={{ alignItems: "center" }}>
				<Text>
					<code>{props.value}</code>
				</Text>
				<CopyButton {...props} />
			</Cluster>
		</Panel>
	),
);

export const Translated = translated(Playground, {
	children: "نسخ المفتاح",
	copiedLabel: "تم النسخ",
	failedLabel: "تعذّر النسخ",
});
