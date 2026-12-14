import { example } from "@stories/example";
import { revenue } from "@stories/samples";

import Metric from "./Metric";

export default { title: "Data/Metric", component: Metric };

export const Playground = example("Metric", revenue, (props) => <Metric {...props} />);
