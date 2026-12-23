import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { list, report } from "@stories/layout";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Dashboard from "@/components/layout/Dashboard";
import Grid from "@/components/layout/Grid";
import Stack from "@/components/layout/Stack";

import Panel from "./Panel";

export default { title: "Layout/Panel", component: Panel };

export const Playground = example("Panel", { fullWidth: false }, (props) => (
	<Dashboard>
		{props.lang !== "ar" && report}
		<Panel {...props}>{props.lang === "ar" ? ar.panel : list}</Panel>
	</Dashboard>
));

export const Translated = translated(Playground);

const close = (
	<IconButton aria-label="Dismiss" variant="quiet">
		<Icon>
			<path d="M6 6l12 12M18 6 6 18" />
		</Icon>
	</IconButton>
);

/** One hero on the accent, attention cards on tints, and a dashed card for work in waiting. */
export const Attention = {
	render: () => (
		<Dashboard>
			<Panel aria-label="Up next" variant="hero">
				<Stack>
					<p>Up next at 14:00</p>
					<h2>Spring menu post</h2>
					<Button>Open post</Button>
				</Stack>
			</Panel>
			<Panel aria-label="Reply needs approval" dismiss={close} tone="mint">
				<p>A reply waits for your OK. The agent held it because the question was unusual.</p>
			</Panel>
			<Panel aria-label="Agent stopped" tone="red">
				<p>The newsletter agent stopped after three failed sends.</p>
			</Panel>
			<Panel aria-label="Draft slot" tone="lavender" variant="pending">
				<p>The agent drafts Friday's post tonight.</p>
			</Panel>
		</Dashboard>
	),
};

/** Five soft tints for the cards of an overview. Sand suits notes. */
export const Tints = {
	render: () => (
		<Grid>
			{(["lavender", "mint", "peach", "blue", "sand"] as const).map((tone) => (
				<Panel key={tone} aria-labelledby={`${tone}-title`} tone={tone}>
					<Stack>
						<Heading id={`${tone}-title`}>Lune vase</Heading>
						<Text tone="muted">4 left, gone by Friday</Text>
						<Cluster>
							<Button>Order 40</Button>
							<Button variant="secondary">Not yet</Button>
						</Cluster>
					</Stack>
				</Panel>
			))}
		</Grid>
	),
};
