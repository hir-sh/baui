import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { OrderSearch } from "@stories/OrderSearch";
import { records } from "@stories/samples";

import Panel from "@/components/layout/Panel";

import DataTable from "./DataTable";

export default { title: "Data/DataTable", component: DataTable };

export const SearchAndSort = { render: OrderSearch };

export const Playground = example("DataTable", { compact: true }, (props) => (
	<Panel>
		<DataTable {...props}>{props.lang === "ar" ? ar.records : records}</DataTable>
	</Panel>
));

export const Translated = translated(Playground);
