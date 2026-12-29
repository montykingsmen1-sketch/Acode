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

export function hasSensitiveContent(content) {
	return (
		typeof content === "string" &&
		sensitiveContentPatterns.some((pattern) => pattern.test(content))
	);
}

export function assertNoSensitiveContent(content) {
	if (hasSensitiveContent(content)) {
		throw new Error(
			"Remove personal contact information or exposed credentials.",
		);
	}
}

export function validatePostSafety(content, safetyReviewed) {
	if (!safetyReviewed) {
		throw new Error(
			"Review the post for safety and privacy before scheduling or sending.",
		);
	}
	assertNoSensitiveContent(content);
}

export function validateProfileName(name) {
	if (typeof name !== "string" || !name.trim()) {
		throw new Error("An AI profile name is required.");
	}
	if (name.trim().length > 80) {
		throw new Error("AI profile names must be 80 characters or fewer.");
	}
	const normalizedName = name.trim();
	assertNoSensitiveContent(normalizedName);
	return normalizedName;
}

export function validateProfileBio(bio) {
	if (typeof bio !== "string") {
		throw new TypeError("AI profile bios must be text.");
	}
	if (bio.trim().length > 500) {
		throw new Error("AI profile bios must be 500 characters or fewer.");
	}
	const normalizedBio = bio.trim();
	assertNoSensitiveContent(normalizedBio);
	return normalizedBio;
}

export function scrubSensitiveSocialState(state) {
	const posts = state.posts.filter(
		(post) => !hasSensitiveContent(post?.content),
	);
	const aiProfiles = state.aiProfiles.filter(
		(profile) =>
			!hasSensitiveContent(profile?.name) && !hasSensitiveContent(profile?.bio),
	);
	const changed =
		posts.length !== state.posts.length ||
		aiProfiles.length !== state.aiProfiles.length;

	if (!changed) return { state, changed: false };

	return {
		state: { ...state, posts, aiProfiles },
		changed: true,
	};
}
