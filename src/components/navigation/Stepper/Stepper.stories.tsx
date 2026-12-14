import { example } from "@stories/example";
import { cart, flow, pay } from "@stories/navigation";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

export default { title: "Navigation/Stepper", component: Stepper };

export const Playground = example("Stepper", flow, (props) => (
	<Stepper {...props}>
		{cart}
		<Step active>Delivery</Step>
		{pay}
	</Stepper>
));
