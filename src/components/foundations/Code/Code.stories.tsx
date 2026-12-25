import { example, translated } from "@stories/example";

import Text from "@/components/foundations/Text";

import Code from "./Code";

export default { title: "Foundations/Code", component: Code };

export const Playground = example("Code", { children: "WINTER20" }, (props) =>
	props.lang === "ar" ? (
		<Text>
			يكتب العملاء الرمز <Code {...props} /> أو <Code>WINTER20</Code> عند الدفع ويحصلون على خصم ٢٠٪.
		</Text>
	) : (
		<Text>
			Customers type <Code {...props} /> at the checkout and pay 20% less.
		</Text>
	),
);

/** A code in Arabic letters needs `dir="rtl"`. Any other reads from left to right by itself. */
export const Translated = translated(Playground, { children: "شتاء٢٠", dir: "rtl" });
