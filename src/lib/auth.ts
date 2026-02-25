import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

/**
 * NextAuth Configuration for Flaty CMS
 * Single-user authentication with email/password
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
	trustHost: true,
	secret: process.env.AUTH_SECRET,
	providers: [
		Credentials({
			credentials: {
				username: { label: "Username", type: "text" },
				password: { label: "Password", type: "password" },
			},
			async authorize(credentials) {
				// Validate input
				if (!credentials?.username || !credentials?.password) {
					return null;
				}

				// Single-user check against environment variables
				const adminUsername = process.env.ADMIN_USERNAME;
				const adminPassword = process.env.ADMIN_PASSWORD;

				if (!adminUsername || !adminPassword) {
					console.error(
						"AUTH ERROR: ADMIN_USERNAME or ADMIN_PASSWORD not configured in environment variables",
					);
					return null;
				}

				// Simple comparison (plaintext for MVP)
				if (
					credentials.username === adminUsername &&
					credentials.password === adminPassword
				) {
					return {
						id: "1",
						name: adminUsername,
					};
				}

				// Invalid credentials
				return null;
			},
		}),
	],
	session: {
		strategy: "jwt",
		maxAge: 7 * 24 * 60 * 60, // 7 days
	},
	pages: {
		signIn: "/login",
	},
	callbacks: {
		authorized({ auth, request: { nextUrl } }) {
			const isLoggedIn = !!auth?.user;
			const isOnLoginPage = nextUrl.pathname.startsWith("/login");

			// Allow access to login page only when not logged in
			if (isOnLoginPage) {
				return !isLoggedIn; // Redirect logged-in users away from login
			}

			// Require authentication for all other pages
			return isLoggedIn;
		},
	},
});
