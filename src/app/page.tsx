import { Suspense } from "react";
import { getAllPosts } from "@/lib/content";
import { filterPosts, parseFilterParams, getAllTags } from "@/lib/post-filters";
import { PostsClient } from "@/components/PostsClient";

interface HomePageProps {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
	// Fetch all posts
	const allPosts = await getAllPosts();

	// Parse filter parameters from URL
	const filterParams = parseFilterParams(await searchParams);

	// Apply filters and sorting
	const filteredPosts = filterPosts(allPosts, filterParams);

	// Get all available tags for the filter dropdown
	const availableTags = getAllTags(allPosts);

	return (
		<Suspense fallback={<div className="p-8">Loading posts...</div>}>
			<PostsClient posts={filteredPosts} availableTags={availableTags} />
		</Suspense>
	);
}
