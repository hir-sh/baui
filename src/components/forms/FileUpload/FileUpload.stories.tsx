import { choice, example, translated } from "@stories/example";

import Field from "@/components/forms/Field";

import FileUpload from "./FileUpload";

export default { title: "Forms/FileUpload", component: FileUpload };

const megabyte = 1_000_000;

const samples = [
	new File([new Uint8Array(240_000)], "receipt-march.pdf", { type: "application/pdf" }),
	new File([new Uint8Array(1_200_000)], "receipt-april.pdf", { type: "application/pdf" }),
	new File([new Uint8Array(7_200_000)], "scan-may.tiff", { type: "image/tiff" }),
];

const uploads = new Map([
	["receipt-march.pdf", { progress: 1 }],
	["receipt-april.pdf", { progress: 0.45 }],
]);

const removeName = (file: File) => `Remove ${file.name}`;
const overSize = (file: File) => `${file.name} is over 5 MB. Compress it or choose another file.`;
const wrongType = (file: File) => `${file.name} is not a PDF or an image.`;
const uploadStatus = (file: File) => uploads.get(file.name);
const inBytes = (size: number) => `${size.toString()} B`;

// Browsers fill a file input only through DataTransfer. Pick the samples once for the preview.
const pickSamples = (box: HTMLDivElement | null) => {
	const input = box?.querySelector("input");
	if (!input || input.files?.length !== 0) {
		return;
	}
	const transfer = new DataTransfer();
	for (const file of samples) {
		transfer.items.add(file);
	}
	input.files = transfer.files;
	input.dispatchEvent(new Event("change", { bubbles: true }));
};

export const Playground = example(
	"FileUpload",
	{
		accept: "image/*,.pdf",
		children: (
			<>
				Drop receipts here or choose files
				<small>PDF or images, up to 5 MB each</small>
			</>
		),
		countError: "Choose up to 5 receipts.",
		disabled: false,
		listLabel: "Selected receipts",
		maxFiles: 5,
		maxSize: 5 * megabyte,
		multiple: true,
		removeLabel: removeName,
		sizeError: overSize,
		status: uploadStatus,
		typeError: wrongType,
	},
	({ id, ...props }) => (
		<div ref={pickSamples}>
			<Field
				label={props.lang === "ar" ? "الإيصالات" : "Receipts"}
				{...(id === undefined ? {} : { controlId: id })}
			>
				{(control) => <FileUpload {...control} {...props} value={undefined} />}
			</Field>
		</div>
	),
	{
		formatSize: {
			control: "select",
			options: ["Short units", "Bytes"],
			mapping: { "Short units": undefined, Bytes: inBytes },
		},
		removeLabel: choice("Remove name", removeName),
		sizeError: choice("Over 5 MB", overSize),
		status: choice("Uploading", uploadStatus),
		typeError: choice("Not a PDF or an image", wrongType),
		value: { control: false, description: "Choose a file in the preview. The browser sets its value." },
	},
);

export const Translated = translated(Playground, {
	children: (
		<>
			أفلت الإيصالات هنا أو اختر ملفات
			<small>ملفات PDF أو صور، حتى 5 ميغابايت لكل ملف</small>
		</>
	),
	countError: "اختر 5 إيصالات على الأكثر.",
	listLabel: "الإيصالات المختارة",
	removeLabel: (file) => `إزالة ${file.name}`,
	sizeError: (file) => `حجم ${file.name} أكبر من 5 ميغابايت. اضغط الملف أو اختر ملفًا آخر.`,
	typeError: (file) => `${file.name} ليس ملف PDF أو صورة.`,
});
