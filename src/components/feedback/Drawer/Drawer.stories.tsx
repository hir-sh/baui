import { example } from "@stories/example";
import { type ComponentProps, useId } from "react";

import Button from "@/components/actions/Button";
import Checkbox from "@/components/forms/Checkbox";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";

import Drawer from "./Drawer";

export default { title: "Feedback/Drawer", component: Drawer };

const Filters = ({ id, ...props }: ComponentProps<typeof Drawer>) => {
	const fallbackId = useId();
	const target = id ?? fallbackId;
	return (
		<>
			<Button command="show-modal" commandfor={target}>
				Filter orders
			</Button>
			<Drawer {...props} id={target}>
				<Cluster justify="between">
					<Heading>Filter orders</Heading>
					<Button command="close" commandfor={target} variant="quiet">
						Close
					</Button>
				</Cluster>
				<form method="dialog">
					<Checkbox label="Pending payment" name="pending" />
					<Checkbox label="Ready to ship" name="ready" />
					<Cluster justify="end">
						<Button type="reset" variant="secondary">
							Reset
						</Button>
						<Button type="submit">Done</Button>
					</Cluster>
				</form>
			</Drawer>
		</>
	);
};

export const Playground = example(
	"Drawer",
	{ edge: "end", "aria-label": "Filter orders", closedby: "any" },
	(props) => <Filters {...props} />,
);
