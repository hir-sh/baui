import { example } from "@stories/example";
import { type ComponentProps, useRef, useState } from "react";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import Select from "@/components/forms/Select";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";

import EmptyState from "./EmptyState";

export default { title: "Feedback/EmptyState", component: EmptyState };

const Orders = (props: ComponentProps<typeof EmptyState>) => {
	const ar = props.lang === "ar";
	const selectRef = useRef<HTMLSelectElement>(null);
	const label = (english: string, arabic: string) => (ar ? arabic : english);
	const [filter, setFilter] = useState("pending");
	const clear = () => {
		setFilter("all");
		selectRef.current?.focus();
	};
	return (
		<Panel aria-labelledby="empty-orders" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "42rem" }}>
			<PanelHeader>
				<Heading id="empty-orders">{ar ? "الطلبات" : "Orders"}</Heading>
				<Select
					ref={selectRef}
					aria-label={label("Order status", "حالة الطلب")}
					value={filter}
					onChange={(event) => {
						setFilter(event.currentTarget.value);
					}}
				>
					<option value="all">{ar ? "كل الحالات" : "All statuses"}</option>
					<option value="pending">{ar ? "قيد الانتظار" : "Pending"}</option>
				</Select>
			</PanelHeader>
			{filter === "pending" ? (
				<EmptyState {...props}>
					<Heading level={3}>{label("No pending orders", "لا توجد طلبات قيد الانتظار")}</Heading>
					<p>{label("Clear the filter to see all orders.", "أزل عامل التصفية لعرض جميع الطلبات الأخيرة.")}</p>
					<Button variant="secondary" onClick={clear}>
						{label("Clear filter", "إزالة التصفية")}
					</Button>
				</EmptyState>
			) : (
				<Cluster justify="between">
					<bdi>#1048</bdi>
					<Badge tone="success">{ar ? "تم التسليم" : "Delivered"}</Badge>
				</Cluster>
			)}
		</Panel>
	);
};

export const Playground = example("EmptyState", {}, (props) => <Orders {...props} />);
export const Translated = { ...Playground, args: { dir: "rtl", lang: "ar" } };
