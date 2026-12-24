import * as Ui from "../../../src";
import { Bell, icon, Owner, PageHead } from "../parts";
import { go } from "../route";
import { useText } from "../text";
import { Figure, Praise } from "./Figures";
import { Latest } from "./Latest";
import { Pack } from "./Pack";
import { Best, LowStock } from "./Products";
import { Question } from "./Question";
import { Sales } from "./Sales";
import { Channels, Visitors } from "./Sources";
import { Today } from "./Today";

/** A phone shows the bell and the profile here. The sidebar has them on a wider screen. */
const Welcome = () => {
	const { say } = useText();
	return (
		<PageHead
			actions={
				<>
					<Ui.Button className="shop-desk" popoverTarget="create" startIcon={icon("plus")}>
						{say("Create", "إنشاء")}
					</Ui.Button>
					<Ui.Cluster className="shop-phone" gap="sm">
						<Bell variant="secondary" />
						<Ui.Link aria-label={say("Settings", "الإعدادات")} href="#settings" variant="quiet">
							<Owner size="xl" />
						</Ui.Link>
					</Ui.Cluster>
					<Ui.Menu aria-label={say("Create", "إنشاء")} id="create">
						<Ui.MenuItem
							onClick={() => {
								go("products/new");
							}}
						>
							{icon("package")} {say("Product", "منتج")}
						</Ui.MenuItem>
						<Ui.MenuItem
							onClick={() => {
								go("calendar/new");
							}}
						>
							{icon("cal")} {say("Event", "حدث")}
						</Ui.MenuItem>
					</Ui.Menu>
				</>
			}
		>
			<span className="shop-desk">{say("Good morning, Elena", "صباح الخير، إيلينا")}</span>
			<span className="shop-phone">{say("Hi, Elena", "أهلًا إيلينا")}</span>
		</PageHead>
	);
};

export const Home = () => (
	<Ui.Stack>
		<Welcome />
		<Ui.Bento>
			<Ui.BentoItem rows={2}>
				<Pack />
			</Ui.BentoItem>
			<Ui.BentoItem rows={2}>
				<Sales />
			</Ui.BentoItem>
			<Ui.BentoItem columns={4} rows={2}>
				<Question />
			</Ui.BentoItem>
			<Ui.BentoItem columns={4}>
				<LowStock />
			</Ui.BentoItem>
			<Ui.BentoItem columns={4} rows={2}>
				<Today />
			</Ui.BentoItem>
			<Ui.BentoItem columns={4}>
				<Best />
			</Ui.BentoItem>
			<Ui.BentoItem columns={7}>
				<Channels />
			</Ui.BentoItem>
			<Ui.BentoItem columns={5}>
				<Visitors />
			</Ui.BentoItem>
			<Ui.BentoItem columns={12}>
				<Latest />
			</Ui.BentoItem>
			<Ui.BentoItem medium="full">
				<Praise />
			</Ui.BentoItem>
			<Ui.BentoItem columns={3} narrow="half">
				<Figure kind="orders" />
			</Ui.BentoItem>
			<Ui.BentoItem columns={3} narrow="half">
				<Figure kind="value" />
			</Ui.BentoItem>
		</Ui.Bento>
	</Ui.Stack>
);
