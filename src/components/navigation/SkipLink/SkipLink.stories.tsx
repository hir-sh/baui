import { example, translated } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Stack from "@/components/layout/Stack";

import SkipLink from "./SkipLink";

export default { title: "Navigation/SkipLink", component: SkipLink };

export const Playground = example("SkipLink", { children: "Skip to orders", href: "#orders" }, (props) => (
	<Stack>
		<SkipLink {...props} />
		<p>
			{props.lang === "ar"
				? "اضغط على مفتاح الجدولة لإظهار الرابط."
				: "Press Tab in the preview to reveal the skip link."}
		</p>
		<main id="orders" tabIndex={-1}>
			<Heading>{props.lang === "ar" ? "الطلبات" : "Orders"}</Heading>
		</main>
	</Stack>
));

export const Translated = translated(Playground, { children: "انتقل إلى قائمة الطلبات الأخيرة" });
