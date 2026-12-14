import { example } from "@stories/example";
import { overview } from "@stories/layout";

import Dashboard from "./Dashboard";

export default { title: "Layout/Dashboard", component: Dashboard };

export const Playground = example("Dashboard", {}, (props) => <Dashboard {...props}>{overview}</Dashboard>);
