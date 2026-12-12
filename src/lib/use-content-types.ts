import { useAuth } from "@/lib/auth";
import type { ContentType } from "@/lib/content-types";

export function useContentTypes(): ContentType[] {
	return useAuth().types;
}

export function useContentType(key: string | undefined): ContentType | undefined {
	return useContentTypes().find((type) => type.key === key);
}
