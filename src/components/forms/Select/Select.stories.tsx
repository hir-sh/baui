import { example } from "@stories/example";
import { periods } from "@stories/forms";

import Icon from "@/components/foundations/Icon";

import Select from "./Select";

export default { title: "Forms/Select", component: Select };

export const Playground = example(
	"Select",
	{ "aria-label": "Period", disabled: false, variant: "period", icon: "◷" },
	({ icon, indicator, variant, ...props }) => {
		if (variant === undefined || props.multiple === true || (props.size ?? 1) > 1) {
			return <Select {...props}>{periods}</Select>;
		}
		const decoration = indicator === undefined ? { icon } : { icon, indicator };
		return (
			<Select {...props} {...decoration} multiple={false} size={1} variant={variant}>
				{periods}
			</Select>
		);
	},
	{
		variant: {
			control: "select",
			options: ["Native", "period", "filter"],
			mapping: { Native: undefined },
			description: "Multiple selections and sizes above one use the native list.",
		},
		size: { control: { type: "number", min: 1 } },
		indicator: {
			control: "select",
			options: ["Default", "Plus"],
			mapping: {
				Default: undefined,
				Plus: (
					<Icon>
						<path d="M6 12h12M12 6v12" />
					</Icon>
				),
			},
		},
	},
);
