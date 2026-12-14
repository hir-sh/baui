import { example, translated } from "@stories/example";
import { cart, flow, pay } from "@stories/navigation";

import Stepper from "@/components/navigation/Stepper";

import Step from "./Step";

export default { title: "Navigation/Step", component: Step };

export const Playground = example("Step", { children: "Delivery", active: true }, (props) => (
	<Stepper {...flow}>
		{cart(props.lang)}
		<Step {...props} />
		{pay(props.lang)}
	</Stepper>
));

export const Translated = translated(Playground, { children: "تحديد عنوان التسليم" });
