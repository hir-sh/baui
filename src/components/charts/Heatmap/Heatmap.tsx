import type { ComponentPropsWithRef, CSSProperties } from "react";

import Readout from "@/components/charts/Readout";
import Values from "@/components/charts/Values";
import { known, tidy } from "@/shared/charts/scale";
import type { FormatAmount } from "@/shared/charts/series";
import { classes } from "@/shared/classes";
import { rowSteps } from "@/shared/rove";
import type { ChartProps } from "@/types/chart";

/** One row of a Heatmap with an amount for each column. */
export interface HeatmapRow {
	/** Unique name of the row, e.g. "Monday". It names a column of the values table. */
	label: string;
	/** Short text beside the cells in place of the label. Two or three letters, e.g. "Mon", fit above the narrow columns on phones. */
	tickLabel?: string | undefined;
	/** One amount per column, zero or more. Pass null for a missing one: its cell is hollow. */
	values: readonly (number | null | undefined)[];
}

type HeatmapProps = Omit<ComponentPropsWithRef<"figure">, "children"> &
	Pick<ChartProps, "caption" | "columnLabel" | "detailsLabel" | "formatValue" | "missingLabel"> & {
		/** Unique names of the columns in order, e.g. the hours of a day. Up to six of them show. */
		columns: readonly string[];
		/** Rows in order, e.g. the days of a week. Phones turn the plot, so each row becomes a column. */
		data: readonly HeatmapRow[];
		/** Describe when most and least happens. Also shown in place of the plot without data. */
		summary: string;
		/** What the amounts count, e.g. "Orders". Names the scale and the slider. */
		valueLabel: string;
	};

type Variables = CSSProperties & Record<`--baui-heatmap-${string}`, number>;

interface Cell {
	column: number;
	key: string;
	row: number;
	value: number | null | undefined;
}

const levels = [0, 1, 2, 3, 4, 5];
const labelsAtMost = 6;

const cellsOf = ({ columns, data }: Pick<HeatmapProps, "columns" | "data">) =>
	data.flatMap(({ label, values }, row) =>
		columns.map((name, column): Cell => ({ column, key: `${label} ${name}`, row, value: values[column] })),
	);

// Zero has a level of its own. The largest amount reaches the last one.
const levelOf = (value: Cell["value"], most: number) =>
	known(value) ? Math.ceil(tidy((5 * Math.max(0, value)) / (most || 1))) : undefined;

// Left and right, up and down follow the drawing, which is turned on phones. At the end of a row they stop, and the
// slider itself stops at the first and the last row.
const stepsOf = (count: number) => (slider: HTMLInputElement) => {
	const { ArrowLeft, ArrowRight } = rowSteps(slider);
	const turned = getComputedStyle(slider).getPropertyValue("--baui-heatmap-turned").trim() === "1";
	const column = slider.valueAsNumber % count;
	const within = (step: number) => (column + step < 0 || column + step === count ? 0 : step);
	return turned
		? { ArrowDown: within(1), ArrowLeft: count * ArrowLeft, ArrowRight: count * ArrowRight, ArrowUp: within(-1) }
		: { ArrowDown: count, ArrowLeft: within(ArrowLeft), ArrowRight: within(ArrowRight), ArrowUp: -count };
};

const tip = ({ column, key, row, value }: Cell, format: FormatAmount) => {
	const place: Variables = { "--baui-heatmap-column": column, "--baui-heatmap-row": row };
	return (
		<div aria-hidden="true" className="baui-chart-readout" style={place}>
			<div className="baui-heatmap-mark" />
			<div className="baui-chart-tip">
				<span className="baui-tooltip">
					<span className="baui-chart-pair">
						<span>{key}</span>
						<span>{format(value)}</span>
					</span>
				</span>
			</div>
		</div>
	);
};

const labels = ({ columns, data }: Pick<HeatmapProps, "columns" | "data">) => {
	const every = Math.ceil(columns.length / labelsAtMost);
	return (
		<>
			<div aria-hidden="true" className="baui-heatmap-rows">
				{data.map(({ label, tickLabel = label }) => (
					<span key={label}>{tickLabel}</span>
				))}
			</div>
			<div aria-hidden="true" className="baui-heatmap-columns">
				{columns.map((name, index) => {
					const place: Variables = { "--baui-heatmap-column": index };
					const last = every > 1 && index === columns.length - 1;
					return (
						index % every === 0 && (
							<span key={name} data-last={last || undefined} style={place}>
								{name}
							</span>
						)
					);
				})}
			</div>
		</>
	);
};

/**
 * Shows when most happens, such as orders by weekday and hour, in steps of one color.
 *
 * @use When most happens, such as orders by weekday and hour.
 * @instead Chart for exact amounts over time.
 * @instead Breakdown to compare a few parts.
 * @avoid Showing exact amounts with it. People see dark and light, not numbers.
 */
const Heatmap = ({
	caption,
	className,
	columnLabel,
	columns,
	data,
	detailsLabel,
	formatValue = String,
	missingLabel = "–",
	summary,
	valueLabel,
	...props
}: HeatmapProps) => {
	const root = { ...props, className: classes("baui-chart baui-heatmap", className) };
	const cells = cellsOf({ columns, data });
	if (cells.length === 0) {
		return <figure {...root}>{summary}</figure>;
	}
	const amounts = cells.map(({ value }) => (known(value) ? value : 0));
	const most = Math.max(0, ...amounts);
	const format: FormatAmount = (value) => (known(value) ? formatValue(value) : missingLabel);
	const size: Variables = { "--baui-heatmap-column-count": columns.length, "--baui-heatmap-row-count": data.length };
	return (
		<figure aria-label={summary} {...root}>
			<div aria-hidden="true" className="baui-heatmap-scale">
				<span>{valueLabel}</span>
				<span className="baui-heatmap-levels">
					{format(0)}
					{levels.map((level) => (
						<span key={level} data-level={level} />
					))}
					{format(most)}
				</span>
			</div>
			<div className="baui-heatmap-graph" style={size}>
				{labels({ columns, data })}
				<div className="baui-heatmap-plot">
					<Readout
						areas={cells.map(({ key, value }) => ({ key, "data-level": levelOf(value, most) }))}
						label={valueLabel}
						start={amounts.indexOf(most)}
						stepsOf={stepsOf(columns.length)}
						textOf={(index) => cells[index] && `${cells[index].key} ${format(cells[index].value)}`}
					>
						{(index) => cells[index] && tip(cells[index], format)}
					</Readout>
				</div>
			</div>
			<Values
				caption={caption}
				columnLabel={columnLabel}
				detailsLabel={detailsLabel}
				format={format}
				labels={columns}
				rows={data.map(({ label, values }) => ({ amounts: values, key: label, name: label }))}
			/>
		</figure>
	);
};

export default Heatmap;
