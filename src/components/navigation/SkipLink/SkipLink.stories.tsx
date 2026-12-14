import { example } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Stack from "@/components/layout/Stack";

import SkipLink from "./SkipLink";

export default { title: "Navigation/SkipLink", component: SkipLink };

export const Playground = example("SkipLink", { children: "Skip to orders", href: "#orders" }, (props) => (
	<Stack>
		<SkipLink {...props} />
		<p>Press Tab in the preview to reveal the skip link.</p>
		<main id="orders" tabIndex={-1}>
			<Heading>Orders</Heading>
		</main>
	</Stack>
));
