# How to connect accounts to PostPilot

Use this guide once for the TechSolNexa daily video queue. You will connect four social accounts to one Upload-Post profile, then connect that profile to [PostPilot's Daily queue](http://127.0.0.1:5000/daily). The separate Facebook button on PostPilot's **Accounts** page belongs to the manual publisher.

## Before you start

- **All four connections are required.** This version cannot start the daily queue with only some platforms connected.
- **TikTok publishing requires Upload-Post Basic or higher.** Check the provider's [quickstart](https://docs.upload-post.com/quickstart/) and [current plans](https://www.upload-post.com/pricing/) before purchasing anything.
- **LinkedIn must be a company Page you administer.** The [history API](https://docs.upload-post.com/api/instagram-media/) cannot list your personal LinkedIn posts.
- Use the accounts that already contain your TechSolNexa uploads. PostPilot ties the checklist to the first successfully synced profile, LinkedIn Page ID and connected account identities. Changing them later requires more than a reconnect.

## 1. Create or choose one Upload-Post profile

1. Sign in or create an account at [Upload-Post](https://app.upload-post.com/).
2. Open [Manage Users](https://app.upload-post.com/manage-users). Choose the existing TechSolNexa profile or create one if needed.
3. Copy the **profile username** used for API calls. For example, if you create the username `techsolnexa`, enter `techsolnexa` in PostPilot. A display name, login email or social handle can be different.
4. Keep this same profile selected while connecting each network. Sign in on the network's own authorization page and review the requested permissions for reading posts and publishing videos.

## 2. Connect the four destinations

| Network   | What to do in the selected Upload-Post profile                                                                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Facebook  | Choose Facebook, sign in with a person who manages the TechSolNexa Page and authorize that Page. Select or pin TechSolNexa as the publishing Page. Personal Facebook timelines are unsupported. |
| Instagram | Choose Instagram and authorize the TechSolNexa Business or Creator account. Check the displayed handle. If you use Instagram Login, a linked Facebook Page is optional.                         |
| TikTok    | Choose TikTok, verify the signed-in handle, and authorize access. Review the account's posting visibility. After publishing, check the inbox if PostPilot reports a draft.                      |
| LinkedIn  | Choose LinkedIn and sign in with the company Page administrator's account. Select or pin the TechSolNexa organization Page. Record its numeric ID in the next step.                             |

**Check the Page selections carefully.** PostPilot relies on Upload-Post's Facebook Page selection. If several Pages are available, pin the intended Page before starting. For LinkedIn, a pinned Page can override the ID sent for publishing. It must match the ID used for the history scan. See the provider's [account requirements](https://docs.upload-post.com/resources/faq/) and [Page selection rules](https://docs.upload-post.com/api/reference/).

## 3. Find the LinkedIn Page ID

1. Open LinkedIn and switch to the TechSolNexa company Page's admin view.
2. Look at the browser address. In an example address such as `https://www.linkedin.com/company/12345678/admin/`, the ID is **12345678**.
3. Copy only your own digits. A public address ending in a company name, a complete URL and a personal profile ID will not work in this field.

If the address shows a name instead of digits, follow [LinkedIn's instructions for finding the company ID](https://www.linkedin.com/help/linkedin/answer/a415420/associate-your-linkedin-company-id-with-the-linkedin-job-board-faqs).

## 4. Generate the API key

In the Upload-Post dashboard, open **API Keys** and choose **Generate New API Key**. Copy it privately. See the [official setup steps](https://docs.upload-post.com/quickstart/).

Use the key only in the local PostPilot form. Keep it out of chat, screenshots, Markdown files and source control. PostPilot stores it encrypted in MongoDB. Preserve `TOKEN_ENCRYPTION_KEY` in `server/.env` and back it up separately. The dashboard is intended for a private local PC.

## 5. Scan without publishing

Open [Daily queue](http://127.0.0.1:5000/daily). While paused, expand **Connect your four accounts** and fill in these fields.

| PostPilot field     | Enter                                        |
| ------------------- | -------------------------------------------- |
| Profile username    | The Upload-Post profile username from step 1 |
| LinkedIn Page ID    | The numeric organization ID from step 3      |
| Upload-Post API key | The private key from step 4                  |

Click **Scan upload history**. PostPilot checks the profile, reads available posts on all four networks and records matching episodes. **This leaves publishing paused.** You should see a History timestamp, four account names, platform counts and a next video or **All caught up** for each platform.

Review each account and its next video, especially if a network shows zero matches but you already posted there. Follow [How to use PostPilot](HOW_TO_USE.md) to correct missed matches and start the schedule. Once started, PostPilot sends your video files and captions to Upload-Post for delivery.

## If something goes wrong

| What you see                                                     | What to check                                                                                                             |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Cannot verify the Upload-Post profile                            | Confirm the profile username and API key belong to the same Upload-Post account. Re-enter the key if the form cleared it. |
| Connect a specific platform first                                | Return to Manage Users. Connect the missing network under the same profile as the other three.                            |
| Could not read history                                           | Check Page selection, account type, permissions and provider access for the named network. Reauthorize it and scan again. |
| Connected account changed or list belongs to a different profile | Restore the original account, username and LinkedIn Page ID. A new brand needs a separate history.                        |
| Start publishing is disabled                                     | Wait for a successful history scan and make sure the queue contains at least one video.                                   |

**If authorization expires**, pause PostPilot, reconnect the same account in Upload-Post and click **Sync** in Daily queue. **If the API key changes**, use **Reconnect profile**, re-enter the same profile and Page ID with the new key, then click **Scan upload history**. Verify the results before resuming.
