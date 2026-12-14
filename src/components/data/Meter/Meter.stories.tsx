import { example, translated } from "@stories/example";

import Meter from "./Meter";

export default { title: "Data/Meter", component: Meter };

export const Playground = example(
	"Meter",
	{ value: 82, min: 0, max: 100, low: 60, high: 90, optimum: 20 },
	(props) => (
		<>
			<label htmlFor={props.id ?? "storage"}>
				{props.lang === "ar"
					? `المساحة المستخدمة: ${String(props.value)} من ${String(props.max)} غيغابايت`
					: `Storage used: ${String(props.value)} of ${String(props.max)} GB`}
			</label>
			<Meter {...props} id={props.id ?? "storage"} />
		</>
	),
	{ value: { control: { type: "range", min: 0, max: 100 } } },
);

export const Translated = translated(Playground);
