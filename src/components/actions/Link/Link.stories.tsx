import { example } from "@stories/example";

import Link from "./Link";

export default { title: "Actions/Link", component: Link };

export const Playground = example("Link", { children: "View orders", href: "#orders" }, (props) => <Link {...props} />);
