import { example, translated } from "@stories/example";

import Heading from "./Heading";

export default { title: "Foundations/Heading", component: Heading };

export const Playground = example("Heading", { children: "Overview", level: 1 }, (props) => <Heading {...props} />);

export const Translated = translated(Playground, { children: "نظرة عامة على أداء المتجر هذا الشهر" });
