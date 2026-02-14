"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

export function LogoutButton() {
	const handleLogout = async () => {
		try {
			await signOut({ callbackUrl: "/login" });
			toast.success("Successfully logged out");
		} catch (error) {
			console.error("Logout error:", error);
			toast.error("Failed to log out");
		}
	};

	return (
		<Button variant="outline" size="sm" onClick={handleLogout}>
			<LogOut className="mr-2 h-4 w-4" />
			Logout
		</Button>
	);
}
