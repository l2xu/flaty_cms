import { useState, useMemo } from "react";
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
import { api, errorMessage } from "@/lib/api";

interface MediaLibraryProps {
	files: MediaFile[];
	/** Nach Löschen/Umbenennen neu laden */
	onChanged: () => void;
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

export function MediaLibrary({ files, onChanged, showHeader = true }: MediaLibraryProps) {
	const [searchQuery, setSearchQuery] = useState("");
	const [sortBy, setSortBy] = useState<SortOption>("date-desc");
	const [filterBy, setFilterBy] = useState<FilterOption>("all");

	const handleDelete = async (filename: string) => {
		try {
			await api("media-delete", { query: { file: filename }, post: true });
			toast.success("Datei gelöscht");
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, "Datei konnte nicht gelöscht werden"));
		}
	};

	const handleRename = async (oldFilename: string, newFilename: string) => {
		try {
			await api("media-rename", { query: { file: oldFilename }, body: { newFilename } });
			toast.success("Datei umbenannt");
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, "Datei konnte nicht umbenannt werden"));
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
							placeholder="Dateien durchsuchen…"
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
							<SelectItem value="all">Alle Dateien</SelectItem>
							<SelectItem value="images">Nur Bilder</SelectItem>
							<SelectItem value="documents">Nur Dokumente</SelectItem>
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
							<SelectItem value="date-desc">Neueste zuerst</SelectItem>
							<SelectItem value="date-asc">Älteste zuerst</SelectItem>
							<SelectItem value="name-asc">Name A–Z</SelectItem>
							<SelectItem value="name-desc">Name Z–A</SelectItem>
							<SelectItem value="size-desc">Größte zuerst</SelectItem>
							<SelectItem value="size-asc">Kleinste zuerst</SelectItem>
						</SelectContent>
					</Select>
				</div>
			)}

			{/* Stats */}
			<div className="text-sm text-muted-foreground">
				{filteredAndSortedFiles.length} von {files.length} Dateien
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
