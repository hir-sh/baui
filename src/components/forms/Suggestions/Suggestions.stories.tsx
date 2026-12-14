import { example } from "@stories/example";

import Field from "@/components/forms/Field";

import Suggestions from "./Suggestions";

export default { title: "Forms/Suggestions", component: Suggestions };

export const Playground = example(
	"Suggestions",
	{ name: "city", type: "search", options: [{ value: "Freiburg" }, { value: "Frankfurt" }, { value: "Hamburg" }] },
	({ id, ...props }) => (
		<Field
			help="Choose a suggestion or enter another city."
			label="Delivery city"
			{...(id === undefined ? {} : { controlId: id })}
		>
			{(control) => <Suggestions {...control} {...props} />}
		</Field>
	),
);
