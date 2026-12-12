import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, errorMessage, onUnauthorized, setCsrfToken } from "@/lib/api";
import { applyBranding, DEFAULT_BRANDING, type Branding } from "@/lib/branding";
import { DEFAULT_TYPES, type ContentType } from "@/lib/content-types";

export interface SessionUser {
	username: string;
	name: string;
}

interface SessionData {
	user: SessionUser | null;
	csrf: string | null;
	version: string;
	branding: Branding;
	types: ContentType[];
	/** Hinweise zu fehlerhaften Angaben in config.php */
	warnings: string[];
}

const FALLBACK_SESSION: SessionData = {
	user: null,
	csrf: null,
	version: "",
	branding: DEFAULT_BRANDING,
	types: DEFAULT_TYPES,
	warnings: [],
};

interface AuthContextValue {
	user: SessionUser | null;
	version: string;
	branding: Branding;
	/** Inhaltstypen aus config.php, in der Reihenfolge der Navigation */
	types: ContentType[];
	warnings: string[];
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
		applyBranding(data.branding);
	}, []);

	useEffect(() => {
		api<SessionData>("session")
			.then(apply)
			.catch((error) => {
				setSetupError(errorMessage(error, "Server nicht erreichbar"));
				setSession(FALLBACK_SESSION);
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
				version: session?.version ?? "",
				branding: session?.branding ?? DEFAULT_BRANDING,
				types: session?.types?.length ? session.types : DEFAULT_TYPES,
				warnings: session?.warnings ?? [],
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
