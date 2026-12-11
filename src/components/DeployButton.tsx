import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, Loader2, Rocket } from "lucide-react";
import { toast } from "sonner";
import { api, CONTENT_CHANGED_EVENT, errorMessage } from "@/lib/api";

interface DeployStatus {
	configured: boolean;
	pendingChanges: boolean;
	lastChangeAt: string | null;
	last: {
		at: string;
		by: string;
		ok: boolean;
		status: number;
		error: string | null;
	} | null;
}

function formatDateTime(iso: string) {
	return new Date(iso).toLocaleString("de-DE", {
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});
}

/**
 * „Website aktualisieren“: löst den Webhook aus config.php aus.
 * Zeigt an, ob es Änderungen gibt, die noch nicht an die Website übergeben wurden.
 */
export function DeployButton() {
	const [status, setStatus] = useState<DeployStatus | null>(null);
	const [isDeploying, setIsDeploying] = useState(false);

	const loadStatus = useCallback(async () => {
		try {
			setStatus(await api<DeployStatus>("deploy-status"));
		} catch {
			// Status ist nur eine Zusatzinfo
		}
	}, []);

	useEffect(() => {
		loadStatus();
		window.addEventListener(CONTENT_CHANGED_EVENT, loadStatus);
		window.addEventListener("focus", loadStatus);
		return () => {
			window.removeEventListener(CONTENT_CHANGED_EVENT, loadStatus);
			window.removeEventListener("focus", loadStatus);
		};
	}, [loadStatus]);

	const handleDeploy = async () => {
		setIsDeploying(true);
		try {
			setStatus(await api<DeployStatus>("deploy", { post: true }));
			toast.success("Website-Aktualisierung gestartet");
		} catch (error) {
			toast.error(errorMessage(error, "Aktualisierung konnte nicht gestartet werden"));
			loadStatus();
		} finally {
			setIsDeploying(false);
		}
	};

	const notConfigured = status !== null && !status.configured;

	return (
		<div className="space-y-2">
			<Button
				className="w-full"
				variant={status?.pendingChanges ? "default" : "outline"}
				size="sm"
				onClick={handleDeploy}
				disabled={isDeploying || notConfigured}
				title={notConfigured ? "Kein Webhook in config.php eingetragen" : undefined}
			>
				{isDeploying ? (
					<Loader2 className="h-4 w-4 mr-2 animate-spin" />
				) : (
					<Rocket className="h-4 w-4 mr-2" />
				)}
				{isDeploying ? "Wird gestartet…" : "Website aktualisieren"}
			</Button>

			<div className="px-1 text-xs text-muted-foreground space-y-1">
				{notConfigured && <p>Kein Webhook konfiguriert.</p>}
				{status?.pendingChanges && (
					<p className="font-medium text-amber-700">Änderungen noch nicht auf der Website</p>
				)}
				{status?.last && (
					<p className="flex items-center gap-1">
						{status.last.ok ? (
							<CheckCircle2 className="h-3 w-3 text-green-600 shrink-0" />
						) : (
							<AlertTriangle className="h-3 w-3 text-destructive shrink-0" />
						)}
						<span className="truncate" title={status.last.error ?? undefined}>
							{status.last.ok ? "Zuletzt" : "Fehler"} {formatDateTime(status.last.at)}
						</span>
					</p>
				)}
			</div>
		</div>
	);
}
