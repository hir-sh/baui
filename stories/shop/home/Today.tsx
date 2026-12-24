import * as Ui from "../../../src";
import { usePlans } from "../calendar/plans";
import { Card } from "../parts";
import { useText } from "../text";

export const Today = () => {
	const { of, say, time } = useText();
	const plans = usePlans(0).filter(({ from }) => from !== undefined);
	return (
		<Card
			action={
				<Ui.Link href="#calendar" variant="quiet">
					{say("Calendar", "التقويم")}
				</Ui.Link>
			}
			id="today"
			title={say("Today", "اليوم")}
		>
			<Ui.List variant="divided">
				{plans.map(({ from = 0, id, place, title }) => (
					<Ui.ListItem
						key={id}
						description={place && of(place)}
						media={<time className="shop-time">{time(from)}</time>}
						title={of(title)}
					/>
				))}
			</Ui.List>
		</Card>
	);
};
