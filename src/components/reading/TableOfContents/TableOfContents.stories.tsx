import { example, translated } from "@stories/example";

import AsideLayout from "@/components/layout/AsideLayout";
import Panel from "@/components/layout/Panel";
import Prose from "@/components/reading/Prose";

import type { ContentsItem } from ".";
import TableOfContents from "./TableOfContents";

export default { title: "Reading/TableOfContents", component: TableOfContents };

const items: ContentsItem[] = [
	{ href: "#unpack", label: "Unpack the lamp" },
	{ href: "#bulb", label: "Change the bulb" },
	{ href: "#types", label: "Which bulbs fit", level: 2 },
	{ href: "#clean", label: "Clean the shade" },
];

const text =
	"Pull the plug and let the bulb cool down for ten minutes. Then turn the ring below the shade to the left.";
const arabicText = "افصل القابس ودع اللمبة تبرد عشر دقائق. ثم أدر الحلقة أسفل الغطاء إلى اليسار.";

export const Playground = example("TableOfContents", { "aria-label": "On this page", items }, (props) => (
	<AsideLayout aside={<TableOfContents {...props} />} dir={props.dir} lang={props.lang} narrow="before">
		<Panel>
			<Prose>
				{props.items.map(({ href, label, level }) => {
					const Title = level === 2 ? "h3" : "h2";
					return (
						<section key={href}>
							<Title id={href.slice(1)}>{label}</Title>
							<p>{props.lang === "ar" ? arabicText : text}</p>
						</section>
					);
				})}
			</Prose>
		</Panel>
	</AsideLayout>
));

const arabic = ["أخرج المصباح", "غيّر اللمبة", "أي لمبات تناسبه", "نظّف الغطاء"];

export const Translated = translated(Playground, {
	"aria-label": "في هذه الصفحة",
	items: items.map((item, place) => ({ ...item, label: arabic[place] ?? "" })),
});
