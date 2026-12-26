import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { check } from "@/shared/glyphs";

/** One of the things people choose between. It gets a column. */
export interface ComparedItem {
	id: string;
	/** Its name, such as "Studio". Screen readers repeat it for each value. */
	title: string;
	/** The price or one line about it. */
	description?: ReactNode;
	/** A Picture, IconTile or Avatar above the name. */
	media?: ReactNode;
	/** A Badge below the name, such as "Most popular". */
	badge?: ReactNode;
	/** The step that chooses it, a Button or Link. */
	action?: ReactNode;
}

/** One thing they differ in. */
export interface CompareRow {
	/** What is compared, such as "Invoices a month". */
	label: string;
	/** A few words that explain the label. */
	help?: ReactNode;
	/** The value of each item by its id. True shows a check, false a dash. */
	values: Readonly<Record<string, ReactNode>>;
	/** A title above this row, where a new topic begins. */
	group?: string;
}

type CompareTableProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
	/** Names the table, such as "Plans side by side". */
	label: string;
	/** Two to four things to choose from. */
	items: readonly ComparedItem[];
	/** What people compare, the most important first. */
	rows: readonly CompareRow[];
	/** Translated words that screen readers hear for a check and a dash. */
	labels: { yes: string; no: string };
	/** The id of the one you recommend. Its column has a fill. */
	highlighted?: string;
};

type CompareStyle = CSSProperties & Record<"--baui-versus-count" | "--baui-versus-place", number>;

const symbol = (path: string, word: string, className?: string) => (
	<>
		<Icon className={className}>
			<path d={path} />
		</Icon>
		<span className="baui-sr">{word}</span>
	</>
);

const valueOf = (value: ReactNode, { no, yes }: CompareTableProps["labels"]) => {
	if (value === true) {
		return symbol(check, yes);
	}
	return value === false || !filled(value) ? symbol("M5 12h9", no, "baui-versus-no") : value;
};

const headOf = ({ badge, description, id, media, title }: ComparedItem, highlighted: string | undefined) => (
	<th key={id} abbr={title} data-highlighted={id === highlighted || undefined} scope="col">
		<div>
			{media}
			<span className="baui-versus-title">{title}</span>
			{filled(description) && <span className="baui-versus-text">{description}</span>}
			{badge}
		</div>
	</th>
);

// Beside the names and the steps. It says what stands here, because a cell without words tells nobody anything.
const cornerOf = (label: string, acting: boolean) => (
	<td className="baui-versus-corner" rowSpan={acting ? 2 : 1}>
		<span className="baui-sr">{label}</span>
	</td>
);

/**
 * Two to four things side by side, with one line for each difference. In a narrow place the label stands above its
 * values, so people still see two things at once, and the others follow with a swipe.
 *
 * @use A choice between two to four plans, products or offers with the same facts for each.
 * @instead DataTable for records in rows.
 * @instead DescriptionList for the facts of a single thing.
 * @tip Order the rows by what decides the choice, and leave out what is the same for all.
 * @tip Give each item its `action`, and only the recommended one the primary look.
 * @avoid More than about twelve rows without a `group`. Nobody finds the difference in them.
 */
const CompareTable = ({
	className,
	highlighted,
	items,
	label,
	labels,
	rows,
	tabIndex = 0,
	...props
}: CompareTableProps): ReactElement => {
	const place = items.findIndex(({ id }) => id === highlighted);
	const acting = items.some(({ action }) => filled(action));
	const style: CompareStyle = { "--baui-versus-count": items.length, "--baui-versus-place": place };
	return (
		<div {...props} className={classes("baui-versus", className)}>
			<section aria-label={label} style={style} tabIndex={tabIndex}>
				<table data-highlighted={place !== -1 || undefined}>
					<caption className="baui-sr">{label}</caption>
					<thead>
						<tr>
							{cornerOf(label, acting)}
							{items.map((item) => headOf(item, highlighted))}
						</tr>
						{acting && (
							<tr>
								{items.map(({ action, id }) => (
									<td key={id} data-highlighted={id === highlighted || undefined}>
										{action}
									</td>
								))}
							</tr>
						)}
					</thead>
					{rows.map(({ group, help, label: name, values }, index) => (
						<tbody key={`${String(index)} ${name}`}>
							{group !== undefined && (
								<tr>
									<th colSpan={items.length + 1} scope="colgroup">
										<span>{group}</span>
									</th>
								</tr>
							)}
							<tr>
								<th scope="row">
									<span>
										{name}
										{filled(help) && <span className="baui-versus-text">{help}</span>}
									</span>
								</th>
								{items.map(({ id }) => (
									<td key={id}>{valueOf(values[id], labels)}</td>
								))}
							</tr>
						</tbody>
					))}
				</table>
			</section>
		</div>
	);
};

export default CompareTable;
