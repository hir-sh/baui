import { example } from "@stories/example";
import { focusTarget } from "@stories/focus";
import { picture } from "@stories/shop/data/products";
import { type ComponentProps, useId, useRef } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Checkbox from "@/components/forms/Checkbox";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Carousel from "@/components/layout/Carousel";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import Inbox from "@/components/messaging/Inbox";
import InboxThread from "@/components/messaging/InboxThread";

import Drawer from "./Drawer";

export default { title: "Feedback/Drawer", component: Drawer };

const filterCopy = {
	en: {
		orders: "Recent orders",
		filter: "Filter",
		pending: "Pending payment",
		ready: "Ready to ship",
		reset: "Reset",
		done: "Done",
	},
	ar: {
		orders: "الطلبات",
		filter: "تصفية",
		pending: "في انتظار الدفع",
		ready: "جاهز للشحن",
		reset: "إعادة ضبط",
		done: "تم",
	},
};

const Filters = ({ id, initialFocus, returnFocus, ...props }: ComponentProps<typeof Drawer>) => {
	const fallbackId = useId();
	const pendingRef = useRef<HTMLInputElement>(null);
	const panelRef = useRef<HTMLElement>(null);
	const target = id ?? fallbackId;
	const labels = props.lang === "ar" ? filterCopy.ar : filterCopy.en;
	return (
		<Panel
			ref={panelRef}
			aria-labelledby="drawer-orders"
			dir={props.dir}
			lang={props.lang}
			style={{ maxInlineSize: "42rem" }}
			tabIndex={-1}
		>
			<Cluster justify="between">
				<Heading id="drawer-orders">{labels.orders}</Heading>
				<Button command="show-modal" commandfor={target} variant="secondary">
					{labels.filter}
				</Button>
			</Cluster>
			<Drawer
				footer={
					<>
						<Button form={`${target}-form`} type="reset" variant="secondary">
							{labels.reset}
						</Button>
						<Button form={`${target}-form`} type="submit">
							{labels.done}
						</Button>
					</>
				}
				initialFocus={initialFocus === "title" ? initialFocus : initialFocus && pendingRef}
				returnFocus={returnFocus && panelRef}
				{...props}
				id={target}
			>
				<form id={`${target}-form`} method="dialog">
					<Checkbox ref={pendingRef} label={labels.pending} name="pending" />
					<Checkbox label={labels.ready} name="ready" />
				</form>
			</Drawer>
		</Panel>
	);
};

export const Playground = example(
	"Drawer",
	{ edge: "end", heading: "Filters", closeLabel: "Close", closedby: "any", onOpenChange: fn() },
	(props) => <Filters {...props} />,
	{
		onOpenChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		initialFocus: focusTarget("Close", "Pending payment", "title"),
		returnFocus: focusTarget("Trigger", "Panel"),
	},
);

export const Translated = {
	...Playground,
	args: { ...Playground.args, dir: "rtl", lang: "ar", heading: "تصفية الطلبات حسب الحالة", closeLabel: "إغلاق" },
};

/** A bottom sheet keeps a viewport gap above it and rounds only its exposed corners. */
export const Sheet = { ...Playground, args: { ...Playground.args, edge: "bottom" } };

const updates = [
	{
		group: "Needs you",
		items: [
			{ title: "A refund request waits for your approval", meta: "8 Dec", unread: true },
			{ title: "3 orders need a shipping label", meta: "Today, 07:39", unread: true },
		],
	},
	{
		group: "Earlier",
		items: [
			{ title: "The weekly sales report is ready", meta: "Today, 14:40", unread: false },
			{ title: "Stock is low for 2 products", meta: "9 Dec", unread: false },
			{ title: "2 product reviews were published", meta: "8 Dec", unread: false },
		],
	},
];

/** The header and footer stay in view while the list scrolls. Actions sit between the title and close button. */
export const Notifications = {
	...Playground,
	args: { ...Playground.args, heading: "Notifications", closeLabel: "Close notifications" },
	render: ({ id, ...props }: ComponentProps<typeof Drawer>) => (
		<>
			<Button command="show-modal" commandfor={id ?? "notifications"} variant="secondary">
				Notifications
			</Button>
			<Drawer
				{...props}
				actions={<Button variant="secondary">Mark all read</Button>}
				footer={<Button variant="secondary">Notification settings</Button>}
				id={id ?? "notifications"}
			>
				{updates.map(({ group, items }, index) => (
					<Stack key={group} gap="xs">
						<Heading id={`updates-${String(index)}`} level={3}>
							<Text size="md" tone="muted">
								{group}
							</Text>
						</Heading>
						<Inbox aria-labelledby={`updates-${String(index)}`}>
							{items.map(({ meta, title, unread }) => (
								<InboxThread
									key={title}
									href="#"
									meta={meta}
									sender={title}
									unreadLabel={unread ? "Unread" : ""}
								/>
							))}
						</Inbox>
					</Stack>
				))}
			</Drawer>
		</>
	),
};

/** A phone sheet holds a title with an explanation, a photo carousel, the details and two actions in its footer. */
export const Review = {
	...Playground,
	args: {
		...Playground.args,
		edge: "bottom",
		heading: "Feature these products this week?",
		description: "Goes live on Monday at 09:00, with 3 photos.",
		closeLabel: "",
	},
	render: ({ id, ...props }: ComponentProps<typeof Drawer>) => (
		<>
			<Button command="show-modal" commandfor={id ?? "review"} variant="secondary">
				Review the selection
			</Button>
			<Drawer
				{...props}
				footer={
					<>
						<Button command="close" commandfor={id ?? "review"} variant="secondary">
							Not now
						</Button>
						<Button command="close" commandfor={id ?? "review"}>
							Feature them
						</Button>
					</>
				}
				id={id ?? "review"}
			>
				<Carousel aria-label="Product photos" nextLabel="Next photo" previousLabel="Previous photo">
					{[
						["lounge-chair", "Lounge chair"],
						["table-lamp", "Table lamp"],
						["vase", "Vase"],
					].map(([name = "", alt]) => (
						<li key={name}>
							<img
								alt={alt}
								src={picture(name)}
								style={{
									inlineSize: "100%",
									aspectRatio: "4 / 3",
									objectFit: "contain",
									background: "var(--baui-soft)",
									borderRadius: "var(--baui-photo-radius)",
								}}
							/>
						</li>
					))}
				</Carousel>
				<p>Three bestsellers from this month, each with a short note on why customers like it.</p>
			</Drawer>
		</>
	),
};
