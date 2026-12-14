import { example } from "@stories/example";

import Link from "@/components/actions/Link";
import Text from "@/components/foundations/Text";
import Stack from "@/components/layout/Stack";

import VisuallyHidden from "./VisuallyHidden";

export default { title: "Foundations/VisuallyHidden", component: VisuallyHidden };

export const Playground = example("VisuallyHidden", { children: " orders" }, ({ children, ...props }) => (
	<Stack>
		<Link href="#orders">
			View all<VisuallyHidden {...props}>{children}</VisuallyHidden>
		</Link>
		<Text tone="muted">Screen reader: View all{children}</Text>
	</Stack>
));
