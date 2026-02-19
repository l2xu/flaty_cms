"use client";

import { useState, useCallback } from "react";
import { MediaDropzone } from "./MediaDropzone";
import { Button } from "./ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "./ui/dialog";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export interface UploadedFileData {
	filename: string;
	url: string;
	size: number;
	type: string;
}

export interface MediaUploadProps {
	onUploadComplete?: (file: UploadedFileData) => void;
	onUploadError?: (error: string) => void;
	maxFiles?: number;
	className?: string;
	autoUpload?: boolean;
	showUploadButton?: boolean;
	children?: React.ReactNode;
}

export function MediaUpload({
	onUploadComplete,
	onUploadError,
	maxFiles = 1,
	className,
	autoUpload = false,
	showUploadButton = true,
	children,
}: MediaUploadProps) {
	const [files, setFiles] = useState<File[]>([]);
	const [uploading, setUploading] = useState(false);
	const [dialogOpen, setDialogOpen] = useState(false);

	const handleDrop = useCallback(
		async (acceptedFiles: File[]) => {
			setFiles(acceptedFiles);

			// Auto-upload if enabled
			if (autoUpload && acceptedFiles.length > 0) {
				await uploadFiles(acceptedFiles);
			}
		},
		[autoUpload],
	);

	const uploadFiles = async (filesToUpload: File[]) => {
		setUploading(true);

		try {
			// Upload each file
			for (const file of filesToUpload) {
				const formData = new FormData();
				formData.append("file", file);

				const response = await fetch("/api/media/upload", {
					method: "POST",
					body: formData,
				});

				const result = await response.json();

				if (!response.ok) {
					throw new Error(result.error || "Upload failed");
				}

				// Success callback
				if (onUploadComplete && result.data) {
					onUploadComplete(result.data);
				}

				toast.success(`${file.name} uploaded successfully`);
			}

			// Clear files after successful upload
			setFiles([]);
			setDialogOpen(false);
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Upload failed";
			toast.error(errorMessage);

			if (onUploadError) {
				onUploadError(errorMessage);
			}
		} finally {
			setUploading(false);
		}
	};

	const handleUpload = async () => {
		if (files.length === 0) return;
		await uploadFiles(files);
	};

	const handleRemoveFile = (index: number) => {
		setFiles((prev) => prev.filter((_, i) => i !== index));
	};

	// If children are provided, render as dialog trigger
	if (children) {
		return (
			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogTrigger asChild>{children}</DialogTrigger>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Upload Files</DialogTitle>
						<DialogDescription>
							Upload images or documents to your media library
						</DialogDescription>
					</DialogHeader>
					<MediaDropzone
						onDrop={handleDrop}
						maxFiles={maxFiles}
						disabled={uploading}
						showPreview={!autoUpload}
						files={files}
						onRemoveFile={handleRemoveFile}
					/>
					{showUploadButton && !autoUpload && files.length > 0 && (
						<Button
							onClick={handleUpload}
							disabled={uploading}
							className="mt-4 w-full"
						>
							{uploading ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Uploading...
								</>
							) : (
								`Upload ${files.length} ${files.length === 1 ? "file" : "files"}`
							)}
						</Button>
					)}
				</DialogContent>
			</Dialog>
		);
	}

	// Default inline rendering
	return (
		<div className={className}>
			<MediaDropzone
				onDrop={handleDrop}
				maxFiles={maxFiles}
				disabled={uploading}
				showPreview={!autoUpload}
				files={files}
				onRemoveFile={handleRemoveFile}
			/>

			{showUploadButton && !autoUpload && files.length > 0 && (
				<Button
					onClick={handleUpload}
					disabled={uploading}
					className="mt-4 w-full"
				>
					{uploading ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							Uploading...
						</>
					) : (
						`Upload ${files.length} ${files.length === 1 ? "file" : "files"}`
					)}
				</Button>
			)}
		</div>
	);
}
