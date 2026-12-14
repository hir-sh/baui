import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { revenue } from "@stories/samples";

import Metric from "./Metric";

export default { title: "Data/Metric", component: Metric };

export const Playground = example("Metric", revenue, (props) => <Metric {...props} />);

export const Translated = translated(Playground, { ...ar.metric });
