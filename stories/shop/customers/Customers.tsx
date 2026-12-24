import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { customers } from "../data/stats";
import { useRoom, useRoute } from "../route";
import { useText } from "../text";
import { People } from "./People";
import { Profile } from "./Profile";

export const Customers = () => {
	const { say } = useText();
	const { id } = useRoute();
	const beside = useRoom("split");
	const person =
		customers.find((item) => String(item.id) === id) ?? customers.find((item) => item.id === customerOf(0).id);
	return (
		<Ui.SplitLayout
			back={{ children: say("Customers", "العملاء"), href: "#customers" }}
			list={<People current={id !== undefined || beside ? person?.id : undefined} />}
			open={id !== undefined}
		>
			{person && <Profile level={beside ? 2 : 1} person={person} />}
		</Ui.SplitLayout>
	);
};
