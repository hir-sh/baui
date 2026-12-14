import { example } from "@stories/example";

import Stack from "@/components/layout/Stack";

import Divider from "./Divider";

export default { title: "Layout/Divider", component: Divider };

export const Playground = example("Divider", {}, (props) => (
	<Stack>
		Order details
		<Divider {...props} />
		Delivery address
	</Stack>
));
