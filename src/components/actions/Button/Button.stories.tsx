import { example } from "@stories/example";
import { fn } from "storybook/test";

import Button from "./Button";

export default { title: "Actions/Button", component: Button };

export const Playground = example(
	"Button",
	{
		children: "Save changes",
		variant: "primary",
		disabled: false,
		type: "button",
		onClick: fn(),
	},
	(props) => <Button {...props} />,
);
