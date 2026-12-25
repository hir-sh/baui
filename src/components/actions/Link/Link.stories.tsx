import { example, translated } from "@stories/example";

import Link from "./Link";

export default { title: "Actions/Link", component: Link };

export const Playground = example("Link", { children: "View orders", href: "#orders" }, (props) => <Link {...props} />);

export const Translated = translated(Playground, { children: "عرض جميع الطلبات الأخيرة" });

export const NewTab = {
	...Playground,
	name: "New tab",
	args: { children: "Shipping help", href: "https://example.org/help", newTabLabel: "(opens in a new tab)" },
};

export const WithTip = {
	...Playground,
	name: "With a tip",
	args: { children: "All orders", href: "#orders", tip: "Of the last two years", variant: "secondary" },
};
