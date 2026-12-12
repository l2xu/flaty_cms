import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Post } from "@/types/post";
import { api, errorMessage } from "@/lib/api";
import type { ContentType } from "@/lib/content-types";
import { filterPosts, getAllTags, parseFilterParams } from "@/lib/post-filters";
import { PostFilters } from "@/components/PostFilters";
import { PostList } from "@/components/PostList";
import { ReorderList } from "@/components/ReorderList";
import { useMediaQuery } from "@/lib/use-media-query";

/** Liste einer Sammlung (Beiträge, Team, Termine …) */
export function PostsPage({ type }: { type: ContentType }) {
	const [posts, setPosts] = useState<Post[] | null>(null);
	const [reordering, setReordering] = useState(false);
	const [viewMode, setViewMode] = useState<"grid" | "table">(
		() => (localStorage.getItem("flaty:viewMode") as "grid" | "table") || "grid",
	);
	const [searchParams] = useSearchParams();
	// Auf schmalen Bildschirmen passt keine Tabelle – dort immer Karten
	const isWide = useMediaQuery("(min-width: 768px)");
	const effectiveViewMode = isWide ? viewMode : "grid";

	const loadPosts = useCallback(async () => {
		try {
			setPosts(await api<Post[]>("posts", { query: { type: type.key } }));
		} catch (error) {
			toast.error(errorMessage(error, "Liste konnte nicht geladen werden"));
			setPosts([]);
		}
	}, [type.key]);

	useEffect(() => {
		loadPosts();
	}, [loadPosts]);

	const changeViewMode = (mode: "grid" | "table") => {
		setViewMode(mode);
		localStorage.setItem("flaty:viewMode", mode);
	};

	const params = useMemo(() => parseFilterParams(Object.fromEntries(searchParams)), [searchParams]);
	const filtered = useMemo(() => filterPosts(type, posts ?? [], params), [type, posts, params]);
	const availableTags = useMemo(() => getAllTags(posts ?? []), [posts]);
	const canReorder = type.sort === "manual" && (posts?.length ?? 0) > 1;

	return (
		<div className="container mx-auto px-4 py-4 md:py-8 space-y-6">
			<PostFilters
				key={type.key}
				type={type}
				availableTags={availableTags}
				viewMode={viewMode}
				onViewModeChange={changeViewMode}
				postCount={filtered.length}
				onReorder={canReorder && !reordering ? () => setReordering(true) : undefined}
			/>

			{posts === null ? (
				<div className="flex justify-center py-12 text-muted-foreground">
					<Loader2 className="h-6 w-6 animate-spin" />
				</div>
			) : reordering ? (
				// Alle Einträge in gespeicherter Reihenfolge – unabhängig von Filter und Sortierung
				<ReorderList
					type={type}
					posts={posts}
					onDone={(saved) => {
						setReordering(false);
						if (saved) loadPosts();
					}}
				/>
			) : (
				<PostList
					type={type}
					posts={filtered}
					filtered={posts.length > 0}
					viewMode={effectiveViewMode}
					onChanged={loadPosts}
				/>
			)}
		</div>
	);
}
