import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { overview } from "@stories/layout";

import Dashboard from "./Dashboard";

export default { title: "Layout/Dashboard", component: Dashboard };

export const Playground = example("Dashboard", {}, (props) => (
	<Dashboard {...props}>{props.lang === "ar" ? ar.overview : overview}</Dashboard>
));

export const Translated = translated(Playground);
