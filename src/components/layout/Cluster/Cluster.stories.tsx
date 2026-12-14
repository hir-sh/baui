import { example } from "@stories/example";

import Button from "@/components/actions/Button";

import Cluster from "./Cluster";

export default { title: "Layout/Cluster", component: Cluster };

export const Playground = example("Cluster", { gap: "sm", justify: "end" }, (props) => (
	<Cluster {...props}>
		<Button variant="secondary">Cancel</Button>
		<Button>Save</Button>
	</Cluster>
));
