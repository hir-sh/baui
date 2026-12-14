import { example } from "@stories/example";

import Skeleton from "./Skeleton";

export default { title: "Feedback/Skeleton", component: Skeleton };

export const Playground = example("Skeleton", { style: { inlineSize: "75%", blockSize: "2rem" } }, (props) => (
	<Skeleton {...props} />
));
