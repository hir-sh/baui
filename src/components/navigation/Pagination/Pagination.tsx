import { type MouseEvent, type ReactNode, useId } from "react";

import Select from "@/components/forms/Select";
import PaginationLink from "@/components/navigation/PaginationLink";
import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

import { type Fold, foldable, foldOf, gapFold, reach } from "./pages";

interface Format {
	/** Text of a page number or page size, e.g. in Arabic digits. Defaults to plain digits. pageLabel gets the plain number, so format it there too. */
	formatNumber?: (value: number) => string;
}

interface Paging extends Format {
	/** Current page, counted from 1. Pass count or hasNext, previousLabel and nextLabel too and the pages are listed for you. */
	page: number;
	/** Number of pages. Leave it out and pass hasNext when you don't know it. */
	count?: number;
	/** Whether another page follows, for results without a known count. Shows the arrows and the current page, without siblings. Pass false on the last page. Ignored when count is set. */
	hasNext?: boolean;
	/** Accessible name of the previous page control, such as "Previous page". */
	previousLabel: string;
	/** Accessible name of the next page control, such as "Next page". */
	nextLabel: string;
	/** Whole pages shown on each side of the current one, next to the first and last. Defaults to 1. A narrow Panel, Dialog or Shell folds them into a gap to keep one row, and so does any narrow space once the pager has a range or page size. With more than six, the row can still wrap in a space just wide enough not to fold. */
	siblings?: number;
	/** URL of a page, so the pages are links that work without scripts. */
	href?: (page: number) => string;
	/** Run with the picked page. Pass it, href or both: with both, plain clicks run it instead of loading the URL. */
	onPageChange?: (page: number) => void;
	/** Accessible name of a page, such as "Page 3". Defaults to the visible number. */
	pageLabel?: (page: number) => string;
}

interface Sizing extends Format {
	/** Items per page, one of pageSizes. Pass the other page size props too and a picker follows the pages. */
	pageSize: number;
	/** Choices for the page size picker. */
	pageSizes: readonly number[];
	/** Visible label of the page size picker, such as "Per page". */
	pageSizeLabel: string;
	/** Run with the picked page size. Usually go back to page 1 as well. */
	onPageSizeChange: (pageSize: number) => void;
}

type Loose<Props> = { [Key in keyof Props]?: Props[Key] | undefined };

// The pages and the picker show once all the props they need are there.
const isPaging = (paging: Loose<Paging>): paging is Paging =>
	paging.page !== undefined &&
	(paging.count ?? paging.hasNext) !== undefined &&
	paging.previousLabel !== undefined &&
	paging.nextLabel !== undefined;

const isSizing = (sizing: Loose<Sizing>): sizing is Sizing =>
	sizing.pageSize !== undefined &&
	sizing.pageSizes !== undefined &&
	sizing.pageSizeLabel !== undefined &&
	sizing.onPageSizeChange !== undefined;

type PaginationProps = Navigation &
	Partial<Paging> &
	Partial<Sizing> & {
		/** Text before the pages, such as "21–40 of 312 orders". */
		range?: ReactNode;
	};

// Let people open a linked page in a new tab or window while scripts handle plain clicks.
const plain = (event: MouseEvent) =>
	event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

interface Control {
	children: ReactNode;
	current?: boolean;
	/** What a page does when the row gets too narrow. */
	fold?: Fold | undefined;
	label: string | undefined;
	/** Missing on the arrow that would leave the first or last page. */
	page: number | undefined;
	rel?: "next" | "prev";
}

// The current page and an arrow at the first or last page lead nowhere.
const pick = ({ current = false, page }: Control) => (current ? undefined : page);

const button = (paging: Paging, item: Control) => (
	<button
		key={item.rel ?? item.page}
		aria-current={item.current === true ? "page" : undefined}
		aria-disabled={item.page === undefined ? true : undefined}
		aria-label={item.label}
		data-fold={item.fold}
		type="button"
		onClick={() => {
			const page = pick(item);
			if (page !== undefined) {
				paging.onPageChange?.(page);
			}
		}}
	>
		{item.children}
	</button>
);

// An arrow at the first or last page stays the same link, pointing at the current page, so focus stays on it.
const link = (paging: Paging, href: (page: number) => string, item: Control) => (
	<PaginationLink
		key={item.rel ?? item.page}
		active={item.current === true}
		aria-disabled={item.page === undefined ? true : undefined}
		aria-label={item.label}
		data-fold={item.fold}
		href={href(item.page ?? paging.page)}
		rel={item.page === undefined ? undefined : item.rel}
		onClick={(event) => {
			const page = pick(item);
			const scripted = paging.onPageChange !== undefined && plain(event);
			if (item.page === undefined || scripted) {
				event.preventDefault();
			}
			if (page !== undefined && scripted) {
				paging.onPageChange?.(page);
			}
		}}
	>
		{item.children}
	</PaginationLink>
);

// A link when pages have URLs, otherwise a button. Edge arrows keep their place so the pages never shift.
const control = (paging: Paging, item: Control) =>
	paging.href === undefined ? button(paging, item) : link(paging, paging.href, item);

// Built on render, so importing the package runs no code.
const arrow = (toward: "end" | "start") => <span aria-hidden="true" className="baui-chevron" data-toward={toward} />;

// Previous, the pages around the current one with gaps, then next.
const pages = (props: Paging) => {
	const { items, last, page } = reach(props);
	const paging = { ...props, page };
	const { formatNumber = String, nextLabel, pageLabel, previousLabel } = props;
	const shown = foldable(items, page).map((item) =>
		typeof item === "number" ? (
			control(paging, {
				children: formatNumber(item),
				current: item === page,
				fold: foldOf(item, page, last),
				label: pageLabel?.(item),
				page: item,
			})
		) : (
			<span key={item} aria-hidden="true" className="baui-pagination-gap" data-fold={gapFold(item)}>
				…
			</span>
		),
	);
	const before = page > 1 ? page - 1 : undefined;
	const after = page < last ? page + 1 : undefined;
	return {
		controls: [
			control(paging, { children: arrow("start"), label: previousLabel, page: before, rel: "prev" }),
			...shown,
			control(paging, { children: arrow("end"), label: nextLabel, page: after, rel: "next" }),
		],
		// The stylesheet folds longer rows two sizes at a time, and twelve or more items alike.
		size: items.length < 8 ? items.length : Math.min(items.length - (items.length % 2), 12),
	};
};

const picker = (
	{ formatNumber = String, onPageSizeChange, pageSize, pageSizeLabel, pageSizes }: Sizing,
	id: string,
) => (
	<span className="baui-pagination-size">
		<label htmlFor={id}>{pageSizeLabel}</label>
		<Select
			id={id}
			value={pageSize}
			onChange={(event) => {
				onPageSizeChange(Number(event.currentTarget.value));
			}}
		>
			{pageSizes.map((size) => (
				<option key={size} value={size}>
					{formatNumber(size)}
				</option>
			))}
		</Select>
	</span>
);

/**
 * Name the result set. Pass page, count and labels to list the pages, hasNext in place of an unknown count, or add
 * your own PaginationLink children.
 *
 * @use Moving through a long list page by page.
 * @instead DataGrid for records in a table. It brings its own pages.
 * @instead Carousel for a few pictures.
 * @avoid Paging through less than one screen of rows.
 */
const Pagination = ({
	children,
	className,
	count,
	formatNumber,
	hasNext,
	href,
	nextLabel,
	onPageChange,
	onPageSizeChange,
	page,
	pageLabel,
	pageSize,
	pageSizeLabel,
	pageSizes,
	previousLabel,
	range,
	siblings,
	...props
}: PaginationProps) => {
	const id = useId();
	const paging = {
		count,
		formatNumber,
		hasNext,
		href,
		nextLabel,
		onPageChange,
		page,
		pageLabel,
		previousLabel,
		siblings,
	};
	const listed = isPaging(paging) ? pages(paging) : undefined;
	const sizing = { formatNumber, onPageSizeChange, pageSize, pageSizeLabel, pageSizes };
	return (
		<nav {...props} className={classes("baui-pagination", className)} data-pages={listed?.size}>
			{range !== undefined && <p className="baui-pagination-range">{range}</p>}
			{children}
			{listed?.controls}
			{isSizing(sizing) && picker(sizing, id)}
		</nav>
	);
};

export default Pagination;
