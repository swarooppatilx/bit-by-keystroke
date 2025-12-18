export function getAdminPassword(): string {
    // Keep current behavior: default password if env is missing.
    return process.env.ADMIN_PASSWORD || "admin123";
}

export function getExpectedAdminToken(): string {
    return Buffer.from(getAdminPassword()).toString("base64");
}

export function isAdminAuthorized(headers: Headers): boolean {
    const expected = getExpectedAdminToken();
    if (!expected) return false;

    const authorization = headers.get("authorization") || "";
    const bearerMatch = authorization.match(/^Bearer\s+(.+)$/i);
    const provided = (bearerMatch?.[1] || headers.get("x-admin-token") || "")
        .trim();

    return provided.length > 0 && provided === expected;
}
