import { handlers } from "@/lib/auth";

/**
 * NextAuth API Route Handler
 * Handles all authentication requests (sign in, sign out, session, etc.)
 */
export const { GET, POST } = handlers;
