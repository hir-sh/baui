import { example, translated } from "@stories/example";

import Link from "@/components/actions/Link";
import Text from "@/components/foundations/Text";
import Stack from "@/components/layout/Stack";

import VisuallyHidden from "./VisuallyHidden";

export default { title: "Foundations/VisuallyHidden", component: VisuallyHidden };

export const Playground = example("VisuallyHidden", { children: " orders" }, ({ children, ...props }) => (
	<Stack>
		<Link href="#orders">
			{props.lang === "ar" ? "عرض كل" : "View all"}
			<VisuallyHidden {...props}>{children}</VisuallyHidden>
		</Link>
		<Text tone="muted">
			{props.lang === "ar" ? "قارئ الشاشة: عرض كل" : "Screen reader: View all"}
			{children}
		</Text>
	</Stack>
));

export const Translated = translated(Playground, { children: " الطلبات التي تنتظر الشحن" });
