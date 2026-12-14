import { example, translated } from "@stories/example";

import Stack from "@/components/layout/Stack";

import Divider from "./Divider";

export default { title: "Layout/Divider", component: Divider };

export const Playground = example("Divider", {}, (props) => (
	<Stack>
		{props.lang === "ar" ? "تفاصيل الطلب الأخير" : "Order details"}
		<Divider {...props} />
		{props.lang === "ar" ? "عنوان تسليم الطلب" : "Delivery address"}
	</Stack>
));

export const Translated = translated(Playground);
