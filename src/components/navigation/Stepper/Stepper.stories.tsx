import { example, translated } from "@stories/example";
import { flow } from "@stories/navigation";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

export default { title: "Navigation/Stepper", component: Stepper };

const copy = {
	ar: {
		cart: "السلة",
		done: "مكتملة",
		delivery: "تسليم الطلب إلى المنزل",
		address: "شارع النخيل ٤، الرياض",
		pay: "الدفع",
		declined: "رُفضت البطاقة",
		review: "المراجعة",
	},
	en: {
		cart: "Cart",
		done: "Completed",
		delivery: "Delivery",
		address: "Main St 4, Ulm",
		pay: "Payment",
		declined: "Card declined",
		review: "Review",
	},
};

export const Playground = example("Stepper", { ...flow, orientation: "horizontal" }, (props) => {
	const text = props.lang?.startsWith("ar") === true ? copy.ar : copy.en;
	return (
		<Stepper {...props}>
			<Step href="#cart" status="complete" statusLabel={text.done}>
				{text.cart}
			</Step>
			<Step description={text.address} href="#delivery" status="complete" statusLabel={text.done}>
				{text.delivery}
			</Step>
			<Step status="error" statusLabel={text.declined} active>
				{text.pay}
			</Step>
			<Step>{text.review}</Step>
		</Stepper>
	);
});

export const Translated = translated(Playground, { "aria-label": "خطوات إتمام عملية الشراء", lang: "ar-EG" });
