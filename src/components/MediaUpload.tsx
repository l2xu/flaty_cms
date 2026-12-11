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
import { api, errorMessage } from "@/lib/api";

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

				const uploaded = await api<UploadedFileData>("media-upload", { form: formData });
				onUploadComplete?.(uploaded);
				toast.success(`${file.name} hochgeladen`);
			}

			// Clear files after successful upload
			setFiles([]);
			setDialogOpen(false);
		} catch (error) {
			const message = errorMessage(error, "Upload fehlgeschlagen");
			toast.error(message);
			onUploadError?.(message);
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
						<DialogTitle>Dateien hochladen</DialogTitle>
						<DialogDescription>
							Bilder oder Dokumente in die Mediathek hochladen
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
							type="button"
							onClick={handleUpload}
							disabled={uploading}
							className="mt-4 w-full"
						>
							{uploading ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Wird hochgeladen…
								</>
							) : (
								`${files.length} ${files.length === 1 ? "Datei" : "Dateien"} hochladen`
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
							Wird hochgeladen…
						</>
					) : (
						`${files.length} ${files.length === 1 ? "Datei" : "Dateien"} hochladen`
					)}
				</Button>
			)}
		</div>
	);
}
