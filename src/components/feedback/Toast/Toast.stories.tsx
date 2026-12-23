import { choice, example } from "@stories/example";
import type { ComponentProps, ReactNode } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Drawer from "@/components/feedback/Drawer";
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

type Message = Pick<ComponentProps<typeof Toast>, "actions" | "children" | "tone">;

const send =
	({ actions, children, tone }: Message) =>
	() => {
		const label = typeof actions === "string" ? actions : "";
		toasts.show(children, { tone, action: label === "" ? undefined : { label, onAction: undo } });
	};

const Notification = ({ actions, children, tone, ...props }: ComponentProps<typeof Toast>) => {
	const ar = props.lang === "ar";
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
					<Button onClick={send({ actions, children, tone })}>{ar ? "إرسال التقرير" : "Send report"}</Button>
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
		actions: "Undo",
		dismissLabel: "Dismiss",
		duration: 6000,
		onDismiss: fn(),
	},
	(props) => <Notification {...props} />,
	{
		actions: { control: "text" },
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
		actions: "تراجع",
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
		actions: "Try again",
	},
};

/** An open Drawer or modal Dialog covers the page. The toast moves above it, clear of the footer, until it closes. */
export const AboveDrawer = {
	...Playground,
	args: { ...Playground.args, tone: "success" },
	render: ({ actions, children, tone, ...props }: ComponentProps<typeof Toast>) => (
		<>
			<Button command="show-modal" commandfor="report">
				Open report
			</Button>
			<Drawer
				closeLabel="Close"
				footer={<Button onClick={send({ actions, children, tone })}>Send report</Button>}
				heading="Weekly report"
				id="report"
			>
				<p>Sales, returns and low stock from Monday to Sunday.</p>
			</Drawer>
			<Toast {...props} />
		</>
	),
};
