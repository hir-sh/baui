import { example } from "@stories/example";

import Heading from "./Heading";

export default { title: "Foundations/Heading", component: Heading };

export const Playground = example("Heading", { children: "Overview", level: 1 }, (props) => <Heading {...props} />);
