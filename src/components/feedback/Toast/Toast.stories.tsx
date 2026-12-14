import { example } from "@stories/example";
import { type ComponentProps, useState } from "react";

import Button from "@/components/actions/Button";

import Toast from "./Toast";

export default { title: "Feedback/Toast", component: Toast };

const Notification = ({ children, ...props }: ComponentProps<typeof Toast>) => {
	const [shown, setShown] = useState(false);
	return (
		<>
			<Button
				onClick={() => {
					setShown(true);
				}}
			>
				Show notification
			</Button>
			<Toast {...props}>
				{shown && (
					<>
						{children}
						<Button
							variant="quiet"
							onClick={() => {
								setShown(false);
							}}
						>
							Dismiss
						</Button>
					</>
				)}
			</Toast>
		</>
	);
};
export const Playground = example("Toast", { children: "Report sent" }, (props) => <Notification {...props} />);
