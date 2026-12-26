import { type ComponentPropsWithRef, type ReactNode, useEffect, useId } from "react";

import IconButton from "@/components/actions/IconButton";
import Progress from "@/components/feedback/Progress";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { check, cross } from "@/shared/glyphs";

import { formatSize, review } from "./files";
import { useFiles } from "./useFiles";

interface UploadStatus {
	/** Share uploaded so far, from 0 to 1. At 1 a check replaces the bar. Leave it out to hide the bar. */
	progress?: number;
	/** Upload or server error for this file, such as "The server rejected this file." */
	error?: string;
}

type FileUploadProps = Omit<ComponentPropsWithRef<"input">, "type" | "children"> & {
	/** Drop zone text, such as "Drop receipts here or choose files". Leave it out to show the browser's own picker. */
	children?: ReactNode;
	/** Name of the list of picked files, such as "Selected receipts". */
	listLabel?: string;
	/** Name of each file's remove button, such as `Remove ${file.name}`. Leave it out to hide the buttons. */
	removeLabel?: (file: File) => string;
	/** Largest size in bytes for each file. Takes effect with sizeError. */
	maxSize?: number;
	/** Correction for a file over maxSize, such as "Choose a file under 5 MB." It also blocks submission. */
	sizeError?: (file: File) => string;
	/** Correction for a dropped file that accept excludes. It also blocks submission. */
	typeError?: (file: File) => string;
	/** Most files at once with multiple. Takes effect with countError. */
	maxFiles?: number;
	/** Correction when more than maxFiles are picked, such as "Choose up to 3 files." It also blocks submission. */
	countError?: string;
	/** Progress and upload errors for each file, from your upload code. */
	status?: (file: File) => UploadStatus | undefined;
	/** Write file sizes yourself. Defaults to short units in lang. */
	formatSize?: (bytes: number) => string;
};

interface Row {
	alert: "alert" | undefined;
	file: File;
	id: string;
	invalid: string | undefined;
	onRemove: (pressed: Element) => void;
	removeLabel: string | undefined;
	rowKey: string;
	size: string;
	state: UploadStatus | undefined;
}

// A check replaces the full bar. Screen readers still read that the upload is complete.
const bar = (id: string, done: boolean, progress: number | undefined) => {
	if (progress === undefined) {
		return undefined;
	}
	const amount = { "aria-labelledby": id, max: 1, value: progress };
	return done ? (
		<VisuallyHidden>
			<progress {...amount} />
		</VisuallyHidden>
	) : (
		<Progress {...amount} />
	);
};

const paper = "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zv5h5";

const outcome = (invalid: string | undefined, state: UploadStatus | undefined) => {
	const [error, progress] = [invalid ?? state?.error, state?.progress];
	return { done: error === undefined && progress === 1, error, progress };
};

// One picked file with its size, progress, problem and remove button.
const fileRow = ({ alert, file, id, invalid, onRemove, removeLabel, rowKey, size, state }: Row) => {
	const { done, error, progress } = outcome(invalid, state);
	return (
		<li key={rowKey} data-done={done || undefined} data-invalid={error === undefined ? undefined : true}>
			<Icon>
				<path d={done ? check : paper} />
			</Icon>
			<div>
				<span id={id}>{file.name}</span>
				<small>{size}</small>
				{bar(id, done, progress)}
				{error !== undefined && (
					<small className="baui-upload-error" id={`${id}-error`} role={alert}>
						{error}
					</small>
				)}
			</div>
			{removeLabel !== undefined && (
				<IconButton
					aria-label={removeLabel}
					variant="quiet"
					onClick={({ currentTarget }) => {
						onRemove(currentTarget);
					}}
				>
					<Icon>
						<path d={cross} />
					</Icon>
				</IconButton>
			)}
		</li>
	);
};

interface List {
	files: File[];
	format: ((bytes: number) => string) | undefined;
	id: string;
	lang: string | undefined;
	listLabel: string | undefined;
	problems: (string | undefined)[];
	remove: (index: number, pressed: Element) => void;
	removeLabel: ((file: File) => string) | undefined;
	status: ((file: File) => UploadStatus | undefined) | undefined;
}

// Announce the first problem and every upload error. The input lists all problems in its description.
const fileList = ({ files, format, id, lang, listLabel, problems, remove, removeLabel, status }: List) => {
	const size = format ?? ((bytes: number) => formatSize(bytes, lang));
	const first = problems.findIndex((entry) => entry !== undefined);
	// Keep each row's key when another file is removed, even for identical files.
	const seen = new Map<string, number>();
	return (
		<ul aria-label={listLabel}>
			{files.map((file, index) => {
				const base = `${file.name}:${String(file.size)}:${String(file.lastModified)}`;
				const copy = seen.get(base) ?? 0;
				seen.set(base, copy + 1);
				return fileRow({
					alert: problems[index] === undefined || index === first ? "alert" : undefined,
					file,
					id: `${id}-${String(index)}`,
					invalid: problems[index],
					onRemove: (pressed) => {
						remove(index, pressed);
					},
					removeLabel: removeLabel?.(file),
					rowKey: `${base}:${String(copy)}`,
					size: size(file.size),
					state: status?.(file),
				});
			})}
		</ul>
	);
};

// The caller's description, the hint, the count and each file's problem, in reading order.
const describe = (id: string, before: (string | undefined)[], problems: (string | undefined)[]) =>
	[...before, ...problems.map((entry, index) => (entry === undefined ? "" : `${id}-${String(index)}-error`))]
		.filter(Boolean)
		.join(" ") || undefined;

const hintBox = (id: string, children: ReactNode) => (
	<div className="baui-upload-hint" id={id}>
		<Icon>
			<path d="M12 15V4m-4 4 4-4 4 4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
		</Icon>
		{children}
	</div>
);

/**
 * Pick or drop files. Name it with Field or aria-label, add children for drop zone text and set limits to check.
 * Each pick replaces the list, as in the browser. Clear value in onChange or reset the form to empty it.
 *
 * @use Pictures or documents people add, by choosing or by dropping them.
 * @instead Input for a link to a file that is online already.
 * @avoid Naming the allowed types and sizes only after a file was refused.
 */
const FileUpload = ({
	children,
	countError,
	formatSize: format,
	listLabel,
	maxFiles,
	maxSize,
	ref,
	removeLabel,
	sizeError,
	status,
	typeError,
	...props
}: FileUploadProps) => {
	const id = useId();
	// The hook runs the caller's change and drag handlers along with its own.
	const { attach, drag, dragging, files, inputRef, locale, read, remove } = useFiles(ref, props);
	const limits = { accept: props.accept, countError, maxFiles, maxSize, sizeError, typeError };
	const { count, invalid, message, problems } = review(files, limits);
	useEffect(() => {
		inputRef.current?.setCustomValidity(message);
	}, [inputRef, message]);
	const hint = children === undefined ? undefined : `${id}-hint`;
	const countId = count === undefined ? undefined : `${id}-count`;
	return (
		<div className="baui-upload" data-dragging={dragging} dir={props.dir} lang={props.lang}>
			<Input
				{...props}
				{...drag}
				ref={attach}
				aria-describedby={describe(id, [props["aria-describedby"], hint, countId], problems)}
				aria-invalid={props["aria-invalid"] ?? invalid}
				type="file"
				onChange={read}
			/>
			{hint !== undefined && hintBox(hint, children)}
			{countId !== undefined && (
				<small id={countId} role="alert">
					{count}
				</small>
			)}
			{files.length > 0 &&
				fileList({
					files,
					format,
					id,
					lang: props.lang ?? locale,
					listLabel,
					problems,
					remove,
					removeLabel,
					status,
				})}
		</div>
	);
};

export default FileUpload;
