import { example } from "@stories/example";
import { type ComponentProps, createRef, useId } from "react";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Checkbox from "@/components/forms/Checkbox";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Drawer from "./Drawer";

export default { title: "Feedback/Drawer", component: Drawer };

const pendingRef = createRef<HTMLInputElement>();

const Filters = ({ id, ...props }: ComponentProps<typeof Drawer>) => {
	const fallbackId = useId();
	const target = id ?? fallbackId;
	const labels =
		props.lang === "ar"
			? {
					orders: "الطلبات",
					filter: "تصفية",
					close: "إغلاق",
					pending: "في انتظار الدفع",
					ready: "جاهز للشحن",
					reset: "إعادة ضبط",
					done: "تم",
				}
			: {
					orders: "Recent orders",
					filter: "Filter",
					close: "Close",
					pending: "Pending payment",
					ready: "Ready to ship",
					reset: "Reset",
					done: "Done",
				};
	return (
		<Panel aria-labelledby="orders" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "42rem" }}>
			<Cluster justify="between">
				<Heading id="orders">{labels.orders}</Heading>
				<Button command="show-modal" commandfor={target} variant="secondary">
					{labels.filter}
				</Button>
			</Cluster>
			<Drawer {...props} id={target}>
				<Cluster justify="between">
					<Heading>{props["aria-label"]}</Heading>
					<IconButton aria-label={labels.close} command="close" commandfor={target} variant="quiet">
						<Icon>
							<path d="m6 6 12 12M18 6 6 18" />
						</Icon>
					</IconButton>
				</Cluster>
				<form method="dialog">
					<Stack gap="md">
						<div>
							<Checkbox ref={pendingRef} label={labels.pending} name="pending" />
							<Checkbox label={labels.ready} name="ready" />
						</div>
						<Cluster justify="end">
							<Button type="reset" variant="secondary">
								{labels.reset}
							</Button>
							<Button type="submit">{labels.done}</Button>
						</Cluster>
					</Stack>
				</form>
			</Drawer>
		</Panel>
	);
};

export const Playground = example(
	"Drawer",
	{ edge: "end", "aria-label": "Filters", closedby: "any", onOpenChange: fn() },
	(props) => <Filters {...props} />,
	{
		onOpenChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		initialFocus: {
			control: "select",
			options: ["Close", "Pending payment"],
			mapping: { Close: undefined, "Pending payment": pendingRef },
		},
		returnFocus: { control: "select", options: ["Trigger"], mapping: { Trigger: undefined } },
	},
);

export const Translated = {
	...Playground,
	args: { ...Playground.args, dir: "rtl", lang: "ar", "aria-label": "تصفية الطلبات حسب الحالة" },
};

/** A bottom sheet keeps a viewport gap above it and rounds only its exposed corners. */
export const Sheet = { ...Playground, args: { ...Playground.args, edge: "bottom" } };
