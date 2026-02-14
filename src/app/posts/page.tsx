import { redirect } from "next/navigation";

export default function PostsPage() {
	// Redirect to home page (which shows the post list)
	redirect("/");
}
