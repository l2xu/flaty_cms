import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Post } from "@/types/post";
import { api, errorMessage } from "@/lib/api";
import { PostForm } from "@/components/PostForm";

export function PostEditPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [post, setPost] = useState<Post | null>(null);

	useEffect(() => {
		if (!id) return;
		let cancelled = false;
		setPost(null);
		api<Post>("post", { query: { id } })
			.then((data) => !cancelled && setPost(data))
			.catch((error) => {
				toast.error(errorMessage(error, "Konnte nicht geladen werden"));
				navigate("/", { replace: true });
			});
		return () => {
			cancelled = true;
		};
	}, [id, navigate]);

	if (id && !post) {
		return (
			<div className="flex justify-center py-12 text-muted-foreground">
				<Loader2 className="h-6 w-6 animate-spin" />
			</div>
		);
	}

	return (
		<div className="container mx-auto px-4 py-4 md:py-8">
			{/* key: Formular beim Wechsel zwischen Beiträgen neu aufbauen */}
			<PostForm key={post?.id ?? "new"} post={post ?? undefined} />
		</div>
	);
}
