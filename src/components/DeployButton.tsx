import { AlertTriangle, CheckCircle2, Clock, ExternalLink, Loader2, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeploy, type DeployStatus } from "@/lib/deploy";
import { formatWhen } from "@/lib/format";

/** Eine Zeile zum letzten Website-Update, je nach Rückmeldung vom Build */
function LastDeploy({ status }: { status: DeployStatus }) {
	const { last, state } = status;
	if (!last) return null;
	const build = last.build;

	switch (state) {
		case "building":
			return (
				<p className="flex items-center gap-1.5">
					<Loader2 className="h-3 w-3 shrink-0 animate-spin" />
					<span className="truncate">Website wird aktualisiert …</span>
				</p>
			);
		case "success":
			return (
				<p className="flex items-center gap-1.5">
					<CheckCircle2 className="h-3 w-3 shrink-0 text-green-600" />
					<span className="truncate">Online seit {formatWhen(build?.at ?? last.at)}</span>
				</p>
			);
		case "failed":
			return (
				<div className="space-y-0.5 text-destructive">
					<p className="flex items-center gap-1.5 font-medium">
						<AlertTriangle className="h-3 w-3 shrink-0" />
						<span className="truncate">Aktualisierung fehlgeschlagen</span>
					</p>
					{build?.message && (
						<p className="line-clamp-2 pl-4.5" title={build.message}>
							{build.message}
						</p>
					)}
					{build?.url && (
						<a
							href={build.url}
							target="_blank"
							rel="noopener noreferrer"
							className="flex items-center gap-1 pl-4.5 underline hover:no-underline"
						>
							Details <ExternalLink className="h-3 w-3" />
						</a>
					)}
				</div>
			);
		case "unknown":
			return (
				<p className="flex items-center gap-1.5" title="Der Build hat sich nicht zurückgemeldet.">
					<Clock className="h-3 w-3 shrink-0" />
					<span className="truncate">Keine Rückmeldung (ausgelöst {formatWhen(last.at)})</span>
				</p>
			);
		case "error":
			return (
				<p className="flex items-center gap-1.5 text-destructive" title={last.error ?? undefined}>
					<AlertTriangle className="h-3 w-3 shrink-0" />
					<span className="truncate">Webhook fehlgeschlagen ({formatWhen(last.at)})</span>
				</p>
			);
		default:
			return (
				<p className="flex items-center gap-1.5">
					<CheckCircle2 className="h-3 w-3 shrink-0 text-green-600" />
					<span className="truncate">Zuletzt ausgelöst: {formatWhen(last.at)}</span>
				</p>
			);
	}
}

/**
 * „Website aktualisieren“: löst den Webhook aus config.php aus.
 * Zeigt an, ob Änderungen noch nicht auf der Website sind und – falls der Build
 * sich zurückmeldet – ob er läuft, fertig oder fehlgeschlagen ist.
 */
export function DeployButton() {
	const { status, deploying, deployNow } = useDeploy();
	const notConfigured = status !== null && !status.configured;

	return (
		<div className="space-y-2">
			<Button
				className="w-full"
				variant={status?.pendingChanges ? "default" : "outline"}
				size="sm"
				onClick={deployNow}
				disabled={deploying || notConfigured}
				title={notConfigured ? "Kein Webhook in config.php eingetragen" : undefined}
			>
				{deploying ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Rocket className="h-4 w-4 mr-2" />}
				{deploying ? "Wird gestartet…" : "Website aktualisieren"}
			</Button>

			<div className="px-1 text-xs text-muted-foreground space-y-1">
				{notConfigured && <p>Kein Webhook konfiguriert.</p>}
				{status?.pendingChanges && (
					<p className="font-medium text-amber-700">Änderungen noch nicht auf der Website</p>
				)}
				{status && <LastDeploy status={status} />}
			</div>
		</div>
	);
}
