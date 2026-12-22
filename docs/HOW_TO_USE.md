# How to use PostPilot

Open [Daily queue](http://127.0.0.1:5000/daily) on the Windows PC that runs PostPilot. This is the screen for TechSolNexa videos. You can leave **Posts**, **Calendar** and **Media Library** alone for this workflow.

**Does it check live posts?** Yes, once connected, it asks Upload-Post for the posts available from your four accounts. It checks at setup, when you click **Sync** while paused, and before selecting each day's new uploads. It does not watch the accounts continuously or compare video footage. If you see **History not checked** and **Unchecked**, PostPilot has only read your local files.

## Start for the first time

1. Follow [How to connect accounts](HOW_TO_CONNECT_ACCOUNTS.md). Finish **Scan upload history** and leave publishing paused. The scan itself sends no videos.
2. Check the name, count and **Next** video on each platform card. Compare each next video with what you have already shared there. Open an episode under **Upload checklist** to play it, switch platforms and read the caption. Use **Open post** when a link is available.
3. Correct any missed matches using the steps below. The first two standalone posting packs contain approval notes. Review those videos and captions before enabling the queue.
4. Choose a daily time while paused. The default is **9:00 AM Pakistan time** (`Asia/Karachi`). Click **Start publishing** and confirm. **If today's time has passed, uploads can begin immediately.** To wait until tomorrow when today's time has already passed, leave the queue paused and start it tomorrow before the scheduled time.
5. Look for **Running**. You can close the browser. Keep the computer awake, Windows signed in, the server and MongoDB running, the internet available and the E: drive connected.

## How PostPilot picks the remaining videos

PostPilot scans `E:\TechSolNexa` about every five minutes, even while publishing is paused. It queues numbered MP4s with usable captions from `reels-social-media` first, then `social-series` in series and day order. The initial library contained 13 standalone reels and 44 series videos. The originals stay on the drive.

At the scheduled time, the worker reads all four accounts' available history and compares it with the saved checklist. Each platform gets **its own first missing video**. A gap earlier in the list takes priority over the episode after the most recent upload.

For example, suppose the following uploads happened before today. These are sample results, not your account history.

| Platform  | Videos already recorded | Next video                              |
| --------- | ----------------------- | --------------------------------------- |
| Facebook  | Reels 01 through 03     | Reel 04, Git vs GitHub                  |
| Instagram | Reels 01 and 03         | Reel 02, Three coding building blocks   |
| TikTok    | Reel 01                 | Reel 02, Three coding building blocks   |
| LinkedIn  | Reels 01 through 04     | Reel 05, Why website images load slowly |

PostPilot reserves up to one new video per platform per local day. If it already recorded a library video for that platform today, it waits until tomorrow. It does not send a batch to make up for missed days. When the library runs out, the queue waits for new episodes.

For each selection, PostPilot sends the MP4 and that platform's caption to [Upload-Post](https://docs.upload-post.com/api/upload-video/). It saves a request ID and checks the result. A request accepted for processing stays pending until the provider reports an outcome. A video counts as complete when all four destinations are recorded as published.

## What the history scan can miss

The scan compares remote captions with your saved platform captions and older posting copy. It ignores case, punctuation and hashtags. It accepts a unique exact match of at least 40 normalized characters, or a unique match where one caption starts with the entire shorter caption of at least 90 characters.

Edited or missing captions, limited account permissions and older posts outside the available history can cause misses. Similar wording can cause a false match. [Upload-Post's media list](https://docs.upload-post.com/api/instagram-media/) supports up to 100 recent LinkedIn organization posts. For the other platforms, PostPilot follows available history pages up to 50 pages each. Previously recorded successes stay on the list even if a post later disappears or is deleted. A saved result does not guarantee continuing public visibility.

**If a live video shows as queued**, pause, click **Sync**, and check the actual platform. If it is still missing from the checklist, expand the video, select the correct platform, click **Already posted on …**, then confirm. This marks only that destination and sends nothing. A manual mark records the current time and can use today's slot. There is no undo button for a completed match. If the app marked the wrong video as published, keep it paused until the record is corrected.

## Read the checklist and handle problems

| Status           | Meaning and action                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Unchecked        | Connect the accounts and run the first history scan.                                         |
| Matched          | A scan or manual confirmation recorded this video as already posted.                         |
| Queued           | No publication is recorded for this platform yet.                                            |
| Pending          | The service is checking an upload. Avoid submitting it again.                                |
| Retry            | A retry is waiting. Rate limits and missing files get a limited number of automatic retries. |
| Published        | The provider reported success. Check **Open post** if available.                             |
| Failed or Review | Open the row and select that platform to see the message and request ID.                     |

Use **Needs attention** to find problems. A failed upload holds that platform at the affected video. The other platforms can progress. If any account's history cannot be read, the worker delays the entire new daily selection until the scan succeeds.

1. Click **Pause** and then **Sync**. An upload already sent can still finish.
2. Check the platform, including its drafts or inbox, and look up the request ID in Upload-Post. After 60 inconclusive status checks, PostPilot flags the request for review.
3. If the post is live, use **Already posted on …** if needed. If you have confirmed it failed and is absent, fix the cause and choose **Retry this upload**. A retry can run as soon as you resume.
4. Click **Start publishing** when ready. To change the daily time, pause, change the time and start again.

## If the dashboard will not open

Check [API health](http://127.0.0.1:5000/api/health). If it responds, the API is already listening. If it does not respond, check MongoDB, then open Windows Task Scheduler and run **PostPilot Daily**. The installed task is configured to start at sign-in. Avoid running two copies on port 5000.

To stop or start the installed task from PowerShell, use the appropriate command below. A manually started development server runs separately.

```powershell
Stop-ScheduledTask -TaskName 'PostPilot Daily'
Start-ScheduledTask -TaskName 'PostPilot Daily'
```

To remove automatic startup, stop the task and run `Unregister-ScheduledTask -TaskName 'PostPilot Daily'`. Back up MongoDB and the server encryption key to preserve upload history and the saved connection.
