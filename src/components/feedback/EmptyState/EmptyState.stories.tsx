import { example } from "@stories/example";

import Link from "@/components/actions/Link";
import Heading from "@/components/foundations/Heading";

import EmptyState from "./EmptyState";

export default { title: "Feedback/EmptyState", component: EmptyState };

export const Playground = example("EmptyState", {}, (props) => (
	<EmptyState {...props}>
		<Heading>No orders yet</Heading>
		<p>New orders will appear here.</p>
		<Link href="#products">View products</Link>
	</EmptyState>
));
