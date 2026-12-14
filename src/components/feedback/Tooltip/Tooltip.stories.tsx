import { example } from "@stories/example";

import Tooltip from "./Tooltip";

export default { title: "Feedback/Tooltip", component: Tooltip };

export const Playground = example(
	"Tooltip",
	{ tip: "Includes tax and shipping", children: "Total", disabled: false },
	(props) => <Tooltip {...props} />,
);
