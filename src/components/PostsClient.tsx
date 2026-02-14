"use client";

import { useState } from "react";
import { Post } from "@/types/post";
import { PostFilters } from "@/components/PostFilters";
import { PostList } from "@/components/PostList";

interface PostsClientProps {
	posts: Post[];
	availableTags: string[];
}

export function PostsClient({ posts, availableTags }: PostsClientProps) {
	const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

	return (
		<div className="container mx-auto py-8 px-4 space-y-6">
			<PostFilters
				availableTags={availableTags}
				viewMode={viewMode}
				onViewModeChange={setViewMode}
				postCount={posts.length}
			/>

			<PostList posts={posts} viewMode={viewMode} />
		</div>
	);
}
