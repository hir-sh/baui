import { example } from "@stories/example";
import { metrics } from "@stories/samples";

import Grid from "./Grid";

export default { title: "Layout/Grid", component: Grid };

export const Playground = example("Grid", { columns: 2, gap: "md" }, (props) => <Grid {...props}>{metrics}</Grid>);
