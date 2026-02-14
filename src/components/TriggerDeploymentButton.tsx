"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Rocket } from "lucide-react";
import { toast } from "sonner";

export function TriggerDeploymentButton() {
	const [isDeploying, setIsDeploying] = useState(false);

	const handleTriggerDeployment = async () => {
		setIsDeploying(true);
		try {
			const response = await fetch("/api/trigger-deployment", {
				method: "POST",
			});

			if (!response.ok) {
				throw new Error("Failed to trigger deployment");
			}

			const result = await response.json();
			toast.success(
				result.data.message || "Website deployment triggered successfully",
			);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to trigger deployment",
			);
		} finally {
			setIsDeploying(false);
		}
	};

	return (
		<Button
			variant="outline"
			size="sm"
			onClick={handleTriggerDeployment}
			disabled={isDeploying}
		>
			<Rocket className="h-4 w-4 mr-2" />
			{isDeploying ? "Wird aktualisiert..." : "Website aktualisieren"}
		</Button>
	);
}
