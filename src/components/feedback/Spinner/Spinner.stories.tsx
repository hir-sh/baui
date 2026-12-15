import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Spinner from "./Spinner";

export default { title: "Feedback/Spinner", component: Spinner };

export const Playground = example("Spinner", { "aria-label": "Loading orders", size: "large" }, (props) => (
	<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "24rem" }}>
		<Stack style={{ justifyItems: "center", textAlign: "center" }}>
			<Spinner {...props} />
			<Text>{props.lang === "ar" ? "جارٍ تحميل الطلبات…" : "Loading orders…"}</Text>
			<Button variant="secondary" aria-busy disabled>
				<Spinner aria-label={props.lang === "ar" ? "جارٍ الحفظ" : "Saving"} />
				{props.lang === "ar" ? "جارٍ الحفظ" : "Saving"}
			</Button>
		</Stack>
	</Panel>
));

export const Translated = translated(Playground, { "aria-label": "جارٍ تحميل الطلبات" });
