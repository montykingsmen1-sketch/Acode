import {
	assertNoSensitiveContent,
	createEmptyState,
	createId,
	scrubSensitiveSocialState,
	validatePostSafety,
	validateProfileBio,
	validateProfileName,
} from "lib/socialHubHelpers";

export const demoProvider = Object.freeze({
	id: "demo",
	name: "Demo connector",
	async send(content) {
		if (typeof content !== "string" || !content.trim()) {
			throw new Error("Post text is required.");
		}

		return { receiptId: `demo-${createId()}` };
	},
});

export default class SocialHubStore {
	#storage;
	#provider;
	#storageKey;

	constructor(storage = localStorage, provider = demoProvider) {
		if (!storage?.getItem || !storage?.setItem) {
			throw new TypeError("Social Hub requires browser-compatible storage.");
		}
		if (!provider?.id || typeof provider.send !== "function") {
			throw new TypeError("Social Hub requires a valid social provider.");
		}

		this.#storage = storage;
		this.#provider = provider;
		this.#storageKey = "acode-social-hub-v1";
	}

	getState() {
		return this.#readState();
	}

	saveDraft(content) {
		const post = this.#createPost(content, "draft");
		assertNoSensitiveContent(post.content);
		this.#updatePosts((posts) => [post, ...posts]);
		return post;
	}

	schedule(content, scheduledAt, safetyReviewed = false) {
		const normalizedContent = this.#validateContent(content);
		this.#validatePostSafety(normalizedContent, safetyReviewed);
		const date = new Date(scheduledAt);
		if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
			throw new Error("Choose a valid future time to schedule this post.");
		}

		const post = this.#createPost(
			normalizedContent,
			"scheduled",
			date.toISOString(),
		);
		this.#updatePosts((posts) => [post, ...posts]);
		return post;
	}

	async sendNow(content, safetyReviewed = false) {
		const normalizedContent = this.#validateContent(content);
		this.#validatePostSafety(normalizedContent, safetyReviewed);
		const result = await this.#provider.send(normalizedContent);
		const post = {
			id: createId(),
			content: normalizedContent,
			providerId: this.#provider.id,
			status: "demo-sent",
			createdAt: new Date().toISOString(),
			receiptId: result?.receiptId || null,
		};
		this.#updatePosts((posts) => [post, ...posts]);
		return post;
	}

	deletePost(id) {
		this.#updatePosts((posts) => posts.filter((post) => post.id !== id));
	}

	createAIProfile(name, bio) {
		const normalizedName = validateProfileName(name);
		const normalizedBio = validateProfileBio(bio);
		const state = this.#readState();
		const profile = {
			id: createId(),
			name: normalizedName,
			bio: normalizedBio,
			createdAt: new Date().toISOString(),
		};
		state.aiProfiles.unshift(profile);
		this.#writeState(state);
		return profile;
	}

	deleteAIProfile(id) {
		const state = this.#readState();
		state.aiProfiles = state.aiProfiles.filter((profile) => profile.id !== id);
		this.#writeState(state);
	}

	setChecklistItem(id, completed) {
		if (typeof id !== "string" || !id.trim()) {
			throw new TypeError("A security checklist item id is required.");
		}

		const state = this.#readState();
		state.securityChecklist[id] = Boolean(completed);
		this.#writeState(state);
	}

	#createPost(content, status, scheduledAt = null) {
		return {
			id: createId(),
			content: this.#validateContent(content),
			providerId: this.#provider.id,
			status,
			createdAt: new Date().toISOString(),
			scheduledAt,
		};
	}

	#validateContent(content) {
		if (typeof content !== "string" || !content.trim()) {
			throw new Error("Post text is required.");
		}
		if (content.trim().length > 2000) {
			throw new Error("Posts must be 2,000 characters or fewer.");
		}
		return content.trim();
	}

	#validatePostSafety(content, safetyReviewed) {
		validatePostSafety(content, safetyReviewed);
	}

	#updatePosts(update) {
		const state = this.#readState();
		state.posts = update(state.posts);
		this.#writeState(state);
	}

	#readState() {
		const storedState = this.#storage.getItem(this.#storageKey);
		if (storedState === null) return createEmptyState();

		let state;
		try {
			state = JSON.parse(storedState);
		} catch (error) {
			throw new Error("Saved Social Hub data could not be read.", {
				cause: error,
			});
		}

		if (
			!state ||
			!Array.isArray(state.posts) ||
			!state.securityChecklist ||
			typeof state.securityChecklist !== "object" ||
			Array.isArray(state.securityChecklist) ||
			(state.aiProfiles !== undefined && !Array.isArray(state.aiProfiles))
		) {
			throw new Error("Saved Social Hub data has an invalid format.");
		}

		state.aiProfiles ||= [];
		const scrubbed = scrubSensitiveSocialState(state);
		if (scrubbed.changed) this.#writeState(scrubbed.state);
		return scrubbed.state;
	}

	#writeState(state) {
		this.#storage.setItem(this.#storageKey, JSON.stringify(state));
	}
}
