import * as Ui from "../../../src";
import { PageHead } from "../parts";
import { useText } from "../text";
import { Hours } from "./Hours";
import { Notices } from "./Notices";
import { Profile } from "./Profile";
import { Shipping } from "./Shipping";
import { Subscription, Team } from "./Team";
import { Website } from "./Website";

export const Settings = () => {
	const { say } = useText();
	return (
		<Ui.Stack>
			<PageHead>{say("Settings", "الإعدادات")}</PageHead>
			<Ui.Bento>
				<Ui.BentoItem columns={7}>
					<Profile />
				</Ui.BentoItem>
				<Ui.BentoItem columns={5}>
					<Notices />
				</Ui.BentoItem>
				<Ui.BentoItem columns={7}>
					<Hours />
				</Ui.BentoItem>
				<Ui.BentoItem columns={5}>
					<Team />
				</Ui.BentoItem>
				<Ui.BentoItem columns={7}>
					<Shipping />
				</Ui.BentoItem>
				<Ui.BentoItem columns={5}>
					<Subscription />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Website />
				</Ui.BentoItem>
			</Ui.Bento>
		</Ui.Stack>
	);
};
