"use client";

import { useState, useEffect } from "react";
import type { MediaFile } from "@/types/media";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { MediaLibrary } from "./MediaLibrary";
import { MediaUpload } from "./MediaUpload";
import { Button } from "./ui/button";
import { Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface MediaSelectorProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSelect: (file: MediaFile) => void;
	filter?: "images" | "all";
}

export function MediaSelector({
	open,
	onOpenChange,
	onSelect,
	filter = "all",
}: MediaSelectorProps) {
	const [files, setFiles] = useState<MediaFile[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	// Load media files when dialog opens
	useEffect(() => {
		if (open) {
			loadFiles();
		}
	}, [open]);

	const loadFiles = async () => {
		try {
			setIsLoading(true);
			const response = await fetch("/api/media");
			if (!response.ok) {
				throw new Error("Failed to fetch files");
			}
			const data = await response.json();
			let mediaFiles = data.data.files;

			// Apply filter
			if (filter === "images") {
				mediaFiles = mediaFiles.filter((f: MediaFile) => f.isImage);
			}

			setFiles(mediaFiles);
		} catch (error) {
			console.error("Error loading files:", error);
			toast.error("Failed to load media files");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSelect = (file: MediaFile) => {
		onSelect(file);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
				<DialogHeader>
					<DialogTitle>Select from Media Library</DialogTitle>
					<DialogDescription>
						Choose a file from your media library or upload a new one
					</DialogDescription>
				</DialogHeader>

				{/* Upload Button */}
				<div className="flex justify-end">
					<MediaUpload
						onUploadComplete={(file) => {
							loadFiles();
							toast.success("File uploaded successfully");
						}}
					>
						<Button variant="outline" size="sm">
							<Upload className="h-4 w-4 mr-2" />
							Upload New File
						</Button>
					</MediaUpload>
				</div>

				{/* Media Library */}
				<div className="flex-1 overflow-y-auto">
					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
						</div>
					) : (
						<MediaSelectorGrid files={files} onSelect={handleSelect} />
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}

// Simplified grid for file selection
function MediaSelectorGrid({
	files,
	onSelect,
}: {
	files: MediaFile[];
	onSelect: (file: MediaFile) => void;
}) {
	if (files.length === 0) {
		return (
			<div className="text-center py-12">
				<p className="text-muted-foreground">No files found</p>
			</div>
		);
	}

	return (
		<div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
			{files.map((file) => (
				<button
					key={file.filename}
					onClick={() => onSelect(file)}
					className="group relative border rounded-lg overflow-hidden bg-card hover:shadow-lg transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary"
				>
					<div className="aspect-square bg-muted flex items-center justify-center">
						{file.isImage ? (
							<img
								src={file.url}
								alt={file.filename}
								className="w-full h-full object-cover"
							/>
						) : (
							<div className="text-xs text-center p-2 break-all">
								{file.filename.replace(/^\d+-/, "")}
							</div>
						)}
					</div>
				</button>
			))}
		</div>
	);
}
