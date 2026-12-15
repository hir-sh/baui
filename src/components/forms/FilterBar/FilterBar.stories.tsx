import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { periods, views } from "@stories/forms";
import { type ComponentProps, useState } from "react";

import Segmented from "@/components/forms/Segmented";
import Select from "@/components/forms/Select";

import FilterBar from "./FilterBar";

export default { title: "Forms/FilterBar", component: FilterBar };

const english = [
	{ href: "#orders?total", id: "status", label: "Status: Pending", removeLabel: "Status: Pending, remove filter" },
	{ href: "#orders?status", id: "total", label: "Total over $100", removeLabel: "Total over $100, remove filter" },
];
const arabic = [
	{
		href: "#orders?total",
		id: "status",
		label: "الحالة: قيد الانتظار",
		removeLabel: "الحالة: قيد الانتظار، إزالة عامل التصفية",
	},
	{
		href: "#orders?status",
		id: "total",
		label: "الإجمالي أكثر من ١٠٠ دولار",
		removeLabel: "الإجمالي أكثر من ١٠٠ دولار، إزالة عامل التصفية",
	},
];

// Removing in place updates the chips. Without handlers the chips link to pages without the filter.
const removeInPlace = () => undefined;

const Orders = ({ filters = english, onClear, onRemove, ...props }: ComponentProps<typeof FilterBar>) => {
	const [active, setActive] = useState(filters);
	const arabicCopy = props.lang === "ar";
	const handlers = {
		...(onClear && {
			onClear: () => {
				setActive([]);
				onClear();
			},
		}),
		...(onRemove && {
			onRemove: (id: string) => {
				setActive(active.filter((filter) => filter.id !== id));
				onRemove(id);
			},
		}),
	};
	return (
		<FilterBar {...props} {...handlers} filters={active}>
			<Select aria-label={arabicCopy ? "الفترة" : "Period"}>{arabicCopy ? ar.periods : periods}</Select>
			<Segmented aria-label={arabicCopy ? "طريقة العرض" : "View"}>{arabicCopy ? ar.views : views}</Segmented>
		</FilterBar>
	);
};

const handling = {
	control: "select",
	options: ["Remove in place", "Follow links"],
	mapping: { "Remove in place": removeInPlace, "Follow links": undefined },
};

export const Playground = example(
	"FilterBar",
	{
		"aria-label": "Order filters",
		disabled: false,
		filters: english,
		filtersLabel: "Active filters",
		clearHref: "#orders",
		clearLabel: "Clear all",
		onClear: removeInPlace,
		onRemove: removeInPlace,
	},
	(props) => <Orders key={JSON.stringify(props.filters)} {...props} />,
	{ onClear: handling, onRemove: handling },
);

export const Translated = translated(Playground, {
	"aria-label": "تصفية طلبات المتجر",
	filters: arabic,
	filtersLabel: "عوامل التصفية النشطة",
	clearLabel: "مسح الكل",
});
