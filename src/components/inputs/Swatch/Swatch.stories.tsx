import { example, translated } from "@stories/example";

import FieldGroup from "@/components/forms/FieldGroup";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Swatch from "./Swatch";

export default { title: "Inputs/Swatch", component: Swatch };

export const Playground = example(
	"Swatch",
	{ label: "Smoked oak", color: "#6b4a34", detail: "+ €40", hideLabel: false, disabled: false },
	(props) => {
		const arabic = props.lang === "ar";
		return (
			<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "26rem" }}>
				<FieldGroup label={arabic ? "الخشب" : "Wood"}>
					<Cluster gap="lg">
						<Swatch
							color="#d7b98e"
							detail={arabic ? "مشمول" : "Included"}
							label={arabic ? "بلوط طبيعي" : "Natural oak"}
							name="wood"
							defaultChecked
						/>
						<Swatch {...props} name="wood" />
						<Swatch
							color="#f3efe6"
							detail={arabic ? "نفد" : "Sold out"}
							label={arabic ? "دردار أبيض" : "White ash"}
							name="wood"
							disabled
						/>
					</Cluster>
				</FieldGroup>
			</Panel>
		);
	},
);

export const Translated = translated(Playground, { label: "بلوط مدخّن", detail: "+ ٤٠ €" });
