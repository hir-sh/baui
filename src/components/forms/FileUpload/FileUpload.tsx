import type { ComponentPropsWithRef, ReactElement } from "react";

import Input from "@/components/forms/Input";

/** Drop files on the input or use the browser picker. Add instructions with Field. */
const FileUpload = (props: Omit<ComponentPropsWithRef<"input">, "type">): ReactElement => (
	<Input {...props} type="file" />
);

export default FileUpload;
