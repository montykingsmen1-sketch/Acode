import "../socialHub/style.scss";
import Page from "components/page";
import actionStack from "lib/actionStack";
import SocialHubStore, { demoProvider } from "lib/socialHub";
import helpers from "utils/helpers";

export default function SocialComposer() {
	const page = Page(strings["social media"] || "Social Media");
	page.classList.add("social-hub-page");
	page.body = (
		<main className="main scroll social-hub-content">
			<section className="social-hub-card">
				<h2>{strings["social compose"] || "Create a post"}</h2>
				<p>
					{strings["social safe review note"] ||
						"Before saving, scheduling, or sending, review for privacy, harm, respect, and accuracy. Acode also blocks obvious email addresses, phone numbers, and credential patterns. Automated checks are not comprehensive."}
				</p>
				<p>
					{strings["social local schedule note"] ||
						"Scheduled posts are saved locally and will not publish automatically."}
				</p>
				<label htmlFor="social-post-content">
					{strings["social post text"] || "Post text"}
				</label>
				<textarea
					id="social-post-content"
					rows="4"
					maxLength="2000"
					placeholder={
						strings["social post placeholder"] ||
						"Write a draft. It stays on this device."
					}
				/>
				<label htmlFor="social-post-time">
					{strings["social schedule time"] || "Schedule for"}
				</label>
				<input id="social-post-time" type="datetime-local" />
				<label className="social-hub-checklist-item">
					<input id="social-safety-review" type="checkbox" />
					<span>
						{strings["social safety review"] ||
							"I reviewed this post for privacy, safety, respect, and accuracy."}
					</span>
				</label>
				<div className="social-hub-actions">
					<button type="button" data-action="save-draft">
						{strings["social save draft"] || "Save draft"}
					</button>
					<button type="button" data-action="schedule">
						{strings["social schedule"] || "Schedule"}
					</button>
					<button type="button" data-action="send-demo">
						{strings["social send demo"] || "Send to demo"}
					</button>
				</div>
				<p className="social-hub-status" role="status" aria-live="polite" />
				<div className="social-hub-posts" />
			</section>
		</main>
	);

	const store = new SocialHubStore(localStorage, demoProvider);
	const contentInput = page.querySelector("#social-post-content");
	const scheduleInput = page.querySelector("#social-post-time");
	const safetyReviewInput = page.querySelector("#social-safety-review");
	const statusMessage = page.querySelector(".social-hub-status");
	const postList = page.querySelector(".social-hub-posts");

	const showStatus = (message, isError = false) => {
		statusMessage.textContent = message;
		statusMessage.classList.toggle("error", isError);
	};

	const renderPosts = () => {
		const state = store.getState();
		const cards = state.posts.map((post) =>
			createPostCard(post, store, renderPosts, showStatus),
		);
		if (!cards.length) {
			cards.push(
				<p className="social-hub-empty">
					{strings["social no posts"] || "No posts yet."}
				</p>,
			);
		}
		postList.replaceChildren(...cards);
	};

	for (const button of page.querySelectorAll("[data-action]")) {
		button.addEventListener("click", async () => {
			try {
				const action = button.dataset.action;
				if (action === "save-draft") {
					store.saveDraft(contentInput.value);
					showStatus(
						strings["social draft saved"] || "Draft saved on this device.",
					);
				} else if (action === "schedule") {
					store.schedule(
						contentInput.value,
						scheduleInput.value,
						safetyReviewInput.checked,
					);
					showStatus(
						strings["social post scheduled"] ||
							"Post added to the local schedule.",
					);
				} else if (action === "send-demo") {
					await store.sendNow(contentInput.value, safetyReviewInput.checked);
					showStatus(
						strings["social demo sent"] ||
							"Demo complete. Nothing was posted to a social network.",
					);
				}
				if (action !== "save-draft") safetyReviewInput.checked = false;
				contentInput.value = "";
				renderPosts();
			} catch (error) {
				showStatus(error.message, true);
			}
		});
	}

	try {
		renderPosts();
	} catch (error) {
		showStatus(error.message, true);
	}

	actionStack.push({ id: "social-composer", action: page.hide });
	page.onhide = () => actionStack.remove("social-composer");
	app.append(page);
	helpers.showAd();
}

function createPostCard(post, store, renderPosts, showStatus) {
	const card = (
		<article className="social-hub-post">
			<div className="social-hub-post-meta">
				<strong>{getPostStatus(post.status)}</strong>
				<span>
					{new Date(post.scheduledAt || post.createdAt).toLocaleString()}
				</span>
			</div>
			<p className="social-hub-post-content" />
			<button type="button" data-action="delete-post">
				{strings["social delete"] || "Delete"}
			</button>
		</article>
	);
	card.querySelector(".social-hub-post-content").textContent = post.content;
	card
		.querySelector('[data-action="delete-post"]')
		.addEventListener("click", () => {
			try {
				store.deletePost(post.id);
				renderPosts();
				showStatus(strings["social deleted"] || "Post deleted.");
			} catch (error) {
				showStatus(error.message, true);
			}
		});
	return card;
}

function getPostStatus(status) {
	const labels = {
		draft: strings["social status draft"] || "Draft",
		scheduled: strings["social status scheduled"] || "Scheduled locally",
		"demo-sent": strings["social status demo sent"] || "Sent to demo connector",
	};
	return labels[status] || status;
}
