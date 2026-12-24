import * as ar from "@stories/arabic";
import { Home } from "@stories/bento/bento";
import { Parcel } from "@stories/bento/parcel";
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

const locale = (globals: Record<string, unknown>) => (globals["direction"] === "rtl" ? "ar" : "en");

/** The home page of a shop's back office. The direction toolbar switches it to Arabic. */
export const FormaHome = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => <Home lang={locale(globals)} />,
};

export const FormaHomeArabic = { ...FormaHome, name: "Forma Home Arabic", globals: { direction: "rtl" } };

/** An order to pack. Two of its tiles stay side by side on a phone. */
export const Order = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => <Parcel lang={locale(globals)} />,
};

export const OrderArabic = { ...Order, name: "Order Arabic", globals: { direction: "rtl" } };
