import { example, translated } from "@stories/example";
import type { ComponentProps } from "react";

import Checkbox from "@/components/forms/Checkbox";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Radio from "@/components/forms/Radio";
import Rating from "@/components/forms/Rating";

import FieldGroup from "./FieldGroup";

export default { title: "Forms/FieldGroup", component: FieldGroup };

type Controls = Extract<ComponentProps<typeof FieldGroup>["children"], (...args: never[]) => unknown>;

const ways = (texts: readonly [value: string, label: string, description: string][]): Controls => {
	const radios: Controls = (control) =>
		texts.map(([value, label, description]) => (
			<Radio key={value} {...control} description={description} label={label} name="delivery" value={value} />
		));
	return radios;
};

const extras: Controls = (control) =>
	["Put it together", "Take the old one away", "Hang it on the wall"].map((label) => (
		<Checkbox key={label} {...control} label={label} name="extras" value={label} />
	));

const place: Controls = (control) =>
	[
		["Street", "address-line1"],
		["Postcode", "postal-code"],
		["City", "address-level2"],
	].map(([label = "", autoComplete]) => (
		<Field key={label} label={label}>
			{(field) => <Input {...field} {...control} autoComplete={autoComplete} name={autoComplete} />}
		</Field>
	));

const stars: Controls = (control) => (
	<Rating {...control} labels={["1 star", "2 stars", "3 stars", "4 stars", "5 stars"]} name="stars" />
);

const delivery = ways([
	["van", "Our van", "Two people carry it into the room."],
	["parcel", "Parcel service", "Up to 30 kg, to your door."],
	["shop", "Pick it up", "Ready in the shop from tomorrow."],
]);

export const Playground = example(
	"FieldGroup",
	{
		label: "How should it arrive?",
		help: "We call you the day before.",
		error: "",
		required: true,
		disabled: false,
		layout: "column",
		children: delivery,
	},
	(props) => <FieldGroup {...props} />,
	{
		children: {
			control: "select",
			options: ["Radios", "Checkboxes", "Fields", "Rating"],
			mapping: { Radios: delivery, Checkboxes: extras, Fields: place, Rating: stars },
		},
	},
);

export const Translated = translated(Playground, {
	label: "كيف نوصل طلبك؟",
	help: "نتصل بك قبل يوم من التوصيل.",
	children: ways([
		["van", "سيارتنا", "يحمله شخصان إلى داخل الغرفة."],
		["parcel", "شركة الشحن", "حتى ٣٠ كغ، إلى باب منزلك."],
		["shop", "الاستلام من المتجر", "جاهز في المتجر ابتداءً من الغد."],
	]),
});

export const Address = {
	...Playground,
	name: "Address",
	args: { ...Playground.args, label: "Address", help: "Where we bring it.", layout: "row", children: place },
};
