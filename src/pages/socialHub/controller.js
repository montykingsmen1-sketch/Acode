export default class AIProfileController {
	#page;
	#store;
	#profileNameInput;
	#profileBioInput;
	#profileList;
	#showStatus;

	constructor(page, store, showStatus) {
		this.#page = page;
		this.#store = store;
		this.#profileNameInput = page.querySelector("#social-profile-name");
		this.#profileBioInput = page.querySelector("#social-profile-bio");
		this.#profileList = page.querySelector(".social-hub-profiles");
		this.#showStatus = showStatus;
	}

	initialize() {
		this.#page
			.querySelector('[data-action="save-ai-profile"]')
			.addEventListener("click", () => {
				try {
					this.#store.createAIProfile(
						this.#profileNameInput.value,
						this.#profileBioInput.value,
					);
					this.#profileNameInput.value = "";
					this.#profileBioInput.value = "";
					this.#render();
					this.#showStatus(
						strings["social profile saved"] ||
							"AI persona profile saved on this device.",
					);
				} catch (error) {
					this.#showStatus(error.message, true);
				}
			});
		try {
			this.#render();
		} catch (error) {
			this.#showStatus(error.message, true);
		}
	}

	#render() {
		const state = this.#store.getState();
		const cards = state.aiProfiles.map((profile) =>
			this.#createProfileCard(profile),
		);
		if (!cards.length) {
			cards.push(
				<p className="social-hub-empty">
					{strings["social no profiles"] || "No local AI persona profiles yet."}
				</p>,
			);
		}
		this.#profileList.replaceChildren(...cards);
	}

	#createProfileCard(profile) {
		const card = (
			<article className="social-hub-post">
				<div className="social-hub-post-meta">
					<strong>{profile.name}</strong>
					<span>{new Date(profile.createdAt).toLocaleDateString()}</span>
				</div>
				<p className="social-hub-post-content" />
				<button type="button" data-action="delete-ai-profile">
					{strings["social delete"] || "Delete"}
				</button>
			</article>
		);
		card.querySelector(".social-hub-post-content").textContent = profile.bio;
		card
			.querySelector('[data-action="delete-ai-profile"]')
			.addEventListener("click", () => {
				try {
					this.#store.deleteAIProfile(profile.id);
					this.#render();
					this.#showStatus(
						strings["social profile deleted"] || "Profile deleted.",
					);
				} catch (error) {
					this.#showStatus(error.message, true);
				}
			});
		return card;
	}
}
