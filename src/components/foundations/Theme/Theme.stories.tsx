import { example, translated } from "@stories/example";

import Progress from "@/components/feedback/Progress";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Theme from "./Theme";

export default { title: "Foundations/Theme", component: Theme };

export const Playground = example(
	"Theme",
	{ mode: "light", lang: "en", style: { "--baui-primary": "rebeccapurple", "--baui-body-font": "system-ui" } },
	(props) => (
		<Theme {...props}>
			<Panel>
				<Stack>
					<Heading>{props.lang === "ar" ? "إرسال الطلبات للعملاء" : "Dispatch"}</Heading>
					<Progress aria-label="Orders shipped" max={100} value={65} />
					<Text>{props.lang === "ar" ? "تم شحن ٦٥ من أصل ١٠٠ طلب" : "65 of 100 orders shipped"}</Text>
				</Stack>
			</Panel>
		</Theme>
	),
);

export const Translated = translated(Playground);
