import "../socialHub/style.scss";
import Page from "components/page";
import actionStack from "lib/actionStack";
import SocialHubStore, { demoProvider } from "lib/socialHub";
import helpers from "utils/helpers";
import AIProfileController from "../socialHub/controller";

export default function AIProfiles() {
	const page = Page(strings["social ai profiles"] || "AI persona profiles");
	page.classList.add("social-hub-page");
	page.body = (
		<main className="main scroll social-hub-content">
			<section className="social-hub-card">
				<h2>{strings["social ai profiles"] || "AI persona profiles"}</h2>
				<p>
					{strings["social ai profiles note"] ||
						"Create local profile drafts for AI personas. Acode will not register or operate accounts on social platforms. Names and bios cannot include email addresses, phone numbers, or passwords."}
				</p>
				<label htmlFor="social-profile-name">
					{strings["social profile name"] || "Profile name"}
				</label>
				<input id="social-profile-name" type="text" maxLength="80" />
				<label htmlFor="social-profile-bio">
					{strings["social profile bio"] || "Profile bio"}
				</label>
				<textarea id="social-profile-bio" rows="3" maxLength="500" />
				<div className="social-hub-actions">
					<button type="button" data-action="save-ai-profile">
						{strings["social create ai profile"] || "Create local profile"}
					</button>
				</div>
				<p className="social-hub-status" role="status" aria-live="polite" />
				<div className="social-hub-profiles" />
			</section>
		</main>
	);

	const store = new SocialHubStore(localStorage, demoProvider);
	const statusMessage = page.querySelector(".social-hub-status");
	const showStatus = (message, isError = false) => {
		statusMessage.textContent = message;
		statusMessage.classList.toggle("error", isError);
	};
	const profileController = new AIProfileController(page, store, showStatus);
	profileController.initialize();

	actionStack.push({ id: "ai-profiles", action: page.hide });
	page.onhide = () => actionStack.remove("ai-profiles");
	app.append(page);
	helpers.showAd();
}
