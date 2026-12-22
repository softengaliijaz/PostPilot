# Running the daily queue

Open [Daily queue](http://127.0.0.1:5000/daily) on the host. The Windows scheduled task **PostPilot Daily** starts at sign-in. Keep Windows signed in, the computer awake, MongoDB running and the content drive online. You can close the browser. The API binds to loopback and has no user login. Keep it private.

## One-time account setup

1. Connect Facebook, Instagram, TikTok and LinkedIn under one [Upload-Post profile](https://app.upload-post.com/). Pin your intended Facebook and LinkedIn company Pages. Verify the provider plan covers four video submissions per day and media history. Publication sends MP4 files and captions to this service. Account visibility settings apply.
2. In Daily queue enter the profile username, numeric LinkedIn organization ID matching the pinned Page and API key. Click **Scan upload history**. The key is encrypted in MongoDB using TOKEN_ENCRYPTION_KEY. Keep that key in server/.env and back it up securely.
3. Review the four accounts and next videos. Expand any episode to preview the video, switch captions, open a published link or correct a missed match with **Already posted**. The first two standalone packs include approval notes. Check them before enabling delivery.
4. Choose a time and click **Start publishing**. The default is 09:00 Asia/Karachi. Starting after that time can publish immediately. Pause stops new submissions. A provider request already in progress may finish.

## How it resumes

Every five minutes the service scans CONTENT_ROOT (default E:\TechSolNexa) for numbered MP4s in reels-social-media and social-series/series-NN-\* folders. It reads the adjacent social-captions, posting-pack and legacy reel 3 files. Original files stay in place. Only the numbered finished MP4s are queued. Episode numbers are permanent identifiers. Replacing the file does not reset upload history.

The worker checks available [media history](https://docs.upload-post.com/api/instagram-media/) for all four platforms before starting a new day. It compares normalized captions, including older posting copy, ignoring hashtag, case and punctuation differences. Unique exact matches of at least 40 characters and matching prefixes of at least 90 characters count. Private, edited, missing or truncated captions can be missed. Similar captions can match the wrong post. LinkedIn supports up to 100 recent organization posts and no personal profile history. The list remembers confirmed results even when they leave the remote history window.

Each platform starts with its first missing standalone reel, then moves through series and day numbers. No catch-up batches for missed dates. If a library video was posted on that platform today, its next new item waits until tomorrow. An empty queue waits for more files. Manual drafts, the manual Facebook scheduler and the Media Library are separate.

## Recovery

- A history error prevents new daily selections. Verify the connection and Page permissions. Pause and sync again to refresh or rotate an API key for the same accounts.
- The service checks asynchronous [uploads](https://docs.upload-post.com/api/upload-video/) by request ID. Rate limits and missing files have bounded retries. Uncertain results are polled up to 60 times. Drafts and unconfirmed outcomes need review. A failed episode holds that platform in order.
- Pause and sync, then open the affected video. Check the provider request and the platform before choosing **Retry this upload**. Resume to dispatch the retry. If already live, use **Already posted** instead.
- Stop the local host with `Stop-ScheduledTask -TaskName 'PostPilot Daily'` and start it with `Start-ScheduledTask -TaskName 'PostPilot Daily'`. To remove autostart, stop it and run `Unregister-ScheduledTask -TaskName 'PostPilot Daily'`. Back up MongoDB with the server key to preserve progress.
