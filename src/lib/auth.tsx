import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, errorMessage, onUnauthorized, setCsrfToken } from "@/lib/api";

export interface SessionUser {
	username: string;
	name: string;
}

interface SessionData {
	user: SessionUser | null;
	csrf: string | null;
	siteName: string;
	version: string;
}

interface AuthContextValue {
	user: SessionUser | null;
	siteName: string;
	version: string;
	loading: boolean;
	/** z. B. „config.php fehlt“ – wird auf der Login-Seite angezeigt */
	setupError: string | null;
	login: (username: string, password: string) => Promise<void>;
	logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [session, setSession] = useState<SessionData | null>(null);
	const [loading, setLoading] = useState(true);
	const [setupError, setSetupError] = useState<string | null>(null);

	const apply = useCallback((data: SessionData) => {
		setCsrfToken(data.csrf);
		setSession(data);
		if (data.siteName) document.title = data.siteName;
	}, []);

	useEffect(() => {
		api<SessionData>("session")
			.then(apply)
			.catch((error) => {
				setSetupError(errorMessage(error, "Server nicht erreichbar"));
				setSession({ user: null, csrf: null, siteName: "Flaty CMS", version: "" });
			})
			.finally(() => setLoading(false));
	}, [apply]);

	// Abgelaufene Sitzung → zurück zum Login
	useEffect(() => {
		onUnauthorized(() => {
			setCsrfToken(null);
			setSession((s) => (s ? { ...s, user: null, csrf: null } : s));
		});
		return () => onUnauthorized(null);
	}, []);

	const login = useCallback(
		async (username: string, password: string) => {
			apply(await api<SessionData>("login", { body: { username, password } }));
			setSetupError(null);
		},
		[apply],
	);

	const logout = useCallback(async () => {
		try {
			await api("logout", { post: true });
		} finally {
			setCsrfToken(null);
			setSession((s) => (s ? { ...s, user: null, csrf: null } : s));
		}
	}, []);

	return (
		<AuthContext.Provider
			value={{
				user: session?.user ?? null,
				siteName: session?.siteName ?? "Flaty CMS",
				version: session?.version ?? "",
				loading,
				setupError,
				login,
				logout,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth(): AuthContextValue {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuth muss innerhalb von <AuthProvider> verwendet werden");
	return ctx;
}
