import { example, translated } from "@stories/example";
import { cart, flow, pay } from "@stories/navigation";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

export default { title: "Navigation/Stepper", component: Stepper };

export const Playground = example("Stepper", flow, (props) => (
	<Stepper {...props}>
		{cart(props.lang)}
		<Step active>{props.lang === "ar" ? "تسليم الطلب إلى المنزل" : "Delivery"}</Step>
		{pay(props.lang)}
	</Stepper>
));

export const Translated = translated(Playground, { "aria-label": "خطوات إتمام عملية الشراء" });
