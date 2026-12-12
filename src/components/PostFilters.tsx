import { Link, useSearchParams } from "react-router";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, X, LayoutGrid, LayoutList, Plus, ArrowUpDown } from "lucide-react";
import { newEntryPath, type ContentType } from "@/lib/content-types";
import { sortOptions } from "@/lib/post-filters";

interface PostFiltersProps {
	type: ContentType;
	availableTags: string[];
	viewMode: "grid" | "table";
	onViewModeChange: (mode: "grid" | "table") => void;
	postCount: number;
	/** Nur bei eigener Reihenfolge: Reihenfolge ändern */
	onReorder?: () => void;
}

export function PostFilters({
	type,
	availableTags,
	viewMode,
	onViewModeChange,
	postCount,
	onReorder,
}: PostFiltersProps) {
	const [searchParams, setSearchParams] = useSearchParams();

	const [search, setSearch] = useState(searchParams.get("search") || "");
	const [status, setStatus] = useState(searchParams.get("status") || "all");
	const [selectedTag, setSelectedTag] = useState(
		searchParams.get("tags") || "all",
	);
	const [sort, setSort] = useState(searchParams.get("sort") || "default");

	// Debounced search
	useEffect(() => {
		if (search === (searchParams.get("search") || "")) return;
		const timer = setTimeout(() => {
			updateURL({ search });
		}, 300);

		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [search]);

	const updateURL = (updates: Record<string, string>) => {
		const params = new URLSearchParams(searchParams.toString());

		Object.entries(updates).forEach(([key, value]) => {
			if (value && value !== "all" && value.trim() !== "") {
				params.set(key, value);
			} else {
				params.delete(key);
			}
		});

		setSearchParams(params, { replace: true });
	};

	const handleStatusChange = (value: string) => {
		setStatus(value);
		updateURL({ status: value });
	};

	const handleTagChange = (value: string) => {
		setSelectedTag(value);
		updateURL({ tags: value });
	};

	const handleSortChange = (value: string) => {
		setSort(value);
		updateURL({ sort: value });
	};

	const clearFilters = () => {
		setSearch("");
		setStatus("all");
		setSelectedTag("all");
		setSort("default");
		setSearchParams(new URLSearchParams(), { replace: true });
	};

	const hasActiveFilters =
		search || status !== "all" || selectedTag !== "all" || sort !== "default";

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className="text-2xl font-bold md:text-3xl">{type.label}</h1>
					<p className="text-sm text-muted-foreground mt-1">
						{postCount} {postCount === 1 ? type.singular : type.plural} gefunden
					</p>
				</div>
				<div className="flex items-center gap-2">
					<Button
						variant={viewMode === "grid" ? "default" : "outline"}
						size="icon"
						onClick={() => onViewModeChange("grid")}
						title="Kachel-Ansicht"
						className="hidden md:inline-flex"
					>
						<LayoutGrid className="h-4 w-4" />
					</Button>
					<Button
						variant={viewMode === "table" ? "default" : "outline"}
						size="icon"
						onClick={() => onViewModeChange("table")}
						title="Tabellen-Ansicht"
						className="hidden md:inline-flex"
					>
						<LayoutList className="h-4 w-4" />
					</Button>
					{onReorder && (
						<Button
							variant="outline"
							size="icon"
							onClick={onReorder}
							title="Reihenfolge ändern"
							aria-label="Reihenfolge ändern"
						>
							<ArrowUpDown className="h-4 w-4" />
						</Button>
					)}
					<Button asChild size="sm" className="shrink-0 md:ml-2">
						<Link to={newEntryPath(type.key)}>
							<Plus className="h-4 w-4 mr-2" />
							{type.newLabel}
						</Link>
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-x-8 sm:gap-y-4">
				{/* Search */}
				<div className="col-span-2 space-y-2">
					<Label htmlFor="search">Suche</Label>
					<div className="relative">
						<Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
						<Input
							id="search"
							placeholder={`${type.label} durchsuchen…`}
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							className="pl-8"
						/>
					</div>
				</div>

				{/* Status Filter */}
				<div className="space-y-2">
					<Label htmlFor="status">Status</Label>
					<Select value={status} onValueChange={handleStatusChange}>
						<SelectTrigger id="status" className="w-full sm:w-auto">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Alle</SelectItem>
							<SelectItem value="published">Veröffentlicht</SelectItem>
							<SelectItem value="draft">Entwurf</SelectItem>
						</SelectContent>
					</Select>
				</div>

				{/* Tag Filter */}
				{type.standard.tags && availableTags.length > 0 && <div className="space-y-2">
					<Label htmlFor="tags">{type.standard.tags.label}</Label>
					<Select value={selectedTag} onValueChange={handleTagChange}>
						<SelectTrigger id="tags" className="w-full sm:w-auto">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Alle</SelectItem>
							{availableTags.map((tag) => (
								<SelectItem key={tag} value={tag}>
									{tag}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>}

				{/* Sort */}
				<div className="space-y-2">
					<Label htmlFor="sort">Sortierung</Label>
					<Select value={sort} onValueChange={handleSortChange}>
						<SelectTrigger id="sort" className="w-full sm:w-auto">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{sortOptions(type).map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>

			{hasActiveFilters && (
				<div className="flex items-center gap-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={clearFilters}
						className="h-8 px-2 lg:px-3"
					>
						Filter zurücksetzen
						<X className="ml-2 h-4 w-4" />
					</Button>
				</div>
			)}
		</div>
	);
}
