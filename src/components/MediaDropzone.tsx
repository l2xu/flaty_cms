"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, File, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MediaDropzoneProps {
	onDrop: (acceptedFiles: File[]) => void;
	accept?: Record<string, string[]>;
	maxSize?: number;
	maxFiles?: number;
	disabled?: boolean;
	className?: string;
	showPreview?: boolean;
	files?: File[];
	onRemoveFile?: (index: number) => void;
}

export function MediaDropzone({
	onDrop,
	accept = {
		"image/jpeg": [".jpg", ".jpeg"],
		"image/png": [".png"],
		"image/webp": [".webp"],
		"image/gif": [".gif"],
		"image/svg+xml": [".svg"],
		"application/pdf": [".pdf"],
	},
	maxSize = 10 * 1024 * 1024, // 10MB
	maxFiles = 1,
	disabled = false,
	className,
	showPreview = true,
	files = [],
	onRemoveFile,
}: MediaDropzoneProps) {
	const handleDrop = useCallback(
		(acceptedFiles: File[]) => {
			onDrop(acceptedFiles);
		},
		[onDrop],
	);

	const {
		getRootProps,
		getInputProps,
		isDragActive,
		isDragReject,
		fileRejections,
	} = useDropzone({
		onDrop: handleDrop,
		accept,
		maxSize,
		maxFiles,
		disabled,
		multiple: maxFiles > 1,
	});

	return (
		<div className={cn("space-y-4", className)}>
			<div
				{...getRootProps()}
				className={cn(
					"border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
					"hover:border-primary/50 hover:bg-accent/50",
					isDragActive && "border-primary bg-accent",
					isDragReject && "border-destructive bg-destructive/10",
					disabled && "opacity-50 cursor-not-allowed",
				)}
			>
				<input {...getInputProps()} />

				<div className="flex flex-col items-center gap-2">
					<Upload className="h-10 w-10 text-muted-foreground" />

					{isDragActive ? (
						<p className="text-sm font-medium">Drop files here...</p>
					) : (
						<>
							<p className="text-sm font-medium">
								Drag & drop files here, or click to browse
							</p>
							<p className="text-xs text-muted-foreground">
								Supported: JPG, PNG, WebP, GIF, SVG, PDF (max{" "}
								{maxSize / 1024 / 1024}MB)
							</p>
						</>
					)}
				</div>
			</div>

			{/* File Rejections */}
			{fileRejections.length > 0 && (
				<div className="rounded-lg bg-destructive/10 p-4">
					<p className="text-sm font-medium text-destructive mb-2">
						Upload errors:
					</p>
					<ul className="text-sm text-destructive/90 space-y-1">
						{fileRejections.map(({ file, errors }) => (
							<li key={file.name}>
								{file.name}: {errors.map((e) => e.message).join(", ")}
							</li>
						))}
					</ul>
				</div>
			)}

			{/* File Preview */}
			{showPreview && files.length > 0 && (
				<div className="space-y-2">
					<p className="text-sm font-medium">Selected files:</p>
					<div className="space-y-2">
						{files.map((file, index) => (
							<div
								key={index}
								className="flex items-center gap-3 p-3 rounded-lg border bg-card"
							>
								<File className="h-5 w-5 text-muted-foreground shrink-0" />
								<div className="flex-1 min-w-0">
									<p className="text-sm font-medium truncate">{file.name}</p>
									<p className="text-xs text-muted-foreground">
										{(file.size / 1024).toFixed(2)} KB
									</p>
								</div>
								{onRemoveFile && (
									<button
										type="button"
										onClick={() => onRemoveFile(index)}
										className="p-1 hover:bg-accent rounded-md transition-colors"
									>
										<X className="h-4 w-4 text-muted-foreground" />
									</button>
								)}
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
