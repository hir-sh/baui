import { Calendar as AgentsCalendarScreen } from "@stories/agents/Calendar";
import { Agent, Post } from "@stories/agents/Detail";
import { Home } from "@stories/agents/Home";
import { Inbox } from "@stories/agents/Inbox";
import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { Store } from "@stories/forma/Store";
import { overview } from "@stories/layout";

import Heading from "@/components/foundations/Heading";
import Dashboard from "@/components/layout/Dashboard";
import Stack from "@/components/layout/Stack";

import Shell from "./Shell";

export default { title: "Layout/Shell", component: Shell };

export const Forma = { render: Store };

/** An example content-agents dashboard: what needs you, what comes next and how the agents are doing. */
export const AgentsHome = { render: () => <Home /> };

/** The same home on a day an agent stopped, with a message above the dock. */
export const AgentsStopped = { render: () => <Home stopped /> };

/** Conversations beside the open one, with the agent's held draft. */
export const AgentsInbox = { render: () => <Inbox /> };

/** The month and a day of planned posts, runs and holidays, tinted by kind. */
export const AgentsCalendar = { render: () => <AgentsCalendarScreen /> };

/** One agent with its pause, focus, switch, numbers and runs. */
export const AgentsAgent = { render: () => <Agent /> };

/** One post with its slides, caption and the approve sheet. */
export const AgentsPost = { render: () => <Post /> };

export const Playground = example("Shell", {}, (props) => (
	<Shell {...props}>
		<Stack>
			<Heading level={1}>{props.lang === "ar" ? "نظرة عامة على المتجر" : "Overview"}</Heading>
			<Dashboard>{props.lang === "ar" ? ar.overview : overview}</Dashboard>
		</Stack>
	</Shell>
));

export const Translated = translated(Playground);
