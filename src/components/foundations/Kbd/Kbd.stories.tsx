import { example, translated } from "@stories/example";

import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";

import Kbd from "./Kbd";

export default { title: "Foundations/Kbd", component: Kbd };

export const Playground = example("Kbd", { children: "Esc" }, (props) => (
	<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
		<Text>
			{props.lang === "ar" ? "اضغط " : "Press "}
			<Kbd {...props} />
			{props.lang === "ar" ? " للإغلاق، أو " : " to close, or "}
			<Kbd>
				<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
			</Kbd>
			{props.lang === "ar" ? " للبحث." : " to search."}
		</Text>
	</Panel>
));

export const Translated = translated(Playground, { children: "مفتاح الخروج" });
