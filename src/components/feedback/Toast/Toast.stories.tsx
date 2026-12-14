import { example } from "@stories/example";
import { type ComponentProps, useRef, useState } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Toast from "./Toast";

export default { title: "Feedback/Toast", component: Toast };

const Notification = ({ children, ...props }: ComponentProps<typeof Toast>) => {
	const [shown, setShown] = useState(false);
	const sendRef = useRef<HTMLButtonElement>(null);
	const ar = props.lang === "ar";
	return (
		<Panel aria-labelledby="weekly" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Stack gap="md">
				<Heading id="weekly">{ar ? "التقرير الأسبوعي" : "Weekly report"}</Heading>
				<Cluster justify="between">
					<Text size="md" tone="muted">
						<bdi>
							sales@
							<wbr />
							forma.shop
						</bdi>
					</Text>
					<Button
						ref={sendRef}
						onClick={() => {
							setShown(true);
						}}
					>
						{ar ? "إرسال التقرير" : "Send report"}
					</Button>
				</Cluster>
			</Stack>
			<Toast {...props}>
				{shown && (
					<>
						{children}
						<IconButton
							aria-label={ar ? "إغلاق الإشعار" : "Dismiss"}
							variant="quiet"
							onClick={() => {
								setShown(false);
								sendRef.current?.focus();
							}}
						>
							<Icon>
								<path d="m6 6 12 12M18 6 6 18" />
							</Icon>
						</IconButton>
					</>
				)}
			</Toast>
		</Panel>
	);
};
export const Playground = example("Toast", { children: "Report sent" }, (props) => <Notification {...props} />);

export const Translated = {
	...Playground,
	args: { dir: "rtl", lang: "ar", children: "تم إرسال التقرير الأسبوعي إلى فريق المبيعات." },
};
