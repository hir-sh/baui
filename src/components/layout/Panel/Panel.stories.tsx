import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { list, report } from "@stories/layout";

import Dashboard from "@/components/layout/Dashboard";

import Panel from "./Panel";

export default { title: "Layout/Panel", component: Panel };

export const Playground = example("Panel", { fullWidth: false }, (props) => (
	<Dashboard>
		{props.lang !== "ar" && report}
		<Panel {...props}>{props.lang === "ar" ? ar.panel : list}</Panel>
	</Dashboard>
));

export const Translated = translated(Playground);
