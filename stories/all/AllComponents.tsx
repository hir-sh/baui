import "./all.css";

import { type ComponentType, lazy, Suspense } from "react";

import * as Ui from "../../src";

interface Example {
	args: object;
	render: ComponentType<object>;
}

type Stories = Record<"Playground" | "Translated", Example>;

// Every story file, so a new component is on the page without a list to keep.
const files = import.meta.glob<Stories>("../../src/components/*/*/*.stories.tsx");

// These fill a page or a row of one.
const wide = new Set(["Dashboard", "InboxLayout", "Panel", "Shell", "Sidebar", "SplitLayout"]);

const parts = Object.entries(files).map(([path, load]) => {
	const [group = "", name = ""] = path.split("/").slice(-3);
	const show = (story: keyof Stories) =>
		lazy(async () => {
			const { args, render: Render } = (await load())[story];
			// The class marks the component itself inside its example.
			return { default: () => <Render {...args} {...{ className: "all-own" }} /> };
		});
	return { group, name, Playground: show("Playground"), Translated: show("Translated") };
});

const groups = Object.entries(Object.groupBy(parts, ({ group }) => group));

/** The own example of every public component on one page, by group. */
export const AllComponents = ({ language }: { language: keyof Stories }) => (
	<main className="all">
		<Ui.Heading level={1}>{language === "Translated" ? "كل المكونات" : "All components"}</Ui.Heading>
		{groups.map(([group, members = []]) => (
			<section key={group} aria-labelledby={`all-${group}`}>
				<Ui.Heading id={`all-${group}`}>{group}</Ui.Heading>
				<div className="all-parts">
					{members.map(({ name, [language]: Own }) => (
						<article key={name} aria-label={name} data-component={name} data-wide={wide.has(name)}>
							<Ui.Text size="sm" tone="muted">
								{name}
							</Ui.Text>
							<div className="all-example">
								<Suspense>
									<Own />
								</Suspense>
							</div>
						</article>
					))}
				</div>
			</section>
		))}
	</main>
);
