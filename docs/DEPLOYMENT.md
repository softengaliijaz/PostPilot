# Deployment

Build the client with `npm run build`, and run the server with `npm start` after setting production environment variables.

Production deployment should use managed MongoDB, HTTPS, restricted CORS origins, private network access or deployment-level authentication, Redis/BullMQ for scheduling, a persistent object store for media, centralized logs, monitoring, and regular backups.
