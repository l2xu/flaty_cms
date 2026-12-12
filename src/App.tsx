import { Navigate, Route, Routes, useParams } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { DeployProvider } from "@/lib/deploy";
import { useContentType, useContentTypes } from "@/lib/use-content-types";
import { typePath } from "@/lib/content-types";
import { MobileHeader, Sidebar } from "@/components/Sidebar";
import { ConfigWarnings } from "@/components/ConfigWarnings";
import { LoginPage } from "@/pages/LoginPage";
import { PostsPage } from "@/pages/PostsPage";
import { PostEditPage, SinglePage } from "@/pages/PostEditPage";
import { MediaPage } from "@/pages/MediaPage";
import { TrashPage } from "@/pages/TrashPage";

/** Startseite = erster Inhaltstyp aus config.php */
function Home() {
	const [first] = useContentTypes();
	return <Navigate to={typePath(first.key)} replace />;
}

/** /:type – Liste einer Sammlung oder Formular eines einzelnen Inhalts */
function TypeRoute({ view }: { view: "index" | "edit" }) {
	const { type: key } = useParams<{ type: string }>();
	const type = useContentType(key);
	if (!type) return <Navigate to="/" replace />;
	if (type.single) {
		return view === "index" ? <SinglePage key={type.key} type={type} /> : <Navigate to={typePath(type.key)} replace />;
	}
	return view === "index" ? <PostsPage key={type.key} type={type} /> : <PostEditPage type={type} />;
}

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
					<ConfigWarnings />
					<Routes>
						<Route path="/" element={<Home />} />
						<Route path="/media" element={<MediaPage />} />
						<Route path="/trash" element={<TrashPage />} />
						<Route path="/:type" element={<TypeRoute view="index" />} />
						<Route path="/:type/new" element={<TypeRoute view="edit" />} />
						<Route path="/:type/:id" element={<TypeRoute view="edit" />} />
						<Route path="*" element={<Navigate to="/" replace />} />
					</Routes>
				</main>
			</div>
		</DeployProvider>
	);
}
