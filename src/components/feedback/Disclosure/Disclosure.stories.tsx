import { example } from "@stories/example";

import Disclosure from "./Disclosure";

export default { title: "Feedback/Disclosure", component: Disclosure };

export const Playground = example(
	"Disclosure",
	{ summary: "When will my order arrive?", children: "Delivery takes three working days.", open: false },
	(props) => <Disclosure {...props} />,
);
