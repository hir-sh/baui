import { example, translated } from "@stories/example";
import { cart, flow, pay } from "@stories/navigation";

import Stepper from "@/components/navigation/Stepper";

import Step from "./Step";

export default { title: "Navigation/Step", component: Step };

export const Playground = example(
	"Step",
	{
		children: "Delivery",
		description: "Main St 4, Ulm",
		href: "#delivery",
		status: "complete",
		statusLabel: "Completed",
	},
	(props) => (
		<Stepper {...flow} dir={props.dir} lang={props.lang}>
			{cart(props.lang)}
			<Step {...props} />
			{pay(props.lang)}
		</Stepper>
	),
);

export const Translated = translated(Playground, {
	children: "تحديد عنوان التسليم",
	description: "شارع النخيل ٤، الرياض",
	lang: "ar-EG",
	statusLabel: "مكتملة",
});
