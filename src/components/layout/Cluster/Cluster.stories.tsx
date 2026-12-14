import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";

import Cluster from "./Cluster";

export default { title: "Layout/Cluster", component: Cluster };

export const Playground = example("Cluster", { gap: "sm", justify: "end" }, (props) => (
	<Cluster {...props}>
		<Button variant="secondary">{props.lang === "ar" ? "إلغاء" : "Cancel"}</Button>
		<Button>{props.lang === "ar" ? "حفظ التغييرات" : "Save"}</Button>
	</Cluster>
));

export const Translated = translated(Playground);
