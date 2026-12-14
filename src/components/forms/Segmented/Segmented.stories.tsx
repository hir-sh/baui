import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { views } from "@stories/forms";

import Segmented from "./Segmented";

export default { title: "Forms/Segmented", component: Segmented };

export const Playground = example("Segmented", { "aria-label": "View", disabled: false }, (props) => (
	<Segmented {...props}>{props.lang === "ar" ? ar.views : views}</Segmented>
));

export const Translated = translated(Playground, { "aria-label": "طريقة عرض الطلبات" });
