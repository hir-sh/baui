import * as Ui from "../../../src";
import { channels, type Order } from "../data/order";
import { byChannel, funnel, revenue, spans } from "../data/stats";
import { Card } from "../parts";
import { useText } from "../text";

/** How much each channel brings in. */
export const ChannelRing = ({ list, title }: { list: readonly Order[]; title: string }) => {
	const { locale, money, of } = useText();
	return (
		<Ui.Breakdown
			aria-labelledby={title}
			formatValue={money}
			items={byChannel(list).map(([channel, value]) => ({ label: of(channels[channel]), value }))}
			lang={locale}
			total={money(revenue(list))}
			variant="ring"
		/>
	);
};

export const Channels = () => {
	const { say } = useText();
	return (
		<Card id="channels" title={say("Where buyers come from", "من أين يأتي المشترون")}>
			<ChannelRing list={spans("month").now} title="channels-title" />
		</Card>
	);
};

export const Visitors = () => {
	const { count, locale, percent, say } = useText();
	const steps = funnel(spans("month").now);
	const names = [
		say("Visited the shop", "زاروا المتجر"),
		say("Looked at a product", "شاهدوا منتجًا"),
		say("Put it in the basket", "أضافوه إلى السلة"),
		say("Went to the checkout", "وصلوا إلى الدفع"),
		say("Bought it", "اشتروا"),
	];
	return (
		<Card id="visitors" title={say("From visitors to buyers", "من زائر إلى مشترٍ")}>
			<Ui.Stack>
				<Ui.Breakdown
					aria-labelledby="visitors-title"
					formatValue={count}
					items={steps.map((value, index) => ({ label: names[index] ?? "", value }))}
					lang={locale}
					variant="ranked"
				/>
				<Ui.Text size="md" tone="muted">
					{say(
						`${percent((steps.at(-1) ?? 0) / (steps[0] ?? 1))} of the visitors buy something.`,
						`${percent((steps.at(-1) ?? 0) / (steps[0] ?? 1))} من الزوار يشترون شيئًا.`,
					)}
				</Ui.Text>
			</Ui.Stack>
		</Card>
	);
};
