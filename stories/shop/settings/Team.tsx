import * as Ui from "../../../src";
import { team } from "../data/team";
import { Card } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Team = () => {
	const { of, say, when } = useText();
	return (
		<Card
			action={
				<Ui.CopyButton
					copiedLabel={say("Link copied", "نُسخ الرابط")}
					failedLabel={say("Not copied", "لم يُنسخ")}
					value="https://forma.example/join/studio"
					variant="quiet"
				>
					{say("Invite by link", "دعوة برابط")}
				</Ui.CopyButton>
			}
			id="team"
			title={say("Team", "الفريق")}
		>
			<Ui.List variant="divided">
				{team.map(({ email, id, name, portrait, role, seen }) => (
					<Ui.ListItem
						key={id}
						description={email}
						media={
							<Ui.Avatar
								alt=""
								name={of(name)}
								size="lg"
								{...(portrait !== undefined && { src: portrait })}
							/>
						}
						meta={say(`Last here: ${when(seen)}`, `آخر زيارة: ${when(seen)}`)}
						title={of(name)}
						trailing={<Ui.Tag>{of(role)}</Ui.Tag>}
					/>
				))}
			</Ui.List>
		</Card>
	);
};

export const Subscription = () => {
	const { count, date, money, price, say } = useText();
	const { catalog } = useShop();
	return (
		<Ui.Panel aria-labelledby="subscription-title" tone="lavender">
			<Ui.Stack>
				<Ui.Heading id="subscription-title">{say("Your plan: Studio", "خطتك: استوديو")}</Ui.Heading>
				<Ui.Text>
					{say(
						`${money(29)} a month, next payment on 1 January.`,
						`${money(29)} شهريًا، الدفعة التالية في ١ يناير.`,
					)}
				</Ui.Text>
				<Ui.Meter
					label={say("Products", "المنتجات")}
					max={50}
					value={catalog.length}
					valueLabel={say(
						`${count(catalog.length)} of ${count(50)}`,
						`${count(catalog.length)} من ${count(50)}`,
					)}
				/>
				<Ui.Meter
					label={say("People in the team", "أعضاء الفريق")}
					max={5}
					value={team.length}
					valueLabel={say(`${count(team.length)} of ${count(5)}`, `${count(team.length)} من ${count(5)}`)}
				/>
				<Ui.DescriptionList align="end">
					{[-13, -43, -74].map((day) => (
						<div key={day}>
							<dt>{say(`Paid on ${date(day)}`, `دُفع في ${date(day)}`)}</dt>
							<dd>{price(29)}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Stack>
		</Ui.Panel>
	);
};
