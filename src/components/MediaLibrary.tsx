"use client";

import { useState, useEffect, useMemo } from "react";
import type { MediaFile } from "@/types/media";
import { MediaGrid } from "./MediaGrid";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import { toast } from "sonner";

interface MediaLibraryProps {
	initialFiles: MediaFile[];
	showHeader?: boolean;
}

type SortOption =
	| "date-desc"
	| "date-asc"
	| "name-asc"
	| "name-desc"
	| "size-desc"
	| "size-asc";
type FilterOption = "all" | "images" | "documents";

export function MediaLibrary({
	initialFiles,
	showHeader = true,
}: MediaLibraryProps) {
	const [files, setFiles] = useState<MediaFile[]>(initialFiles);
	const [searchQuery, setSearchQuery] = useState("");
	const [sortBy, setSortBy] = useState<SortOption>("date-desc");
	const [filterBy, setFilterBy] = useState<FilterOption>("all");
	const [isLoading, setIsLoading] = useState(false);

	// Refresh files list
	const refreshFiles = async () => {
		try {
			setIsLoading(true);
			const response = await fetch("/api/media");
			if (!response.ok) {
				throw new Error("Failed to fetch files");
			}
			const data = await response.json();
			setFiles(data.data.files);
		} catch (error) {
			console.error("Error refreshing files:", error);
			toast.error("Failed to refresh files");
		} finally {
			setIsLoading(false);
		}
	};

	// Delete file
	const handleDelete = async (filename: string) => {
		try {
			const response = await fetch(`/api/media/${filename}`, {
				method: "DELETE",
			});

			if (!response.ok) {
				throw new Error("Failed to delete file");
			}

			toast.success("File deleted successfully");
			await refreshFiles();
		} catch (error) {
			console.error("Error deleting file:", error);
			toast.error("Failed to delete file");
		}
	};

	// Rename file
	const handleRename = async (oldFilename: string, newFilename: string) => {
		try {
			const response = await fetch(`/api/media/${oldFilename}`, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ newFilename }),
			});

			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.error || "Failed to rename file");
			}

			toast.success("File renamed successfully");
			await refreshFiles();
		} catch (error) {
			console.error("Error renaming file:", error);
			toast.error(
				error instanceof Error ? error.message : "Failed to rename file",
			);
		}
	};

	// Filter and sort files
	const filteredAndSortedFiles = useMemo(() => {
		let result = [...files];

		// Apply search filter
		if (searchQuery) {
			const query = searchQuery.toLowerCase();
			result = result.filter((file) =>
				file.filename.toLowerCase().includes(query),
			);
		}

		// Apply type filter
		if (filterBy === "images") {
			result = result.filter((file) => file.isImage);
		} else if (filterBy === "documents") {
			result = result.filter((file) => !file.isImage);
		}

		// Apply sorting
		result.sort((a, b) => {
			switch (sortBy) {
				case "date-desc":
					return (
						new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
					);
				case "date-asc":
					return (
						new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
					);
				case "name-asc":
					return a.filename.localeCompare(b.filename);
				case "name-desc":
					return b.filename.localeCompare(a.filename);
				case "size-desc":
					return b.size - a.size;
				case "size-asc":
					return a.size - b.size;
				default:
					return 0;
			}
		});

		return result;
	}, [files, searchQuery, filterBy, sortBy]);

	return (
		<div className="space-y-6">
			{showHeader && (
				<div className="flex flex-col sm:flex-row gap-4">
					{/* Search */}
					<div className="relative flex-1">
						<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search files..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-9"
						/>
					</div>

					{/* Filter by type */}
					<Select
						value={filterBy}
						onValueChange={(value) => setFilterBy(value as FilterOption)}
					>
						<SelectTrigger className="w-full sm:w-45">
							<Filter className="h-4 w-4 mr-2" />
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Files</SelectItem>
							<SelectItem value="images">Images Only</SelectItem>
							<SelectItem value="documents">Documents Only</SelectItem>
						</SelectContent>
					</Select>

					{/* Sort */}
					<Select
						value={sortBy}
						onValueChange={(value) => setSortBy(value as SortOption)}
					>
						<SelectTrigger className="w-full sm:w-45">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="date-desc">Newest First</SelectItem>
							<SelectItem value="date-asc">Oldest First</SelectItem>
							<SelectItem value="name-asc">Name A-Z</SelectItem>
							<SelectItem value="name-desc">Name Z-A</SelectItem>
							<SelectItem value="size-desc">Largest First</SelectItem>
							<SelectItem value="size-asc">Smallest First</SelectItem>
						</SelectContent>
					</Select>
				</div>
			)}

			{/* Stats */}
			<div className="text-sm text-muted-foreground">
				Showing {filteredAndSortedFiles.length} of {files.length} files
			</div>

			{/* Grid */}
			<MediaGrid
				files={filteredAndSortedFiles}
				onDelete={handleDelete}
				onRename={handleRename}
			/>
		</div>
	);
}
