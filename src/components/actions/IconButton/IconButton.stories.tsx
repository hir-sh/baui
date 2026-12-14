import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Icon from "@/components/foundations/Icon";

import IconButton from "./IconButton";

export default { title: "Actions/IconButton", component: IconButton };

export const Playground = example(
	"IconButton",
	{
		"aria-label": "Add product",
		variant: "secondary",
		disabled: false,
		onClick: fn(),
	},
	(props) => (
		<IconButton {...props}>
			<Icon>
				<path d="M5 12h14M12 5v14" />
			</Icon>
		</IconButton>
	),
);

export const Translated = translated(Playground, { "aria-label": "إضافة منتج جديد إلى المتجر" });
