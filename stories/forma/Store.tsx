import "./layout.css";
import "./views.css";
import "./report.css";

import * as Ui from "../../src";
import { Header, icon, Title } from "./Header";
import { Orders } from "./Orders";
import { Inventory, Performance, Revenue } from "./Overview";
import { Report } from "./Report";

export const Store = () => (
	<Ui.Shell className="store" id="overview" lang="en">
		{["main", "analytics", "orders", "products", "builder"].map((view) => (
			<Ui.SkipLink key={view} href={`#${view}`}>
				Skip to content
			</Ui.SkipLink>
		))}
		<Header />
		<main id="main" tabIndex={-1}>
			<Title />
			<Ui.Dashboard>
				<Performance />
				<Revenue />
				<Inventory />
				<Orders />
				<Revenue detail />
				<Inventory detail />
			</Ui.Dashboard>
			<Report />
		</main>
		<footer id="report-end">
			<span>© 2026 Forma</span>
			<Ui.Link href="#builder" variant="quiet">
				Create a report
			</Ui.Link>
			<Ui.Link href="#overview" variant="quiet">
				Overview {icon("arrow")}
			</Ui.Link>
		</footer>
	</Ui.Shell>
);
