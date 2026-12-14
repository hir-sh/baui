import { example } from "@stories/example";

import Skeleton from "./Skeleton";

export default { title: "Feedback/Skeleton", component: Skeleton };

export const Playground = example("Skeleton", { shape: "text" }, (props) => <Skeleton {...props} />);
