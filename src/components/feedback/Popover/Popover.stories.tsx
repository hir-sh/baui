import { example } from "@stories/example";

import Button from "@/components/actions/Button";

import Popover from "./Popover";

export default { title: "Feedback/Popover", component: Popover };

export const Playground = example(
	"Popover",
	{ id: "notifications", children: "Your order has shipped.", popover: "auto" },
	(props) => (
		<>
			<Button popoverTarget={props.id}>Notifications</Button>
			<Popover {...props} />
		</>
	),
);
