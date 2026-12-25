const sensitiveContentPatterns = [
	/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
	/\+?\d(?:[\d .()-]{8,}\d)/,
	/\b(?:password|passcode|api[ _-]?key|access[ _-]?token)\s*[:=]\s*[^\s]+/i,
];

export function createEmptyState() {
	return { posts: [], securityChecklist: {}, aiProfiles: [] };
}

export function createId() {
	return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

export function validatePostSafety(content, safetyReviewed) {
	if (!safetyReviewed) {
		throw new Error(
			"Review the post for safety and privacy before scheduling or sending.",
		);
	}
	if (sensitiveContentPatterns.some((pattern) => pattern.test(content))) {
		throw new Error(
			"Remove personal contact information or exposed credentials before posting.",
		);
	}
}

export function validateProfileName(name) {
	if (typeof name !== "string" || !name.trim()) {
		throw new Error("An AI profile name is required.");
	}
	if (name.trim().length > 80) {
		throw new Error("AI profile names must be 80 characters or fewer.");
	}
	return name.trim();
}

export function validateProfileBio(bio) {
	if (typeof bio !== "string") {
		throw new TypeError("AI profile bios must be text.");
	}
	if (bio.trim().length > 500) {
		throw new Error("AI profile bios must be 500 characters or fewer.");
	}
	return bio.trim();
}
