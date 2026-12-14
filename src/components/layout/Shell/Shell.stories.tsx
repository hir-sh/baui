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

export const Playground = example("Shell", {}, (props) => (
	<Shell {...props}>
		<Stack>
			<Heading level={1}>{props.lang === "ar" ? "نظرة عامة على المتجر" : "Overview"}</Heading>
			<Dashboard>{props.lang === "ar" ? ar.overview : overview}</Dashboard>
		</Stack>
	</Shell>
));

export const Translated = translated(Playground);
