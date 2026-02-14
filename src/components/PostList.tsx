"use client";

import { Post } from "@/types/post";
import { PostCard } from "@/components/PostCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Edit, Trash2, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface PostListProps {
	posts: Post[];
	viewMode: "grid" | "table";
}

export function PostList({ posts, viewMode }: PostListProps) {
	const router = useRouter();

	const handleDelete = async (id: string) => {
		if (!confirm("Are you sure you want to delete this post?")) {
			return;
		}

		try {
			const response = await fetch(`/api/posts/${id}`, {
				method: "DELETE",
			});

			if (!response.ok) {
				throw new Error("Failed to delete post");
			}

			toast.success("Post deleted successfully");
			router.refresh();
		} catch (error) {
			toast.error("Failed to delete post");
			console.error(error);
		}
	};

	const handlePublish = async (id: string) => {
		try {
			const response = await fetch(`/api/posts/${id}/publish`, {
				method: "POST",
			});

			if (!response.ok) {
				throw new Error("Failed to publish post");
			}

			toast.success("Post published successfully");
			router.refresh();
		} catch (error) {
			toast.error("Failed to publish post");
			console.error(error);
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString("de-DE", {
			year: "numeric",
			month: "short",
			day: "numeric",
		});
	};

	if (posts.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center py-12 text-center">
				<p className="text-muted-foreground mb-4">No posts found</p>
				<Button asChild>
					<Link href="/posts/new">Create your first post</Link>
				</Button>
			</div>
		);
	}

	// Grid View
	if (viewMode === "grid") {
		return (
			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
				{posts.map((post) => (
					<PostCard
						key={post.id}
						post={post}
						onDelete={handleDelete}
						onPublish={handlePublish}
					/>
				))}
			</div>
		);
	}

	// Table View
	return (
		<div className="border rounded-lg">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Title</TableHead>
						<TableHead>Author</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Created</TableHead>
						<TableHead>Published</TableHead>
						<TableHead className="text-right">Actions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{posts.map((post) => (
						<TableRow key={post.id}>
							<TableCell className="font-medium">
								<div>
									<Link
										href={`/posts/${post.id}/edit`}
										className="hover:underline"
									>
										{post.title}
									</Link>
									{post.tags && post.tags.length > 0 && (
										<div className="flex flex-wrap gap-1 mt-1">
											{post.tags.map((tag) => (
												<Badge key={tag} variant="outline" className="text-xs">
													{tag}
												</Badge>
											))}
										</div>
									)}
								</div>
							</TableCell>
							<TableCell>{post.author}</TableCell>
							<TableCell>
								<Badge
									variant={
										post.status === "published" ? "default" : "secondary"
									}
								>
									{post.status}
								</Badge>
							</TableCell>
							<TableCell>{formatDate(post.createdAt)}</TableCell>
							<TableCell>
								{post.publishedAt ? formatDate(post.publishedAt) : "-"}
							</TableCell>
							<TableCell className="text-right">
								<div className="flex justify-end gap-2">
									<Button asChild size="sm" variant="ghost">
										<Link href={`/posts/${post.id}/edit`}>
											<Edit className="h-4 w-4" />
										</Link>
									</Button>
									{post.status === "draft" && (
										<Button
											size="sm"
											variant="ghost"
											onClick={() => handlePublish(post.id)}
										>
											<CheckCircle className="h-4 w-4" />
										</Button>
									)}
									<Button
										size="sm"
										variant="ghost"
										onClick={() => handleDelete(post.id)}
									>
										<Trash2 className="h-4 w-4 text-destructive" />
									</Button>
								</div>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
