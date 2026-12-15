import { example } from "@stories/example";
import { type ComponentProps, type ReactNode, useRef, useState } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Toast from "./Toast";

export default { title: "Feedback/Toast", component: Toast };

// The app keeps the queue. The toast shows the oldest message and asks for the next one.
const Notification = ({ action, children, onDismiss, ...props }: ComponentProps<typeof Toast>) => {
	const [queue, setQueue] = useState<{ id: number; message: ReactNode }[]>([]);
	const countRef = useRef(0);
	const sendRef = useRef<HTMLButtonElement>(null);
	const ar = props.lang === "ar";
	const next = () => {
		setQueue(([, ...rest]) => rest);
		sendRef.current?.focus();
		onDismiss?.();
	};
	return (
		<Panel aria-labelledby="weekly" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Stack gap="md">
				<Heading id="weekly">{ar ? "التقرير الأسبوعي" : "Weekly report"}</Heading>
				<Cluster justify="between">
					<Text size="md" tone="muted">
						<bdi>
							sales@
							<wbr />
							forma.shop
						</bdi>
					</Text>
					<Button
						ref={sendRef}
						onClick={() => {
							countRef.current += 1;
							setQueue((items) => [...items, { id: countRef.current, message: children }]);
						}}
					>
						{ar ? "إرسال التقرير" : "Send report"}
					</Button>
				</Cluster>
			</Stack>
			<Toast
				{...props}
				action={
					action !== undefined &&
					queue.length > 0 && (
						<Button variant="secondary" onClick={next}>
							{action}
						</Button>
					)
				}
				onDismiss={next}
			>
				{queue[0]?.message}
			</Toast>
		</Panel>
	);
};

export const Playground = example(
	"Toast",
	{ children: "Report sent", action: "Undo", dismissLabel: "Dismiss", duration: 6000, onDismiss: fn() },
	(props) => <Notification {...props} />,
	{
		onDismiss: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		duration: { control: { type: "number", min: 1000, step: 1000 } },
	},
);

export const Translated = {
	...Playground,
	args: {
		...Playground.args,
		dir: "rtl",
		lang: "ar",
		children: "تم إرسال التقرير الأسبوعي إلى فريق المبيعات.",
		action: "تراجع",
		dismissLabel: "إغلاق الإشعار",
	},
};
