import { example } from "@stories/example";

import Status from "./Status";

export default { title: "Feedback/Status", component: Status };

export const Playground = example("Status", { children: "Changes saved", tone: "success" }, (props) => (
	<Status {...props} />
));
