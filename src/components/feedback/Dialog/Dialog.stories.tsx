import { example } from "@stories/example";
import { focusTarget } from "@stories/focus";
import { type ComponentProps, type RefObject, useId, useRef, useState } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Checkbox from "@/components/forms/Checkbox";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Dialog from "./Dialog";

export default { title: "Feedback/Dialog", component: Dialog };

const copy = {
	en: {
		order: "Order #1042",
		review: "Review shipment",
		title: "Ship order #1042?",
		consequence: "We’ll email the customer a tracking link.",
		cancel: "Cancel",
		ship: "Ship order",
	},
	ar: {
		order: "الطلب رقم ١٠٤٢",
		review: "مراجعة الشحنة",
		title: "هل تريد تأكيد شحن الطلب رقم ١٠٤٢؟",
		consequence: "سيتلقى العميل رسالة بالبريد الإلكتروني تتضمن رابط تتبّع الشحنة.",
		cancel: "إلغاء",
		ship: "تأكيد الشحن",
	},
};

// The question and its two answers. Ship order is the main action.
const decision = (text: (typeof copy)["en"], shipRef: RefObject<HTMLButtonElement | null>) => (
	<>
		<Heading id="review">{text.title}</Heading>
		<p id="consequence">{text.consequence}</p>
		<form method="dialog">
			<Cluster justify="end">
				<Button type="submit" value="cancel" variant="secondary">
					{text.cancel}
				</Button>
				<Button ref={shipRef} type="submit" value="ship">
					{text.ship}
				</Button>
			</Cluster>
		</form>
	</>
);

// Controlled examples keep the state in React and focus the main action. The others open
// with a native command.
const Modal = ({
	controlled = false,
	id,
	initialFocus,
	returnFocus,
	...props
}: ComponentProps<typeof Dialog> & { controlled?: boolean }) => {
	const generatedId = useId();
	const shipRef = useRef<HTMLButtonElement>(null);
	const panelRef = useRef<HTMLElement>(null);
	const [open, setOpen] = useState(false);
	const target = id ?? generatedId;
	const text = props.lang === "ar" ? copy.ar : copy.en;
	const state = {
		initialFocus: shipRef,
		open,
		onOpenChange: (next: boolean) => {
			setOpen(next);
			props.onOpenChange?.(next);
		},
	};
	return (
		<Panel
			ref={panelRef}
			aria-labelledby="order"
			dir={props.dir}
			lang={props.lang}
			style={{ maxInlineSize: "32rem" }}
			tabIndex={-1}
		>
			<Cluster justify="between">
				<Heading id="order">{text.order}</Heading>
				<Button
					{...(controlled
						? {
								onClick: () => {
									setOpen(true);
								},
							}
						: { command: "show-modal", commandfor: target })}
				>
					{text.review}
				</Button>
			</Cluster>
			<Dialog
				id={target}
				initialFocus={initialFocus && shipRef}
				returnFocus={returnFocus && panelRef}
				{...props}
				{...(controlled ? state : {})}
			>
				{decision(text, shipRef)}
			</Dialog>
		</Panel>
	);
};

export const Playground = example(
	"Dialog",
	{
		"aria-labelledby": "review",
		"aria-describedby": "consequence",
		closedby: "any",
		modal: true,
		onOpenChange: fn(),
	},
	(props) => <Modal {...props} />,
	{
		onOpenChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		initialFocus: focusTarget("First", "Ship order"),
		returnFocus: focusTarget("Trigger", "Panel"),
	},
);

export const Translated = { ...Playground, args: { ...Playground.args, dir: "rtl", lang: "ar" } };

/** React state opens the dialog and focuses the main action. Every way of closing reports back. */
export const Controlled = {
	...Playground,
	render: (props: ComponentProps<typeof Dialog>) => <Modal {...props} controlled />,
};

const orders = [
	["#1047", "Maya Bennett", "2 products"],
	["#1046", "Noah Taylor", "1 product"],
	["#1044", "Amelia Scott", "3 products"],
	["#1043", "Lucas Chen", "1 product"],
	["#1041", "Sofia Rossi", "4 products"],
	["#1040", "Omar Haddad", "2 products"],
	["#1038", "Emma Novak", "1 product"],
	["#1035", "Leo Martin", "2 products"],
	["#1034", "Aisha Khan", "1 product"],
	["#1031", "Jonas Weber", "5 products"],
	["#1030", "Clara Silva", "1 product"],
	["#1028", "Mateo Cruz", "2 products"],
];

/** The heading and the actions stay in view while a long body scrolls. The footer submits the form by its id. */
export const LongForm = {
	...Playground,
	args: {
		closeLabel: "Close",
		closedby: "any",
		heading: "Which orders ship today?",
		modal: true,
		onOpenChange: fn(),
	},
	render: ({ id = "ship-today", ...props }: ComponentProps<typeof Dialog>) => (
		<>
			<Button command="show-modal" commandfor={id}>
				Ship orders
			</Button>
			<Dialog
				{...props}
				footer={
					<>
						<Button command="close" commandfor={id} variant="secondary">
							Cancel
						</Button>
						<Button form="ship-form" type="submit" value="ship">
							Ship selected
						</Button>
					</>
				}
				id={id}
			>
				<p>We’ll email each customer a tracking link.</p>
				<form id="ship-form" method="dialog">
					{orders.map(([order, customer, size]) => (
						<Checkbox
							key={order}
							label={[customer, size].join(", ")}
							name="order"
							value={order}
							defaultChecked
						/>
					))}
				</form>
			</Dialog>
		</>
	),
};
