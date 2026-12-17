import { example, translated } from "@stories/example";

import ChipGroup from "@/components/forms/ChipGroup";
import Icon from "@/components/foundations/Icon";
import { tones } from "@/shared/tones";

import Chip from "./Chip";

export default { title: "Forms/Chip", component: Chip };

const clock = (
	<Icon>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</Icon>
);

const box = (
	<Icon>
		<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10" />
	</Icon>
);

export const Playground = example(
	"Chip",
	{
		children: "Waiting",
		count: 2,
		defaultChecked: true,
		disabled: false,
		icon: clock,
		name: "show",
		type: "checkbox",
		value: "waiting",
	},
	(props) => (
		<ChipGroup
			key={`${String(props.defaultChecked)}${String(props.type)}`}
			aria-label={props.lang === "ar" ? "عرض" : "Show"}
		>
			<Chip {...props} />
			<Chip icon={box} name={props.name} {...(props.type && { type: props.type })} value="shipped">
				{props.lang === "ar" ? "تم الشحن" : "Shipped"}
			</Chip>
		</ChipGroup>
	),
	{ icon: { control: "select", options: ["Clock", "None"], mapping: { Clock: clock, None: undefined } } },
);

export const Translated = translated(Playground, { children: "بانتظار الرد" });

/** One chip per tone. The checked ones keep the dark fill, whatever their tone. */
export const Tones = {
	render: () => (
		<ChipGroup aria-label="Tones">
			{tones.map((tone, index) => (
				<Chip key={tone} defaultChecked={index % 4 === 3} name="tone" tone={tone} value={tone}>
					{tone}
				</Chip>
			))}
		</ChipGroup>
	),
};
