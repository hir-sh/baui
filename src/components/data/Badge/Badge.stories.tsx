import { example, translated } from "@stories/example";

import Badge from "./Badge";

export default { title: "Data/Badge", component: Badge };

export const Playground = example("Badge", { children: "Delivered", tone: "success" }, (props) => <Badge {...props} />);

export const Translated = translated(Playground, { children: "تم تسليم الطلب بنجاح" });
