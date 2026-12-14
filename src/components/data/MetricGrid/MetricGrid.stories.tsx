import { example } from "@stories/example";
import { group, metrics } from "@stories/samples";

import MetricGrid from "./MetricGrid";

export default { title: "Data/MetricGrid", component: MetricGrid };

export const Playground = example("MetricGrid", group, (props) => <MetricGrid {...props}>{metrics}</MetricGrid>);
