import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";

interface Trend {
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

/** Pass formatted values, a decorative image URL and a trend label including direction and period. */
const Metric = ({ className, icon, image, label, tone, trend, value, ...props }: MetricProps) => (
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
			<dd>
				{value}
				{image !== undefined && <img alt="" src={image} />}
			</dd>
			{trend !== undefined && (
				<dd data-tone={moods[trend.tone ?? expected[trend.direction]]} data-trend={trend.direction}>
					<span className="baui-sr">{trend.label}</span>
					<span aria-hidden="true">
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
				</dd>
			)}
		</div>
	</dl>
);

export default Metric;
