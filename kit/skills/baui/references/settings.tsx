// Needs the frame recipe beside it. Settings: one panel per topic. What people type is saved with one button, a switch applies at once and says so.
import {
	Avatar,
	Button,
	Cluster,
	createToasts,
	Field,
	FieldGroup,
	FileUpload,
	Grid,
	Heading,
	Input,
	Panel,
	PanelHeader,
	Select,
	Stack,
	Switch,
	Text,
	Textarea,
	Toast,
} from "baui";

import { Frame } from "./frame";

// One store for the whole app. Keep it in its own module, so code outside React can show messages too.
const toasts = createToasts();

const notices = [
	{ name: "orders", label: "New orders", text: "As soon as somebody buys", on: true },
	{ name: "report", label: "Weekly report", text: "Every Monday at 8:00", on: true },
	{ name: "news", label: "Product news", text: "About once a month", on: false },
];

const Profile = () => (
	<Panel aria-labelledby="profile-title">
		<PanelHeader>
			<Heading id="profile-title">Profile</Heading>
		</PanelHeader>
		<form
			onSubmit={(event) => {
				event.preventDefault();
				toasts.show("Profile saved.", { tone: "success" });
			}}
		>
			<Stack gap="lg">
				<Cluster>
					<Avatar alt="" name="Maya Lindt" size="xl" tone="peach" />
					<Field help="PNG or JPEG, up to 2 MB." label="Your photo">
						{(props) => <FileUpload {...props} accept="image/png,image/jpeg" name="photo" />}
					</Field>
				</Cluster>
				<Grid minColumnWidth="sm">
					<Field label="Full name">
						{(props) => <Input {...props} autoComplete="name" defaultValue="Maya Lindt" name="name" />}
					</Field>
					<Field label="Email">
						{(props) => (
							<Input
								{...props}
								autoComplete="email"
								defaultValue="maya@fernway.example"
								name="email"
								type="email"
							/>
						)}
					</Field>
				</Grid>
				<Field help="Customers read it under your answers." label="About you">
					{(props) => (
						<Textarea {...props} defaultValue="Grows and sells plants since 2019." name="about" rows={3} />
					)}
				</Field>
				<Cluster justify="end">
					<Button type="reset" variant="secondary">
						Reset
					</Button>
					<Button type="submit" variant="primary">
						Save changes
					</Button>
				</Cluster>
			</Stack>
		</form>
	</Panel>
);

const Notices = () => (
	<Panel aria-labelledby="notices-title">
		<PanelHeader>
			<Heading id="notices-title">Notifications</Heading>
		</PanelHeader>
		<FieldGroup help="They go to maya@fernway.example." label="Emails to you">
			{notices.map(({ label, name, on, text }) => (
				<Switch
					key={name}
					defaultChecked={on}
					description={text}
					label={label}
					name={name}
					onChange={({ currentTarget }) => {
						toasts.show(`${label} turned ${currentTarget.checked ? "on" : "off"}.`);
					}}
				/>
			))}
		</FieldGroup>
	</Panel>
);

const Region = () => (
	<Panel aria-labelledby="region-title">
		<PanelHeader>
			<Heading id="region-title">Language and time</Heading>
		</PanelHeader>
		<Stack gap="lg">
			<Field label="Language">
				{(props) => (
					<Select {...props} defaultValue="en" name="language">
						<option value="en">English</option>
						<option value="de">Deutsch</option>
						<option value="fr">Français</option>
					</Select>
				)}
			</Field>
			<Field label="Time zone">
				{(props) => (
					<Select {...props} defaultValue="Europe/Berlin" name="zone">
						<option value="Europe/London">London (UTC+0)</option>
						<option value="Europe/Berlin">Berlin (UTC+1)</option>
						<option value="America/New_York">New York (UTC−5)</option>
					</Select>
				)}
			</Field>
		</Stack>
	</Panel>
);

export const Settings = () => (
	<Frame page="settings">
		<Stack>
			<Stack gap="xs">
				<Heading level={1}>Settings</Heading>
				<Text tone="muted">For your own account</Text>
			</Stack>
			<Profile />
			<Grid minColumnWidth="lg">
				<Notices />
				<Region />
			</Grid>
		</Stack>
		<Toast dismissLabel="Dismiss" toasts={toasts} />
	</Frame>
);
