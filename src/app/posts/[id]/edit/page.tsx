import { notFound } from "next/navigation";
import { PostForm } from "@/components/PostForm";
import { getPostById } from "@/lib/content";

interface EditPostPageProps {
	params: Promise<{
		id: string;
	}>;
}

export default async function EditPostPage({ params }: EditPostPageProps) {
	const { id } = await params;
	const post = await getPostById(id);

	if (!post) {
		notFound();
	}

	return (
		<div className="container mx-auto py-8 px-4">
			<PostForm post={post} />
		</div>
	);
}
