import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type MetricProps = Omit<ComponentPropsWithRef<"dl">, "children"> & {
	image?: string;
	label: ReactNode;
	tone?: "lavender" | "mint" | "peach" | "blue";
	trend?: { direction: "up" | "down" | "flat"; label: string; value: ReactNode };
	value: ReactNode;
};

/** Pass formatted values, a decorative image URL and a trend label including direction and period. */
const Metric = ({ className, image, label, tone, trend, value, ...props }: MetricProps) => (
	<dl {...props} className={classes("baui-metric", className)} data-tone={tone}>
		<div>
			<dt>{label}</dt>
			<dd>
				{value}
				{image !== undefined && <img alt="" src={image} />}
			</dd>
			{trend !== undefined && (
				<dd data-trend={trend.direction}>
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
