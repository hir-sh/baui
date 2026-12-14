import { example } from "@stories/example";
import { cart, flow, pay } from "@stories/navigation";

import Stepper from "@/components/navigation/Stepper";

import Step from "./Step";

export default { title: "Navigation/Step", component: Step };

export const Playground = example("Step", { children: "Delivery", active: true }, (props) => (
	<Stepper {...flow}>
		{cart}
		<Step {...props} />
		{pay}
	</Stepper>
));
