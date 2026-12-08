# HOW TO USE

## Social Media Automation Platform

This document explains how to install, configure, run, and use the Social Media Automation Platform during development and after deployment.

---

## 1. Prerequisites

Ensure the following tools are installed:

- Node.js (LTS version)
- npm
- MongoDB
- Git
- Visual Studio Code
- GitHub Copilot (Agent Mode recommended)

Optional:

- Redis for background job processing.
- Docker Desktop for local development services.

---

## 2. Project Installation

Clone the repository or open the existing project folder.

Install root dependencies:

```bash
npm install
```

Install frontend dependencies:

```bash
cd client
npm install
cd ..
```

Install backend dependencies:

```bash
cd server
npm install
cd ..
```

---

## 3. Environment Configuration

Create `.env` files using the provided `.env.example` templates.

Configure all required environment variables before starting the application.

Typical configuration includes:

- MongoDB connection URI.
- Default timezone.
- Frontend URL.
- Backend API URL.
- Redis connection settings.
- Media storage configuration.
- Platform API credentials (when integrations are implemented).

**Security Rules:**

- Never hardcode secrets or credentials.
- Never commit `.env` files.
- Never expose backend environment variables to the frontend.
- Keep `.env.example` updated with variable names and placeholder values only.

---

## 4. Running the Application

Start both frontend and backend from the project root:

```bash
npm run dev
```

Alternatively, start them separately using their respective development scripts.

Frontend:

```bash
cd client
npm run dev
```

Backend:

```bash
cd server
npm run dev
```

---

## 5. Accessing the Application

Once the development servers are running:

- Open the frontend URL displayed in the terminal.
- The backend API runs on its configured port.
- Access the API health endpoint to verify backend availability.

---

## 6. Personal Workspace

The application is open and starts directly on the dashboard. Phase 1 is a single-user personal workspace with no login or account management.

---

## 7. Dashboard Navigation

The application provides the following main sections:

| Section            | Purpose                                    |
| ------------------ | ------------------------------------------ |
| Dashboard          | Overview of publishing activity            |
| Posts              | Create, edit, manage, and organize posts   |
| Calendar           | View and manage scheduled content          |
| Connected Accounts | Manage social media connections            |
| Media Library      | Upload and organize images and videos      |
| Publishing History | Track publishing activity and failures     |
| Analytics          | Review publishing statistics               |
| Notifications      | View important system notifications        |
| Settings           | Manage profile and application preferences |

---

## 8. Creating and Managing Posts

1. Navigate to Posts.
2. Select Create Post.
3. Enter the post title and caption.
4. Upload supported media.
5. Select the intended social media platforms and accounts.
6. Choose whether to save as a draft or schedule the post.
7. Review the content before saving.

Actual external publishing will become available as each social media integration is implemented.

---

## 9. Scheduling Posts

1. Open the Content Calendar.
2. Select a date and time.
3. Create or select a post.
4. Configure the publishing details.
5. Save the scheduled post.
6. Monitor its status through the calendar and publishing history.

Scheduling uses timezone-aware date handling.

---

## 10. Social Media Account Connections

The platform is designed to support:

- Facebook
- Instagram
- TikTok
- LinkedIn

Facebook is the first integration implemented. Configure `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_REDIRECT_URI`, and `TOKEN_ENCRYPTION_KEY`, then open Connected Accounts and select Connect Facebook.

The server handles the OAuth callback and stores encrypted Page tokens. Instagram, TikTok, and LinkedIn remain Coming Soon until their approved implementation phases.

Platform connections and publishing capabilities will become available progressively as their respective development phases are completed.

Never manually enter access tokens into frontend forms or expose them through API responses.

---

## 11. Development Phases

Development follows this sequence:

| Phase   | Implementation                            |
| ------- | ----------------------------------------- |
| Phase 1 | UI, backend, database, and configurations |
| Phase 2 | Facebook integration                      |
| Phase 3 | Instagram integration                     |
| Phase 4 | TikTok integration                        |
| Phase 5 | LinkedIn integration                      |

Each phase must be tested and approved before proceeding to the next.

---

## 12. Development Guidelines

Before modifying the application:

1. Read `README.md`.
2. Read `docs/PRD.md`.
3. Read `docs/ARCHITECTURE.md`.
4. Read `docs/SKILLS.md`.
5. Read `docs/UI.md`.
6. Review other relevant documentation.

Follow the established architecture and coding conventions.

Do not introduce unnecessary dependencies, duplicate functionality, or break existing features.

Update documentation whenever significant functionality or architecture changes.

---

## 13. Troubleshooting

### MongoDB Connection Issues

- Verify MongoDB is running.
- Check the connection URI in `.env`.
- Verify database credentials and network access.

### Frontend API Errors

- Verify the backend server is running.
- Check the configured API base URL.
- Verify CORS configuration.

### Access Issues

- Verify frontend and backend origins.
- Check CORS configuration.
- For remote or shared deployments, place the application behind an authenticated reverse proxy or private network.

### Media Upload Issues

- Verify supported MIME types.
- Ensure the file does not exceed 25 MB.
- Check upload directory permissions and storage configuration.

### Scheduling Issues

- Verify timezone configuration.
- Check Redis availability if background queues are enabled.
- Review scheduled job logs.

---

## 14. Production Deployment

Before deploying:

- Configure production environment variables.
- Use HTTPS.
- Configure production MongoDB.
- Configure Redis if required.
- Configure persistent media storage.
- Build and test the frontend.
- Configure backend hosting.
- Configure CORS for production domains.
- Test scheduling and background jobs.
- Enable application monitoring and logging.

Never use development credentials in production.

---

## 15. Important Notes

- Only implemented features should be considered functional.
- Future integrations must use official platform APIs.
- Publishing availability depends on platform permissions and account eligibility.
- API credentials must remain confidential.
- Database operations must remain scoped to the personal workspace.
- All scheduled publishing operations must be monitored and logged.

**Development principle:** Maintain clean architecture, secure configurations, reliable publishing workflows, responsive UI, and comprehensive documentation throughout the project lifecycle.
