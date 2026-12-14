import { example } from "@stories/example";
import { type ComponentProps, useId } from "react";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";

import Dialog from "./Dialog";

export default { title: "Feedback/Dialog", component: Dialog };

const Modal = ({ id, ...props }: ComponentProps<typeof Dialog>) => {
	const generatedId = useId();
	const target = id ?? generatedId;
	return (
		<>
			<Button command="show-modal" commandfor={target}>
				Review order
			</Button>
			<Dialog id={target} {...props}>
				<Heading id="review">Order #1042</Heading>
				<p>Ready to ship on Friday.</p>
				<form method="dialog">
					<Button type="submit">Close</Button>
				</form>
			</Dialog>
		</>
	);
};
export const Playground = example("Dialog", { "aria-labelledby": "review", closedby: "closerequest" }, (props) => (
	<Modal {...props} />
));
