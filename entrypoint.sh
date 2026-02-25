#!/bin/sh
set -e

# Ensure content directories exist and are writable by the nextjs user.
# This runs as root so it works even when a volume is mounted over /app/content.
mkdir -p /app/content/posts /app/content/media/uploads
chown -R nextjs:nodejs /app/content
chmod -R u+rwX /app/content

# Hand off to the actual server process as the nextjs user
exec su-exec nextjs node server.js
