import { beforeEach, expect, it } from "vitest";
import SocialHubStore, { demoProvider } from "../../src/lib/socialHub";

const storageKey = "acode-social-hub-v1";
let storage;

beforeEach(() => {
	const values = new Map();
	storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};
});

it("saves drafts locally without sending them to the connector", () => {
	const provider = {
		id: "test",
		send: () => expect.fail("must not send drafts"),
	};
	const store = new SocialHubStore(storage, provider);

	const post = store.saveDraft("A local draft");

	expect(post.status).toBe("draft");
	expect(store.getState().posts).toEqual([post]);
});

it("rejects empty content and schedules only future posts", () => {
	const store = new SocialHubStore(storage, demoProvider);

	expect(() => store.saveDraft("  ")).toThrow("Post text is required");
	expect(() =>
		store.schedule("Later", new Date(Date.now() - 1000).toISOString(), true),
	).toThrow("valid future time");
});

it("sends through the injected provider and records a demo-only receipt", async () => {
	const provider = {
		id: "fixture",
		send: async (content) => ({ receiptId: `receipt-${content}` }),
	};
	const store = new SocialHubStore(storage, provider);

	const post = await store.sendNow("Hello", true);

	expect(post).toMatchObject({
		content: "Hello",
		providerId: "fixture",
		status: "demo-sent",
		receiptId: "receipt-Hello",
	});
	expect(store.getState().posts).toEqual([post]);
});

it("requires a safety review and blocks obvious personal data before posting", async () => {
	const store = new SocialHubStore(storage, demoProvider);
	const scheduledAt = new Date(Date.now() + 60_000).toISOString();

	expect(() => store.schedule("Hello", scheduledAt)).toThrow(
		"Review the post for safety and privacy",
	);
	expect(() =>
		store.schedule("Contact me at person@example.com", scheduledAt, true),
	).toThrow("Remove personal contact information");
	await expect(store.sendNow("My password: abc123", true)).rejects.toThrow(
		"Remove personal contact information",
	);
});

it("blocks drafts that contain emails, phone numbers, or credential patterns", () => {
	const store = new SocialHubStore(storage, demoProvider);

	expect(() => store.saveDraft("Contact me at person@example.com")).toThrow(
		"Remove personal contact information",
	);
	expect(() => store.saveDraft("Call 555-123-4567")).toThrow(
		"Remove personal contact information",
	);
	expect(() => store.saveDraft("My password: abc123")).toThrow(
		"Remove personal contact information",
	);
	expect(store.getState().posts).toEqual([]);
	expect(storage.getItem(storageKey)).toBeNull();
});

it("stores the account-security checklist locally without account credentials", () => {
	const store = new SocialHubStore(storage, demoProvider);

	store.setChecklistItem("two-factor", true);

	expect(store.getState()).toEqual({
		posts: [],
		aiProfiles: [],
		securityChecklist: { "two-factor": true },
	});
	expect(storage.getItem(storageKey)).not.toContain("password");
});

it("creates and removes local AI persona profile drafts", () => {
	const store = new SocialHubStore(storage, demoProvider);

	const profile = store.createAIProfile(
		"  Sample persona  ",
		"A local profile draft",
	);

	expect(profile).toMatchObject({
		name: "Sample persona",
		bio: "A local profile draft",
	});
	expect(store.getState().aiProfiles).toEqual([profile]);

	store.deleteAIProfile(profile.id);

	expect(store.getState().aiProfiles).toEqual([]);
});

it("validates local AI profile names and bio length", () => {
	const store = new SocialHubStore(storage, demoProvider);

	expect(() => store.createAIProfile(" ", "")).toThrow(
		"AI profile name is required",
	);
	expect(() => store.createAIProfile("Persona", "x".repeat(501))).toThrow(
		"500 characters or fewer",
	);
});

it("blocks AI persona profiles that contain emails, phone numbers, or credential patterns", () => {
	const store = new SocialHubStore(storage, demoProvider);

	expect(() =>
		store.createAIProfile("Persona", "Email me at person@example.com"),
	).toThrow("Remove personal contact information");
	expect(() =>
		store.createAIProfile("Call 555-123-4567", "A local bio"),
	).toThrow("Remove personal contact information");
	expect(() => store.createAIProfile("Persona", "My password: abc123")).toThrow(
		"Remove personal contact information",
	);
	expect(store.getState().aiProfiles).toEqual([]);
	expect(storage.getItem(storageKey)).toBeNull();
});

it("removes previously saved posts and profiles that contain sensitive content", () => {
	storage.setItem(
		storageKey,
		JSON.stringify({
			posts: [
				{
					id: "safe-post",
					content: "A local draft",
					status: "draft",
				},
				{
					id: "secret-post",
					content: "Contact me at person@example.com",
					status: "draft",
				},
			],
			securityChecklist: {},
			aiProfiles: [
				{
					id: "safe-profile",
					name: "Sample persona",
					bio: "A local profile draft",
				},
				{
					id: "secret-profile",
					name: "Persona",
					bio: "My password: abc123",
				},
			],
		}),
	);
	const store = new SocialHubStore(storage, demoProvider);

	expect(store.getState()).toEqual({
		posts: [
			{
				id: "safe-post",
				content: "A local draft",
				status: "draft",
			},
		],
		securityChecklist: {},
		aiProfiles: [
			{
				id: "safe-profile",
				name: "Sample persona",
				bio: "A local profile draft",
			},
		],
	});
	expect(storage.getItem(storageKey)).not.toContain("person@example.com");
	expect(storage.getItem(storageKey)).not.toContain("password");
});

it("surfaces malformed saved state instead of silently replacing it", () => {
	storage.setItem(storageKey, "{");
	const store = new SocialHubStore(storage, demoProvider);

	expect(() => store.getState()).toThrow("could not be read");
});
