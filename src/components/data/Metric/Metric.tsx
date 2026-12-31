import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

interface Trend {
	/** Quiet text beside the change, such as "was 328", or below it where both do not fit. Screen readers skip it, so label says the same. */
	detail?: ReactNode;
	/** Arrow direction of the change. */
	direction: "up" | "down" | "flat";
	/** Spoken comparison with direction and period, such as "Up 8% from the week before". */
	label: string;
	/** Whether the change is good news. Defaults to positive for up, negative for down and neutral for flat. When it differs, say so in value and label, such as "-3%, fewer complaints". */
	tone?: "positive" | "negative" | "neutral";
	/** Visible change, such as "8%". */
	value: ReactNode;
}

type MetricProps = Omit<ComponentPropsWithRef<"dl">, "children"> & {
	/** Trend under the value, such as a Sparkline with a written label. */
	chart?: ReactElement | null;
	/** Decorative icon before the label. */
	icon?: ReactElement | null;
	/** Decorative illustration URL for a gradient tile. */
	image?: string;
	/** What the value measures. */
	label: ReactNode;
	/** Gradient color of the tile, lavender by default. neutral is a white tile with a tinted change badge. */
	tone?: "lavender" | "mint" | "peach" | "blue" | "neutral";
	/** Change against an earlier period. */
	trend?: Trend;
	/** Formatted value. */
	value: ReactNode;
};

const moods = { positive: "success", negative: "danger", neutral: undefined } as const;
const expected = { up: "positive", down: "negative", flat: "neutral" } as const;

// CSS cannot count characters, so pass the length of the longest word or number. It sizes the value to
// stay on one line. A separator takes about half the room of a digit. Other nodes keep the full size,
// and so does a word that would get too small to read. It breaks instead.
const longest = 20;
const fitted = (value: ReactNode): (CSSProperties & Record<"--baui-metric-length", number>) | undefined => {
	if (typeof value !== "string" && typeof value !== "number") {
		return undefined;
	}
	const parts = String(value).split(/[ \n]/u);
	const lengths = parts.map((part) => part.length - part.replace(/[^.,:'’٫٬]/gu, "").length / 2);
	const length = Math.max(1, ...lengths);
	return length > longest ? undefined : { "--baui-metric-length": length, overflowWrap: "normal" };
};

/**
 * Pass formatted values, a decorative image URL and a trend label including direction and period.
 *
 * @use One number people check often, with how it changed.
 * @instead DescriptionList for facts that do not change.
 * @instead Chart when the way there matters.
 * @tip Add a Sparkline as `chart` or a picture, and say what the change compares with. The number before fits into `trend.detail`.
 * @avoid A number nobody acts on, or more than four of them on a page.
 */
const Metric = ({ chart, className, icon, image, label, tone, trend, value, ...props }: MetricProps) => (
	<dl {...props} className={classes("baui-metric", className)} data-tone={tone}>
		<div>
			<dt>
				{icon && (
					<span aria-hidden="true" className="baui-metric-icon">
						{icon}
					</span>
				)}
				{label}
			</dt>
			<dd style={fitted(value)}>
				{value}
				{image !== undefined && <img alt="" src={image} />}
			</dd>
			{trend !== undefined && (
				<dd data-tone={moods[trend.tone ?? expected[trend.direction]]} data-trend={trend.direction}>
					<span className="baui-sr">{trend.label}</span>
					<span aria-hidden="true" className="baui-metric-change">
						<svg
							fill="none"
							stroke="currentColor"
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth="2"
							viewBox="0 0 24 24"
						>
							<path d="M3 17l6-6 4 4 8-9m-7 0h7v7" />
						</svg>
						{trend.value}
					</span>
					{filled(trend.detail) && (
						<span aria-hidden="true" className="baui-metric-detail">
							{trend.detail}
						</span>
					)}
				</dd>
			)}
			{chart && <dd className="baui-metric-chart">{chart}</dd>}
		</div>
	</dl>
);

export default Metric;
