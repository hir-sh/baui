import { example, translated } from "@stories/example";

import Icon from "@/components/foundations/Icon";

import IconLink from "./IconLink";

export default { title: "Actions/IconLink", component: IconLink };

export const Playground = example(
	"IconLink",
	{ "aria-label": "Your cart", href: "#cart", tip: "Your cart", variant: "secondary" },
	(props) => (
		<IconLink {...props}>
			<Icon>
				<path d="M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0" />
			</Icon>
		</IconLink>
	),
);

export const Translated = translated(Playground, { "aria-label": "سلة التسوق", tip: "سلة التسوق" });
