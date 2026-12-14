import { example } from "@stories/example";
import { views } from "@stories/forms";

import Segmented from "./Segmented";

export default { title: "Forms/Segmented", component: Segmented };

export const Playground = example("Segmented", { "aria-label": "View", disabled: false }, (props) => (
	<Segmented {...props}>{views}</Segmented>
));
