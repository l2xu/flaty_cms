/**
 * Website-Update: Status (inkl. Rückmeldung vom Build), manuelles Auslösen und
 * Hinweise nach Veröffentlichen, Zurückziehen oder Löschen.
 */
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { toast, type ExternalToast } from "sonner";
import { api, ApiError, CONTENT_CHANGED_EVENT, errorMessage } from "@/lib/api";

/**
 * none      – noch nie ausgelöst
 * error     – der Webhook selbst ist fehlgeschlagen
 * triggered – ausgelöst, der Build meldet sich nicht zurück
 * building  – ausgelöst, Rückmeldung „fertig“ steht noch aus
 * unknown   – zu lange keine Rückmeldung
 * success / failed – Rückmeldung vom Build
 */
export type DeployState = "none" | "error" | "triggered" | "building" | "unknown" | "success" | "failed";

export interface BuildInfo {
	status: "building" | "success" | "failed";
	at: string;
	message?: string;
	url?: string;
}

export interface DeployStatus {
	configured: boolean;
	/** Veröffentlichen löst das Website-Update automatisch aus */
	autoDeploy: boolean;
	/** Der Build meldet sich über die callbackUrl zurück */
	tracksBuild: boolean;
	state: DeployState;
	last: {
		id: string | null;
		at: string;
		by: string;
		ok: boolean;
		error: string | null;
		build: BuildInfo | null;
	} | null;
	/** Alle Änderungen bis zu diesem Zeitpunkt sind auf der Website */
	liveAt: string | null;
	/** … oder gerade auf dem Weg dorthin */
	coveredAt: string | null;
	lastChangeAt: string | null;
	pendingChanges: boolean;
}

/** Antwort von post-publish / post-unpublish / post-delete */
export interface AutoDeployResult {
	status: "off" | "disabled" | "started" | "cooldown" | "failed";
	message?: string;
	retryAfter?: number;
}

interface DeployContextValue {
	status: DeployStatus | null;
	deploying: boolean;
	refresh: () => Promise<void>;
	/** „Website aktualisieren“ */
	deployNow: () => Promise<void>;
	/** Erfolgsmeldung nach Veröffentlichen/Zurückziehen/Löschen, inkl. Hinweis zum Website-Update */
	/** Meldung nach einer Änderung; extra z. B. für einen „Rückgängig“-Knopf */
	announce: (headline: string, result: AutoDeployResult | null | undefined, extra?: ExternalToast) => void;
}

const DeployContext = createContext<DeployContextValue | null>(null);

const POLL_INTERVAL_MS = 5000;

function retryAfterSeconds(error: unknown): number | null {
	if (!(error instanceof ApiError) || error.status !== 429) return null;
	const details = error.details as { retryAfter?: number } | undefined;
	return Math.max(1, details?.retryAfter ?? 20);
}

export function DeployProvider({ children }: { children: ReactNode }) {
	const [status, setStatus] = useState<DeployStatus | null>(null);
	const [deploying, setDeploying] = useState(false);
	const retryTimer = useRef<number | null>(null);

	const refresh = useCallback(async () => {
		try {
			setStatus(await api<DeployStatus>("deploy-status"));
		} catch {
			// Status ist nur eine Zusatzinfo
		}
	}, []);

	const clearRetry = () => {
		if (retryTimer.current !== null) {
			window.clearTimeout(retryTimer.current);
			retryTimer.current = null;
		}
	};

	/** Website-Update nachholen, sobald die kurze Sperre nach dem letzten Auslösen vorbei ist. */
	const scheduleRetry = useCallback(
		(seconds: number) => {
			clearRetry();
			retryTimer.current = window.setTimeout(async () => {
				retryTimer.current = null;
				try {
					setStatus(await api<DeployStatus>("deploy", { post: true }));
					toast.success("Website-Aktualisierung gestartet");
				} catch (error) {
					const wait = retryAfterSeconds(error);
					if (wait !== null) scheduleRetry(wait);
					else toast.error(errorMessage(error, "Website konnte nicht aktualisiert werden"));
					refresh();
				}
			}, (seconds + 1) * 1000);
		},
		[refresh],
	);

	const deployNow = useCallback(async () => {
		clearRetry();
		setDeploying(true);
		try {
			setStatus(await api<DeployStatus>("deploy", { post: true }));
			toast.success("Website-Aktualisierung gestartet");
		} catch (error) {
			toast.error(errorMessage(error, "Aktualisierung konnte nicht gestartet werden"));
			refresh();
		} finally {
			setDeploying(false);
		}
	}, [refresh]);

	const announce = useCallback(
		(headline: string, result: AutoDeployResult | null | undefined, extra?: ExternalToast) => {
			switch (result?.status) {
				case "started":
					toast.success(headline, { description: "Die Website wird jetzt aktualisiert.", ...extra });
					break;
				case "cooldown":
					toast.success(headline, { description: "Die Website wird in wenigen Sekunden aktualisiert.", ...extra });
					scheduleRetry(result.retryAfter ?? 20);
					break;
				case "failed":
					toast.warning(headline, {
						description: `Die Website konnte nicht aktualisiert werden: ${result.message ?? "unbekannter Fehler"}`,
						...extra,
					});
					break;
				case "disabled":
					toast.success(headline, {
						description: "Wird mit dem nächsten Klick auf „Website aktualisieren“ übernommen.",
						...extra,
					});
					break;
				default:
					toast.success(headline, extra);
			}
			refresh();
		},
		[refresh, scheduleRetry],
	);

	// Status laden und bei Änderungen bzw. Rückkehr ins Fenster aktualisieren
	useEffect(() => {
		refresh();
		window.addEventListener(CONTENT_CHANGED_EVENT, refresh);
		window.addEventListener("focus", refresh);
		return () => {
			window.removeEventListener(CONTENT_CHANGED_EVENT, refresh);
			window.removeEventListener("focus", refresh);
			clearRetry();
		};
	}, [refresh]);

	// Während ein Build läuft, regelmäßig nachfragen
	const building = status?.state === "building";
	useEffect(() => {
		if (!building) return;
		const interval = window.setInterval(refresh, POLL_INTERVAL_MS);
		return () => window.clearInterval(interval);
	}, [building, refresh]);

	const value = useMemo(
		() => ({ status, deploying, refresh, deployNow, announce }),
		[status, deploying, refresh, deployNow, announce],
	);

	return <DeployContext.Provider value={value}>{children}</DeployContext.Provider>;
}

export function useDeploy(): DeployContextValue {
	const context = useContext(DeployContext);
	if (!context) throw new Error("useDeploy muss innerhalb von <DeployProvider> verwendet werden");
	return context;
}

/**
 * Ist ein veröffentlichter Beitrag schon auf der Website?
 * - "pending":  noch nicht (Website-Update fehlt oder ist fehlgeschlagen)
 * - "updating": wird gerade gebaut
 * - null:       auf der Website bzw. nicht feststellbar
 */
export function liveHint(
	isPublished: boolean,
	updatedAt: string | undefined,
	status: DeployStatus | null,
): "pending" | "updating" | null {
	if (!isPublished || !updatedAt || !status?.configured) return null;
	// Alle Zeitstempel kommen im selben ISO-Format vom Server und lassen sich als Text vergleichen
	if (status.liveAt && updatedAt <= status.liveAt) return null;
	if (status.state === "building" && status.coveredAt && updatedAt <= status.coveredAt) return "updating";
	return "pending";
}
