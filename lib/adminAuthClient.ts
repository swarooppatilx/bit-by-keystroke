"use client";

export function getAdminToken(): string | null {
    try {
        return localStorage.getItem("adminToken");
    } catch {
        return null;
    }
}

export function getAdminAuthHeaders(): HeadersInit {
    const token = getAdminToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function adminFetch(
    input: RequestInfo | URL,
    init: RequestInit = {},
): Promise<Response> {
    const existingHeaders = new Headers(init.headers);
    const authHeaders = getAdminAuthHeaders();
    Object.entries(authHeaders).forEach(([k, v]) => {
        if (typeof v === "string" && !existingHeaders.has(k)) {
            existingHeaders.set(k, v);
        }
    });

    return fetch(input, {
        ...init,
        headers: existingHeaders,
    });
}
