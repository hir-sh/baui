import * as Ui from "../../../src";
import { countries } from "../data/customers";
import { picture } from "../data/products";
import { average, soldPieces } from "../data/stats";
import { conversations } from "../data/story";
import { Card, Portrait } from "../parts";
import { useText } from "../text";
import { Bought } from "./Bought";
import { Months } from "./Months";
import { Notes } from "./Notes";
import type { Person } from "./person";

interface ProfileProps {
	/** Where a customer stands alone, the name is the title of the page. */
	level: 1 | 2;
	person: Person;
}

const Head = ({ level, person }: ProfileProps) => {
	const { date, of, say } = useText();
	const first = person.orders.at(-1)?.day ?? 0;
	const talk = conversations.find(({ customer }) => customer === person.id);
	return (
		<Ui.Cluster className="shop-head" justify="between">
			<Ui.Cluster>
				<Portrait customer={person} size="xl" />
				<div>
					<Ui.Heading level={level} size={1}>
						{of(person.name)}
					</Ui.Heading>
					<Ui.Text tone="muted">{say(`Customer since ${date(first)}`, `عميل منذ ${date(first)}`)}</Ui.Text>
				</div>
			</Ui.Cluster>
			<Ui.ActionBar>
				{talk ? (
					<Ui.Link href={`#inbox/${talk.id}`} variant="primary">
						{say("Write a message", "اكتب رسالة")}
					</Ui.Link>
				) : (
					<Ui.Link href={`mailto:${person.email}`} variant="primary">
						{say("Write an email", "اكتب بريدًا")}
					</Ui.Link>
				)}
			</Ui.ActionBar>
		</Ui.Cluster>
	);
};

const Contact = ({ person }: { person: Person }) => {
	const { count, join, of, say } = useText();
	return (
		<Card id="contact" title={say("Contact", "التواصل")}>
			<Ui.DescriptionList>
				<div>
					<dt>{say("Email", "البريد")}</dt>
					<dd>
						<Ui.Link href={`mailto:${person.email}`}>{person.email}</Ui.Link>
					</dd>
				</div>
				<div>
					<dt>{say("Address", "العنوان")}</dt>
					<dd>{join(...[person.street, person.city, countries[person.country]].map(of))}</dd>
				</div>
				<div>
					<dt>{say("Customer number", "رقم العميل")}</dt>
					<dd>{count(person.id + 1)}</dd>
				</div>
			</Ui.DescriptionList>
		</Card>
	);
};

export const Profile = ({ level, person }: ProfileProps) => {
	const { money, of, plural, say } = useText();
	const [favorite] = soldPieces(person.orders);
	return (
		<Ui.Stack>
			<Head level={level} person={person} />
			<Ui.Bento>
				<Ui.BentoItem columns={4} narrow="half">
					<Ui.Metric label={say("Spent", "الإنفاق")} tone="lavender" value={money(person.value)} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4} narrow="half">
					<Ui.Metric
						label={say("Average order", "متوسط الطلب")}
						tone="blue"
						value={money(average(person.orders))}
					/>
				</Ui.BentoItem>
				<Ui.BentoItem columns={4} medium="full">
					{favorite && (
						<Ui.Tile
							description={plural(
								favorite[1],
								{ one: "# piece bought", other: "# pieces bought" },
								{
									one: "قطعة مشتراة",
									two: "قطعتان مشتراتان",
									few: "# قطع مشتراة",
									other: "# قطعة مشتراة",
								},
							)}
							href={`#products/${favorite[0].id}`}
							image={picture(favorite[0].id)}
							title={of(favorite[0].name)}
							tone={favorite[0].tone}
						/>
					)}
				</Ui.BentoItem>
				<Ui.BentoItem columns={7}>
					<Months person={person} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={5}>
					<Notes key={person.id} person={person} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Bought person={person} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Contact person={person} />
				</Ui.BentoItem>
			</Ui.Bento>
		</Ui.Stack>
	);
};
