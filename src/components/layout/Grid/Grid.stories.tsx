import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { metrics } from "@stories/samples";

import Grid from "./Grid";

export default { title: "Layout/Grid", component: Grid };

export const Playground = example("Grid", { columns: 2, gap: "md", minColumnWidth: "xs" }, (props) => (
	<Grid {...props}>{props.lang === "ar" ? ar.figures : metrics}</Grid>
));

export const Translated = translated(Playground);

export const Reflowing = { ...Playground, args: { ...Playground.args, columns: 4, minColumnWidth: "sm" } };
