import { example } from "@stories/example";
import { records } from "@stories/samples";

import Panel from "@/components/layout/Panel";

import DataTable from "./DataTable";

export default { title: "Data/DataTable", component: DataTable };

export const Playground = example("DataTable", { compact: true }, (props) => (
	<Panel>
		<DataTable {...props}>{records}</DataTable>
	</Panel>
));
