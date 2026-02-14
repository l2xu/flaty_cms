import Link from "next/link";
import { getAllPosts } from "@/lib/content";

export default async function DashboardPage() {
	const posts = await getAllPosts();
	const publishedCount = posts.filter((p) => p.status === "published").length;
	const draftCount = posts.filter((p) => p.status === "draft").length;

	return (
		<div className="min-h-screen bg-gray-50">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
					<p className="mt-2 text-gray-600">Welcome to Flaty CMS</p>
				</div>

				{/* Stats */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
					<div className="bg-white rounded-lg shadow p-6">
						<div className="text-sm font-medium text-gray-600">Total Posts</div>
						<div className="mt-2 text-3xl font-semibold text-gray-900">
							{posts.length}
						</div>
					</div>
					<div className="bg-white rounded-lg shadow p-6">
						<div className="text-sm font-medium text-gray-600">Published</div>
						<div className="mt-2 text-3xl font-semibold text-green-600">
							{publishedCount}
						</div>
					</div>
					<div className="bg-white rounded-lg shadow p-6">
						<div className="text-sm font-medium text-gray-600">Drafts</div>
						<div className="mt-2 text-3xl font-semibold text-yellow-600">
							{draftCount}
						</div>
					</div>
				</div>

				{/* Quick Actions */}
				<div className="bg-white rounded-lg shadow p-6 mb-8">
					<h2 className="text-xl font-semibold text-gray-900 mb-4">
						Quick Actions
					</h2>
					<div className="flex gap-4">
						<Link
							href="/posts/new"
							className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
						>
							Create New Post
						</Link>
						<Link
							href="/posts"
							className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
						>
							View All Posts
						</Link>
					</div>
				</div>

				{/* Recent Posts */}
				<div className="bg-white rounded-lg shadow">
					<div className="px-6 py-4 border-b border-gray-200">
						<h2 className="text-xl font-semibold text-gray-900">
							Recent Posts
						</h2>
					</div>
					{posts.length === 0 ? (
						<div className="px-6 py-12 text-center text-gray-500">
							<p>No posts yet. Create your first post to get started!</p>
						</div>
					) : (
						<div className="divide-y divide-gray-200">
							{posts.slice(0, 5).map((post) => (
								<div key={post.id} className="px-6 py-4 hover:bg-gray-50">
									<div className="flex items-center justify-between">
										<div className="flex-1">
											<Link
												href={`/posts/${post.id}/edit`}
												className="text-lg font-medium text-gray-900 hover:text-blue-600"
											>
												{post.title}
											</Link>
											<div className="mt-1 text-sm text-gray-500">
												{new Date(post.createdAt).toLocaleDateString()} ·{" "}
												{post.author}
											</div>
										</div>
										<div>
											<span
												className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
													post.status === "published"
														? "bg-green-100 text-green-800"
														: "bg-yellow-100 text-yellow-800"
												}`}
											>
												{post.status}
											</span>
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
