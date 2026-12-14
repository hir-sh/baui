import { example } from "@stories/example";

import Alert from "./Alert";

export default { title: "Feedback/Alert", component: Alert };

export const Playground = example(
	"Alert",
	{ tone: "error", children: "Enter an email address to send the report." },
	(props) => <Alert {...props} />,
);
