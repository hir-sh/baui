import * as Ui from "../src";
export const choice = { name: "updates", defaultChecked: true, disabled: false, required: false };
export const periods = (
	<>
		<option>Last 7 days</option>
		<option>Last 30 days</option>
		<option>This year</option>
	</>
);
export const views = (
	<>
		<Ui.Radio label="List" name="filter-view" value="list" defaultChecked />
		<Ui.Radio label="Grid" name="filter-view" value="grid" />
	</>
);
