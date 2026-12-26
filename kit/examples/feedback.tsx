// Short examples that `baui-catalog show <Name>` prints. What the page tells people.
import {
	Alert,
	Button,
	Cluster,
	Heading,
	List,
	ListItem,
	Progress,
	ProgressCircle,
	Skeleton,
	Spinner,
	Stack,
	Status,
	Text,
	VisuallyHidden,
} from "baui";
import { useRef, useState } from "react";

export const AlertExample = () => {
	const [failed, setFailed] = useState(true);
	const titleRef = useRef<HTMLHeadingElement>(null);
	return (
		<Stack>
			<Heading ref={titleRef} tabIndex={-1}>
				Payment
			</Heading>
			{failed && (
				<Alert
					actions={
						<Button
							variant="secondary"
							onClick={() => {
								setFailed(false);
								// The button goes away with the alert, so the focus moves to the heading.
								titleRef.current?.focus();
							}}
						>
							Try again
						</Button>
					}
					heading="The last payment did not go through"
					tone="warning"
				>
					Your bank turned it down on December 12. The shop stays open until December 26.
				</Alert>
			)}
			{/* The Status is there from the start, so screen readers hear the change. */}
			<Status tone="success">{failed ? "" : "Paid"}</Status>
		</Stack>
	);
};

export const ProgressExample = () => <Progress label="Uploading 12 photos" max={12} value={7} valueLabel="7 of 12" />;

export const ProgressCircleExample = () => (
	<Cluster gap="sm">
		<ProgressCircle aria-label="Shop set up" max={5} value={3} />
		<Text>3 of 5 steps done</Text>
	</Cluster>
);

export const SkeletonExample = () => (
	// The same parts and number of rows as the content, so nothing jumps when it arrives.
	<Stack aria-busy="true">
		<VisuallyHidden>Loading customers</VisuallyHidden>
		<List>
			{["first", "second", "third"].map((row) => (
				<ListItem key={row} media={<Skeleton shape="avatar" />}>
					<Skeleton shape="text" />
				</ListItem>
			))}
		</List>
	</Stack>
);

export const SpinnerExample = () => (
	<Cluster gap="sm">
		<Spinner aria-label="Checking the address" />
		<Text tone="muted">Checking the address</Text>
	</Cluster>
);

export const StatusExample = () => {
	const [saved, setSaved] = useState(false);
	return (
		<Cluster>
			<Button
				variant="primary"
				onClick={() => {
					setSaved(true);
				}}
			>
				Save changes
			</Button>
			{/* Keep the Status in the page and change its text, so screen readers hear it. */}
			<Status tone="success">{saved ? "Saved at 14:05" : ""}</Status>
		</Cluster>
	);
};
