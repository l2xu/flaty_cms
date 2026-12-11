import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Post } from "@/types/post";
import { api, errorMessage } from "@/lib/api";
import { filterPosts, getAllTags, parseFilterParams } from "@/lib/post-filters";
import { PostFilters } from "@/components/PostFilters";
import { PostList } from "@/components/PostList";
import { useMediaQuery } from "@/lib/use-media-query";

export function PostsPage() {
	const [posts, setPosts] = useState<Post[] | null>(null);
	const [viewMode, setViewMode] = useState<"grid" | "table">(
		() => (localStorage.getItem("flaty:viewMode") as "grid" | "table") || "grid",
	);
	const [searchParams] = useSearchParams();
	// Auf schmalen Bildschirmen passt keine Tabelle – dort immer Karten
	const isWide = useMediaQuery("(min-width: 768px)");
	const effectiveViewMode = isWide ? viewMode : "grid";

	const loadPosts = useCallback(async () => {
		try {
			setPosts(await api<Post[]>("posts"));
		} catch (error) {
			toast.error(errorMessage(error, "Liste konnte nicht geladen werden"));
			setPosts([]);
		}
	}, []);

	useEffect(() => {
		loadPosts();
	}, [loadPosts]);

	const changeViewMode = (mode: "grid" | "table") => {
		setViewMode(mode);
		localStorage.setItem("flaty:viewMode", mode);
	};

	const filtered = useMemo(
		() => filterPosts(posts ?? [], parseFilterParams(Object.fromEntries(searchParams))),
		[posts, searchParams],
	);
	const availableTags = useMemo(() => getAllTags(posts ?? []), [posts]);

	return (
		<div className="container mx-auto px-4 py-4 md:py-8 space-y-6">
			<PostFilters
				availableTags={availableTags}
				viewMode={viewMode}
				onViewModeChange={changeViewMode}
				postCount={filtered.length}
			/>

			{posts === null ? (
				<div className="flex justify-center py-12 text-muted-foreground">
					<Loader2 className="h-6 w-6 animate-spin" />
				</div>
			) : (
				<PostList posts={filtered} viewMode={effectiveViewMode} onChanged={loadPosts} />
			)}
		</div>
	);
}
