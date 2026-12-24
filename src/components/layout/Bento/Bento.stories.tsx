import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { report } from "@stories/layout";
import { revenue } from "@stories/samples";

import Metric from "@/components/data/Metric";
import BentoItem from "@/components/layout/BentoItem";
import Panel from "@/components/layout/Panel";

import Bento from "./Bento";

export default { title: "Layout/Bento", component: Bento };

export const Playground = example("Bento", {}, (props) => {
	const arabic = props.lang === "ar";
	return (
		<Bento {...props}>
			<BentoItem columns={8} rows={2}>
				{arabic ? <Panel>{ar.panel}</Panel> : report}
			</BentoItem>
			<BentoItem columns={4} narrow="half">
				<Metric {...(arabic ? ar.metric : revenue)} />
			</BentoItem>
			<BentoItem columns={4} narrow="half">
				<Metric
					label={arabic ? "الطلبات المكتملة" : "Completed orders"}
					tone="mint"
					value={arabic ? "٣٢٤" : "324"}
				/>
			</BentoItem>
		</Bento>
	);
});

export const Translated = translated(Playground);
