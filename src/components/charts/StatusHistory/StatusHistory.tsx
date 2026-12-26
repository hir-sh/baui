import type { ComponentPropsWithRef, CSSProperties } from "react";

import Readout from "@/components/charts/Readout";
import { position } from "@/shared/charts/plot";
import { classes } from "@/shared/classes";
import { rowSteps } from "@/shared/rove";

import { isFine, type Mark, marksOf, type StatusMark } from "./marks";

type StatusHistoryProps = Omit<ComponentPropsWithRef<"figure">, "children"> & {
	/** One entry per day or step, the oldest first. One that is not fine has a tone and a note. */
	data: readonly StatusMark[];
	/** Text of the toggle that lists every entry that is not fine, e.g. "3 problems". Without it, only screen readers get the list. */
	detailsLabel?: string | undefined;
	/** What a day or a step without a note was, e.g. "No problems". */
	fineLabel: string;
	/** What was checked, e.g. "Website". It stands above the marks and names the slider. */
	label: string;
	/** The result in words, e.g. "99.8% in 90 days". It stands beside the label. */
	summary: string;
};

type Place = CSSProperties & Record<`--baui-history-${"count" | "share"}`, number>;

// A wide plot has room for a season of days, a phone for a third of it.
const most = { narrow: 30, wide: 90 } as const;

const tip = ({ lines }: Mark, index: number, count: number) => {
	const place: Place = { "--baui-history-count": count, "--baui-history-share": position(index, count, true) };
	return (
		<div aria-hidden="true" className="baui-chart-readout" style={place}>
			<div className="baui-history-mark" />
			<div className="baui-chart-tip">
				<span className="baui-tooltip">
					{lines.map(({ label, note }) => (
						<span key={label} className="baui-chart-pair">
							<span>{label}</span>
							<span>{note}</span>
						</span>
					))}
				</span>
			</div>
		</div>
	);
};

const plot = (marks: readonly Mark[], label: string, width?: keyof typeof most) => (
	<div className="baui-history-plot" data-width={width}>
		<Readout
			areas={marks.map(({ key, tone }) => ({ key, className: "baui-chart-fill", "data-tone": tone }))}
			label={label}
			start={marks.length - 1}
			stepsOf={rowSteps}
			textOf={(index) => marks[index]?.lines.map(({ label: name, note }) => `${name}: ${note}`).join(", ")}
		>
			{(index) => marks[index] && tip(marks[index], index, marks.length)}
		</Readout>
	</div>
);

const plots = ({ data, fineLabel, label }: Pick<StatusHistoryProps, "data" | "fineLabel" | "label">) => {
	const [wide, narrow] = [marksOf(data, most.wide, fineLabel), marksOf(data, most.narrow, fineLabel)];
	return wide.length === narrow.length ? (
		plot(wide, label)
	) : (
		<>
			{plot(wide, label, "wide")}
			{plot(narrow, label, "narrow")}
		</>
	);
};

const problems = (data: readonly StatusMark[], detailsLabel: string | undefined) => {
	const items = data.filter((step) => !isFine(step));
	const list = (className?: string) => (
		<ul className={classes("baui-history-list", className)}>
			{items.map(({ label, note }) => (
				<li key={label}>
					<span>{label}</span> <span>{note}</span>
				</li>
			))}
		</ul>
	);
	return (
		items.length > 0 &&
		(detailsLabel === undefined ? (
			list("baui-sr")
		) : (
			<details>
				<summary>
					{detailsLabel}
					<span aria-hidden="true" className="baui-chevron" />
				</summary>
				{list()}
			</details>
		))
	);
};

/**
 * One mark per day or step, colored by its result, with a readout of the one under the pointer. Phones put a few days
 * into one mark, which takes the worst result.
 *
 * @use Uptime, or the results of a daily check, such as deliveries on time in 90 days.
 * @instead Chart for amounts over time.
 * @instead Timeline for a few events with their own text.
 * @instead Badge for the state right now.
 * @tip Say the result in `summary`, because nobody counts ninety marks.
 * @avoid A tone on most days. Then the limit is too strict to say anything.
 */
const StatusHistory = ({ className, data, detailsLabel, fineLabel, label, summary, ...props }: StatusHistoryProps) => {
	const [first, last] = [data[0], data.at(-1)];
	return (
		<figure {...props} className={classes("baui-chart baui-history", className)}>
			<figcaption>
				<span>{label}</span> <span>{summary}</span>
			</figcaption>
			{first && plots({ data, fineLabel, label })}
			{first && last !== first && (
				<div aria-hidden="true" className="baui-history-ends">
					<span>{first.label}</span>
					<span>{last?.label}</span>
				</div>
			)}
			{problems(data, detailsLabel)}
		</figure>
	);
};

export default StatusHistory;
