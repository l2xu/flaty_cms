"use client";

import { useRouter, useSearchParams } from "next/navigation";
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
import { Search, X, LayoutGrid, LayoutList, Plus } from "lucide-react";
import Link from "next/link";
import { TriggerDeploymentButton } from "./TriggerDeploymentButton";

interface PostFiltersProps {
	availableTags: string[];
	viewMode: "grid" | "table";
	onViewModeChange: (mode: "grid" | "table") => void;
	postCount: number;
}

export function PostFilters({
	availableTags,
	viewMode,
	onViewModeChange,
	postCount,
}: PostFiltersProps) {
	const router = useRouter();
	const searchParams = useSearchParams();

	const [search, setSearch] = useState(searchParams.get("search") || "");
	const [status, setStatus] = useState(searchParams.get("status") || "all");
	const [selectedTag, setSelectedTag] = useState(
		searchParams.get("tags") || "all",
	);
	const [sort, setSort] = useState(searchParams.get("sort") || "date-desc");

	// Debounced search
	useEffect(() => {
		const timer = setTimeout(() => {
			updateURL({ search });
		}, 300);

		return () => clearTimeout(timer);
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

		router.push(`/?${params.toString()}`);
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
		setSort("date-desc");
		router.push("/");
	};

	const hasActiveFilters =
		search || status !== "all" || selectedTag !== "all" || sort !== "date-desc";

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold">Posts</h1>
					<p className="text-sm text-muted-foreground mt-1">
						{postCount} {postCount === 1 ? "post" : "posts"} gefunden
					</p>
				</div>
				<div className="flex items-center gap-2">
					<TriggerDeploymentButton />
					<Button
						variant={viewMode === "grid" ? "default" : "outline"}
						size="icon"
						onClick={() => onViewModeChange("grid")}
						title="Grid-Ansicht"
					>
						<LayoutGrid className="h-4 w-4" />
					</Button>
					<Button
						variant={viewMode === "table" ? "default" : "outline"}
						size="icon"
						onClick={() => onViewModeChange("table")}
						title="Tabellen-Ansicht"
					>
						<LayoutList className="h-4 w-4" />
					</Button>
					<Button asChild size="sm" className="ml-2">
						<Link href="/posts/new">
							<Plus className="h-4 w-4 mr-2" />
							Neuer Post
						</Link>
					</Button>
				</div>
			</div>

			<div className="flex gap-8 ">
				{/* Search */}
				<div className="space-y-2">
					<Label htmlFor="search">Search</Label>
					<div className="relative">
						<Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
						<Input
							id="search"
							placeholder="Search posts..."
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
						<SelectTrigger id="status">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All</SelectItem>
							<SelectItem value="published">Published</SelectItem>
							<SelectItem value="draft">Draft</SelectItem>
						</SelectContent>
					</Select>
				</div>

				{/* Tag Filter */}
				<div className="space-y-2">
					<Label htmlFor="tags">Tag</Label>
					<Select value={selectedTag} onValueChange={handleTagChange}>
						<SelectTrigger id="tags">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Tags</SelectItem>
							{availableTags.map((tag) => (
								<SelectItem key={tag} value={tag}>
									{tag}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				{/* Sort */}
				<div className="space-y-2">
					<Label htmlFor="sort">Sort by</Label>
					<Select value={sort} onValueChange={handleSortChange}>
						<SelectTrigger id="sort">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="date-desc">Newest First</SelectItem>
							<SelectItem value="date-asc">Oldest First</SelectItem>
							<SelectItem value="title-asc">Title A-Z</SelectItem>
							<SelectItem value="title-desc">Title Z-A</SelectItem>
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
						Clear Filters
						<X className="ml-2 h-4 w-4" />
					</Button>
				</div>
			)}
		</div>
	);
}
