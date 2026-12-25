import * as Ui from "../../../src";
import { Card } from "../parts";
import { useText } from "../text";

const snippet = `<script
	src="https://forma.example/embed/hours.js"
	data-shop="forma-studio"
	data-theme="light"
	async
></script>`;

/** The opening hours as a part of the shop's own website. */
export const Website = () => {
	const { say } = useText();
	return (
		<Card id="website" title={say("Opening hours on your website", "أوقات العمل على موقعك")}>
			<Ui.Stack>
				<Ui.Text tone="muted">
					{say("Paste this before ", "الصق هذا قبل ")}
					<Ui.Code>{"</body>"}</Ui.Code>
					{say(
						". Your website then always shows the hours from this page.",
						". سيعرض موقعك دائمًا الأوقات من هذه الصفحة.",
					)}
				</Ui.Text>
				<Ui.CodeBlock
					actions={
						<Ui.CopyButton
							copiedLabel={say("Copied", "تم النسخ")}
							failedLabel={say("Not copied", "لم يُنسخ")}
							value={snippet}
						>
							{say("Copy", "نسخ")}
						</Ui.CopyButton>
					}
					title={say("Code for your website", "الكود لموقعك")}
				>
					{snippet}
				</Ui.CodeBlock>
			</Ui.Stack>
		</Card>
	);
};
