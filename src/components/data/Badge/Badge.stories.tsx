import { example } from "@stories/example";

import Badge from "./Badge";

export default { title: "Data/Badge", component: Badge };

export const Playground = example("Badge", { children: "Delivered", tone: "success" }, (props) => <Badge {...props} />);
