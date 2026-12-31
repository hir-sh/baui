import * as ar from "@stories/arabic";
import { choice, example, translated } from "@stories/example";
import { revenue } from "@stories/samples";

import Sparkline from "@/components/charts/Sparkline";
import Icon from "@/components/foundations/Icon";

import Metric from "./Metric";

export default { title: "Data/Metric", component: Metric };

const bars = (
	<Icon>
		<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
	</Icon>
);
const orders = (
	<Sparkline
		label="Orders rose from 18 to 31 a day in two weeks"
		values={[18, 22, 19, 24, 21, 27, 20, 22, 28, 25, 34, 28, 26, 31]}
	/>
);

export const Playground = example("Metric", revenue, (props) => <Metric {...props} />, {
	chart: choice("Sparkline", orders),
	icon: { control: "select", options: ["None", "Chart"], mapping: { None: undefined, Chart: bars } },
});

export const Translated = translated(Playground, { ...ar.metric });

/** A white tile with an icon label, a change colored by its meaning and the number before. */
export const Neutral = {
	render: () => (
		<Metric
			icon={
				<Icon>
					<circle cx="11" cy="11" r="6" />
					<path d="m20 20-4.5-4.5" />
				</Icon>
			}
			label="Search visits"
			tone="neutral"
			trend={{ detail: "was 386", direction: "up", label: "Up 8% from last week, was 386", value: "8%" }}
			value="417"
		/>
	),
};

/** A tile with its trend. The label says in words what the line shows. */
export const WithChart = {
	render: () => (
		<div style={{ maxInlineSize: "20rem" }}>
			<Metric
				chart={orders}
				label="Orders"
				tone="mint"
				trend={{ direction: "up", label: "Up 12% from the two weeks before", value: "12%" }}
				value="345"
			/>
		</div>
	),
};
