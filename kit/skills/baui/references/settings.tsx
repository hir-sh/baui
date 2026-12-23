// Settings: one page title, a few panels of related fields, one filled action per form.
import {
	Button,
	Cluster,
	createToasts,
	Dashboard,
	Field,
	FileUpload,
	Grid,
	Heading,
	Input,
	Panel,
	PanelHeader,
	Select,
	Shell,
	Stack,
	Status,
	Switch,
	Text,
	Textarea,
	Theme,
	Toast,
} from "baui";
import { useState } from "react";

// One store for the whole app. Keep it in its own module, so code outside React can show messages too.
const toasts = createToasts();

const notices = [
	{ name: "orders", label: "Order updates", on: true },
	{ name: "report", label: "Weekly report", on: true },
	{ name: "news", label: "Product news", on: false },
];

const RegionFields = () => (
	<Grid>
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
	</Grid>
);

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
				<Grid>
					<Field label="Full name">
						{(props) => <Input {...props} defaultValue="Maya Bennett" name="name" />}
					</Field>
					<Field label="Email">
						{(props) => (
							<Input {...props} defaultValue="maya@northwind.example" name="email" type="email" />
						)}
					</Field>
				</Grid>
				<Field help="Shown on invoices and order emails." label="Short bio">
					{(props) => <Textarea {...props} defaultValue="Owner of Northwind Goods." name="bio" rows={3} />}
				</Field>
				<Field help="PNG or JPEG, up to 2 MB." label="Profile photo">
					{(props) => <FileUpload {...props} accept="image/png,image/jpeg" name="photo" />}
				</Field>
				<RegionFields />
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

const Notifications = () => {
	const [message, setMessage] = useState("");
	return (
		<Panel aria-labelledby="notices-title">
			<PanelHeader>
				<Heading id="notices-title">Notifications</Heading>
			</PanelHeader>
			<Stack>
				<Text tone="muted">Changes apply immediately.</Text>
				{notices.map(({ label, name, on }) => (
					<Switch
						key={name}
						defaultChecked={on}
						label={label}
						name={name}
						onChange={(event) => {
							setMessage(`${label} turned ${event.currentTarget.checked ? "on" : "off"}.`);
						}}
					/>
				))}
				<Status tone="success">{message}</Status>
			</Stack>
		</Panel>
	);
};

export const Settings = () => (
	<Theme className="app" lang="en">
		<Shell>
			<main>
				<Stack>
					<Heading level={1}>Account settings</Heading>
					<Dashboard>
						<Profile />
						<Notifications />
					</Dashboard>
				</Stack>
				<Toast dismissLabel="Dismiss" toasts={toasts} />
			</main>
		</Shell>
	</Theme>
);
