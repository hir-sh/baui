import { choice, example } from "@stories/example";
import type { ComponentProps, ReactNode } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import { createToasts } from "@/shared/toasts";

import Toast from "./Toast";

export default { title: "Feedback/Toast", component: Toast };

// An app creates one store in a module of its own. Any code can import it and show a message.
const toasts = createToasts<ReactNode>();
const undo = fn();

const Notification = ({ action, children, tone, ...props }: ComponentProps<typeof Toast>) => {
	const ar = props.lang === "ar";
	const label = typeof action === "string" ? action : "";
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
						onClick={() => {
							toasts.show(children, {
								tone,
								action: label === "" ? undefined : { label, onAction: undo },
							});
						}}
					>
						{ar ? "إرسال التقرير" : "Send report"}
					</Button>
				</Cluster>
			</Stack>
			<Toast {...props} />
		</Panel>
	);
};

export const Playground = example(
	"Toast",
	{
		toasts,
		children: "Report sent",
		action: "Undo",
		dismissLabel: "Dismiss",
		duration: 6000,
		onDismiss: fn(),
	},
	(props) => <Notification {...props} />,
	{
		action: { control: "text" },
		onDismiss: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		duration: { control: { type: "number", min: 1000, step: 1000 } },
		toasts: choice("Store", toasts),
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

/** A failed action takes the error tone and its symbol. The message still says what went wrong. */
export const Failed = {
	...Playground,
	args: {
		...Playground.args,
		tone: "error",
		children: "The report wasn't sent. Check the connection.",
		action: "Try again",
	},
};
