import { example } from "@stories/example";
import { list, report } from "@stories/layout";

import Dashboard from "@/components/layout/Dashboard";

import Panel from "./Panel";

export default { title: "Layout/Panel", component: Panel };

export const Playground = example("Panel", { fullWidth: false }, (props) => (
	<Dashboard>
		{report}
		<Panel {...props}>{list}</Panel>
	</Dashboard>
));
