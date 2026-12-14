import { example, translated } from "@stories/example";

import FileUpload from "./FileUpload";

export default { title: "Forms/FileUpload", component: FileUpload };

export const Playground = example(
	"FileUpload",
	{
		"aria-label": "Upload receipts",
		accept: "image/*,.pdf",
		multiple: true,
		disabled: false,
	},
	(props) => <FileUpload {...props} value={undefined} />,
	{ value: { control: false, description: "Choose a file in the preview. The browser sets its value." } },
);

export const Translated = translated(Playground, { "aria-label": "تحميل إيصالات الشراء" });
