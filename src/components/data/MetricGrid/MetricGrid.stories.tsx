import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { group, metrics } from "@stories/samples";

import MetricGrid from "./MetricGrid";

export default { title: "Data/MetricGrid", component: MetricGrid };

export const Playground = example("MetricGrid", group, (props) => (
	<MetricGrid {...props}>{props.lang === "ar" ? ar.figures : metrics}</MetricGrid>
));

export const Translated = translated(Playground, {
	"aria-label": "مؤشرات المتجر",
	compareLabel: "مقارنة جميع المؤشرات",
});
