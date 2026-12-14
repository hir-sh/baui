import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { periods, views } from "@stories/forms";

import Segmented from "@/components/forms/Segmented";
import Select from "@/components/forms/Select";

import FilterBar from "./FilterBar";

export default { title: "Forms/FilterBar", component: FilterBar };

export const Playground = example("FilterBar", { "aria-label": "Order filters", disabled: false }, (props) => (
	<FilterBar {...props}>
		<Select aria-label="Period">{props.lang === "ar" ? ar.periods : periods}</Select>
		<Segmented aria-label="View">{props.lang === "ar" ? ar.views : views}</Segmented>
	</FilterBar>
));

export const Translated = translated(Playground, { "aria-label": "تصفية طلبات المتجر" });
