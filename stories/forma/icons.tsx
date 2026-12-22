import * as Ui from "../../src";

// Line icons from stories/assets/forma-icons.svg, drawn in the current text color.
export const icon = (name: string) => (
	<Ui.Icon>
		<use href={`./forma-icons.svg#${name}`} />
	</Ui.Icon>
);
