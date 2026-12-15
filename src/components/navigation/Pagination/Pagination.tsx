import { type MouseEvent, type ReactNode, useId } from "react";

import Select from "@/components/forms/Select";
import Icon from "@/components/foundations/Icon";
import PaginationLink from "@/components/navigation/PaginationLink";
import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

import { pageItems } from "./pages";

interface Paging {
	/** Current page, counted from 1. Pass count, previousLabel and nextLabel too and the pages are listed for you. */
	page: number;
	/** Number of pages. */
	count: number;
	/** Accessible name of the previous page control, such as "Previous page". */
	previousLabel: string;
	/** Accessible name of the next page control, such as "Next page". */
	nextLabel: string;
	/** Whole pages shown on each side of the current one, next to the first and last. Defaults to 1; use 0 on phones. */
	siblings?: number;
	/** URL of a page, so the pages are links that work without scripts. */
	href?: (page: number) => string;
	/** Run with the picked page. Pass it, href or both: with both, plain clicks run it instead of loading the URL. */
	onPageChange?: (page: number) => void;
	/** Accessible name of a page, such as "Page 3". Defaults to the bare number. */
	pageLabel?: (page: number) => string;
}

interface Sizing {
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
	paging.count !== undefined &&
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
const previous = () => (
	<Icon>
		<path d="m15 18-6-6 6-6" />
	</Icon>
);

const next = () => (
	<Icon>
		<path d="m9 18 6-6-6-6" />
	</Icon>
);

// Previous, the pages around the current one with gaps, then next.
const pages = (props: Paging) => {
	// A page outside the range shows as the nearest one.
	const page = Math.max(Math.min(props.page, props.count), 1);
	const paging = { ...props, page };
	const { count, nextLabel, pageLabel, previousLabel, siblings = 1 } = paging;
	const items = pageItems(page, count, siblings).map((item) =>
		typeof item === "number" ? (
			control(paging, { children: item, current: item === page, label: pageLabel?.(item), page: item })
		) : (
			<span key={item} aria-hidden="true" className="baui-pagination-gap">
				…
			</span>
		),
	);
	const before = page > 1 ? page - 1 : undefined;
	const after = page < count ? page + 1 : undefined;
	return [
		control(paging, { children: previous(), label: previousLabel, page: before, rel: "prev" }),
		...items,
		control(paging, { children: next(), label: nextLabel, page: after, rel: "next" }),
	];
};

const picker = ({ onPageSizeChange, pageSize, pageSizeLabel, pageSizes }: Sizing, id: string) => (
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
					{size}
				</option>
			))}
		</Select>
	</span>
);

/** Name the result set. Pass page, count and labels to list the pages, or add your own PaginationLink children. */
const Pagination = ({
	children,
	className,
	count,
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
	const paging = { count, href, nextLabel, onPageChange, page, pageLabel, previousLabel, siblings };
	const sizing = { onPageSizeChange, pageSize, pageSizeLabel, pageSizes };
	return (
		<nav {...props} className={classes("baui-pagination", className)}>
			{range !== undefined && <p className="baui-pagination-range">{range}</p>}
			{children}
			{isPaging(paging) && pages(paging)}
			{isSizing(sizing) && picker(sizing, id)}
		</nav>
	);
};

export default Pagination;
