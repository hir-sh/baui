import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { heading } from "@stories/layout";

import Panel from "@/components/layout/Panel";

import PanelHeader from "./PanelHeader";

export default { title: "Layout/PanelHeader", component: PanelHeader };

export const Playground = example("PanelHeader", {}, (props) => (
	<Panel>
		<PanelHeader {...(props.lang === "ar" ? ar.heading : heading)} {...props} />
	</Panel>
));

export const Translated = translated(Playground);
