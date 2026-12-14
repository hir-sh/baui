import { example } from "@stories/example";

import Progress from "./Progress";

export default { title: "Feedback/Progress", component: Progress };

export const Playground = example(
	"Progress",
	{ "aria-label": "Orders packed", value: 60, max: 100 },
	(props) => <Progress {...props} />,
	{ value: { control: "number" } },
);
