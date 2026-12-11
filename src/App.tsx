import { Navigate, Route, Routes } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { DeployProvider } from "@/lib/deploy";
import { MobileHeader, Sidebar } from "@/components/Sidebar";
import { LoginPage } from "@/pages/LoginPage";
import { PostsPage } from "@/pages/PostsPage";
import { PostEditPage } from "@/pages/PostEditPage";
import { MediaPage } from "@/pages/MediaPage";
import { TrashPage } from "@/pages/TrashPage";

export function App() {
	const { user, loading } = useAuth();

	if (loading) {
		return (
			<div className="flex h-screen items-center justify-center text-muted-foreground">
				<Loader2 className="h-6 w-6 animate-spin" />
			</div>
		);
	}

	if (!user) {
		return <LoginPage />;
	}

	return (
		<DeployProvider>
			<div className="flex h-dvh flex-col md:flex-row">
				<Sidebar />
				<MobileHeader />
				<main className="min-w-0 flex-1 overflow-y-auto">
					<Routes>
						<Route path="/" element={<PostsPage />} />
						<Route path="/posts/new" element={<PostEditPage />} />
						<Route path="/posts/:id" element={<PostEditPage />} />
						<Route path="/media" element={<MediaPage />} />
						<Route path="/trash" element={<TrashPage />} />
						<Route path="*" element={<Navigate to="/" replace />} />
					</Routes>
				</main>
			</div>
		</DeployProvider>
	);
}
