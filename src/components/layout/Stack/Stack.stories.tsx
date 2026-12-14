import { example } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";

import Stack from "./Stack";

export default { title: "Layout/Stack", component: Stack };

export const Playground = example("Stack", { gap: "sm" }, (props) => (
	<Stack {...props}>
		<Heading>Delivery</Heading>
		<Text>Arrives on Friday</Text>
		<Text tone="muted">Tracking number 123456</Text>
	</Stack>
));
