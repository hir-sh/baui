import { example } from "@stories/example";
import { type ComponentProps, useRef } from "react";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";

import Dialog from "./Dialog";

export default { title: "Feedback/Dialog", component: Dialog };

const Modal = (props: ComponentProps<typeof Dialog>) => {
	const dialogRef = useRef<HTMLDialogElement>(null);
	return (
		<>
			<Button onClick={() => dialogRef.current?.showModal()}>Review order</Button>
			<Dialog ref={dialogRef} {...props}>
				<Heading id="review">Order #1042</Heading>
				<p>Ready to ship on Friday.</p>
				<form method="dialog">
					<Button type="submit">Close</Button>
				</form>
			</Dialog>
		</>
	);
};
export const Playground = example("Dialog", { "aria-labelledby": "review" }, (props) => <Modal {...props} />);
