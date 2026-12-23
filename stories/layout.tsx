import * as Ui from "../src";
import { group, metrics, products, records, sales } from "./samples";
export const heading = {
	children: <Ui.Heading>Top products</Ui.Heading>,
	link: { children: "View all", href: "#products" },
};
export const list = (
	<>
		<Ui.PanelHeader {...heading} />
		<Ui.ProductList>{products}</Ui.ProductList>
	</>
);
export const report = (
	<Ui.Panel>
		<Ui.PanelHeader>
			<Ui.Heading>Revenue</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.Chart {...sales} overview />
	</Ui.Panel>
);
export const overview = (
	<>
		<Ui.MetricGrid {...group}>{metrics}</Ui.MetricGrid>
		{report}
		<Ui.Panel>{list}</Ui.Panel>
		<Ui.Panel fullWidth>
			<Ui.DataTable compact>{records}</Ui.DataTable>
		</Ui.Panel>
	</>
);
