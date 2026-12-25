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
		loading: false,
		count: 0,
		tip: "Add product",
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

export const Translated = translated(Playground, {
	"aria-label": "إضافة منتج جديد إلى المتجر",
	tip: "إضافة منتج جديد إلى المتجر",
});

export const Busy = { ...Playground, name: "Busy", args: { ...Playground.args, loading: true } };

export const WithCount = {
	name: "With count",
	args: { ...Playground.args, "aria-label": "Notifications", count: 4, tip: "Notifications" },
	render: (props: Parameters<typeof IconButton>[0]) => (
		<IconButton {...props}>
			<Icon>
				<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" />
			</Icon>
		</IconButton>
	),
};
