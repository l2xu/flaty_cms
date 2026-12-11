import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import { App } from "@/App";
import { AuthProvider } from "@/lib/auth";
import { Toaster } from "@/components/ui/sonner";
import "@/index.css";

// HashRouter (URLs wie …/cms/#/posts/123): funktioniert in jedem Unterordner
// ohne Rewrite-Regeln auf dem Server.
createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<HashRouter>
			<AuthProvider>
				<App />
				<Toaster />
			</AuthProvider>
		</HashRouter>
	</StrictMode>,
);
