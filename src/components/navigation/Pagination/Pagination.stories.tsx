import { example, translated } from "@stories/example";
import { pages } from "@stories/navigation";

import Pagination from "./Pagination";

export default { title: "Navigation/Pagination", component: Pagination };

const orderPage = (page: number) => `#orders-page-${String(page)}`;
const pageName = (page: number) => `Page ${String(page)}`;
const handled = () => undefined;
const digits = (value: number) => value.toLocaleString("ar-EG");

// Function props get a choice between a sample and leaving them out.
const choice = (label: string, value: unknown) => ({
	control: "select",
	options: [label, "Left out"],
	mapping: { [label]: value, "Left out": undefined },
});

export const Playground = example(
	"Pagination",
	{
		...pages,
		count: 12,
		href: orderPage,
		nextLabel: "Next page",
		onPageSizeChange: handled,
		page: 3,
		pageLabel: pageName,
		pageSize: 20,
		pageSizeLabel: "Per page",
		pageSizes: [10, 20, 50],
		previousLabel: "Previous page",
		range: "41–60 of 230 orders",
		siblings: 1,
	},
	(props) => <Pagination {...props} />,
	{
		count: { control: { type: "number", min: 1 } },
		formatNumber: choice("Arabic digits", digits),
		hasNext: { control: "boolean" },
		href: choice("Order page links", orderPage),
		onPageChange: choice("Handle in the app", handled),
		onPageSizeChange: choice("Handle in the app", handled),
		page: { control: { type: "number", min: 1 } },
		pageLabel: choice("Page and number", pageName),
		siblings: { control: { type: "number", min: 0 } },
	},
);

/** For results without a count, such as pages of an API that only says whether more follow. */
export const UnknownTotal = {
	render: () => (
		<Pagination
			{...pages}
			href={orderPage}
			nextLabel="Next page"
			page={3}
			pageLabel={pageName}
			previousLabel="Previous page"
			range="Orders 41–60"
			hasNext
		/>
	),
};

export const Translated = translated(Playground, {
	"aria-label": "صفحات طلبات المتجر",
	formatNumber: digits,
	nextLabel: "الصفحة التالية",
	pageLabel: (page: number) => `الصفحة ${digits(page)}`,
	pageSizeLabel: "لكل صفحة",
	previousLabel: "الصفحة السابقة",
	range: "٤١–٦٠ من ٢٣٠ طلبًا",
});
