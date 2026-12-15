import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { revenue } from "@stories/samples";

import Icon from "@/components/foundations/Icon";

import Metric from "./Metric";

export default { title: "Data/Metric", component: Metric };

const chart = (
	<Icon>
		<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
	</Icon>
);

export const Playground = example("Metric", revenue, (props) => <Metric {...props} />, {
	icon: { control: "select", options: ["None", "Chart"], mapping: { None: undefined, Chart: chart } },
});

export const Translated = translated(Playground, { ...ar.metric });

/** A white tile with an icon label and a change colored by its meaning. */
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
			trend={{ direction: "up", label: "Up 8% from last week", value: "8%" }}
			value="417"
		/>
	),
};
