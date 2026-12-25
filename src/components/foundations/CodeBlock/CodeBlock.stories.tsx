import { example, translated } from "@stories/example";

import CopyButton from "@/components/actions/CopyButton";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import CodeBlock from "./CodeBlock";

export default { title: "Foundations/CodeBlock", component: CodeBlock };

const snippet = `<script
	src="https://forma.example/hours.js"
	data-shop="forma-studio"
	async
></script>`;

export const Playground = example(
	"CodeBlock",
	{
		actions: (
			<CopyButton copiedLabel="Copied" failedLabel="Not copied" value={snippet}>
				Copy
			</CopyButton>
		),
		children: snippet,
		title: "Opening hours on your website",
	},
	(props) => <CodeBlock {...props} />,
);

export const Translated = translated(Playground, {
	actions: (
		<CopyButton copiedLabel="تم النسخ" failedLabel="لم يُنسخ" value={snippet}>
			نسخ
		</CopyButton>
	),
	title: "أوقات العمل على موقعك",
});

const command = "curl https://forma.example/api/orders?state=new&limit=50 --header 'Authorization: Bearer $FORMA_KEY'";

/** One line without a title, on the page, on a panel, on a tint and on the accent. */
export const Surfaces = {
	render: () => {
		const block = (
			<CodeBlock
				actions={
					<CopyButton copiedLabel="Copied" failedLabel="Not copied" value={command}>
						Copy
					</CopyButton>
				}
				aria-label="Command"
			>
				{command}
			</CodeBlock>
		);
		return (
			<Stack>
				{block}
				<Panel aria-label="Panel">{block}</Panel>
				<Panel aria-label="Tint" tone="mint">
					{block}
				</Panel>
				<Panel aria-label="Accent" variant="hero">
					{block}
				</Panel>
			</Stack>
		);
	},
};

/** A highlighter returns spans. With a data-tone they take a color that both themes and forced colors know. */
export const Highlighted = {
	render: () => (
		<Panel aria-label="Order">
			<CodeBlock title="Answer">
				{"{\n\t"}
				<span data-tone="lavender">&quot;order&quot;</span>
				{": "}
				<span data-tone="blue">4818</span>
				{",\n\t"}
				<span data-tone="lavender">&quot;state&quot;</span>
				{": "}
				<span data-tone="green">&quot;new&quot;</span>
				{",\n\t"}
				<span data-tone="lavender">&quot;gift&quot;</span>
				{": "}
				<span data-tone="peach">true</span>
				{"\n}"}
			</CodeBlock>
		</Panel>
	),
};
