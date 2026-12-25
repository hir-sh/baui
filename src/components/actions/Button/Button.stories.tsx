import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Icon from "@/components/foundations/Icon";

import Button from "./Button";

export default { title: "Actions/Button", component: Button };

const download = (
	<Icon>
		<path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
	</Icon>
);
const icon = { control: "select", options: ["None", "Download"], mapping: { None: undefined, Download: download } };

export const Playground = example(
	"Button",
	{
		children: "Save changes",
		variant: "primary",
		disabled: false,
		loading: false,
		fullWidth: false,
		type: "button",
		onClick: fn(),
	},
	(props) => <Button {...props} />,
	{ startIcon: icon, endIcon: icon },
);

export const Translated = translated(Playground, { children: "حفظ التغييرات على إعدادات المتجر" });

/** The label stays in place for its width and accessible name while progress shows. */
export const Busy = {
	...Playground,
	name: "Busy",
	args: { ...Playground.args, loading: true, loadingLabel: "Saving" },
};

export const WithIcon = {
	...Playground,
	name: "With icon",
	args: { ...Playground.args, children: "Export orders", variant: "secondary", startIcon: download },
};

/** It still takes focus, so everyone can learn what is missing. */
export const Waiting = {
	...Playground,
	args: {
		...Playground.args,
		"aria-disabled": true,
		children: "Mark as packed",
		tip: "The mug is not in the box yet",
	},
};
