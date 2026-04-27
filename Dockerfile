# ===== Stage 1: Dependencies =====
FROM node:22-alpine AS deps
WORKDIR /app

# Install build tools for native modules (sqlite3)
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

# ===== Stage 2: Production =====
FROM node:22-alpine AS production

# Security: run as non-root user
RUN addgroup -g 1001 -S appgroup && \
    adduser -S appuser -u 1001 -G appgroup

WORKDIR /app

# Copy dependencies from deps stage (no build tools needed here)
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY src/ ./src/
COPY package.json ./

# Create directory for SQLite database
RUN mkdir -p /etc/todos && chown -R appuser:appgroup /etc/todos

# Set environment variables
ENV NODE_ENV=production
ENV SQLITE_DB_LOCATION=/etc/todos/todo.db

# Expose port
EXPOSE 3000

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/items || exit 1

# Start the application
CMD ["node", "src/index.js"]
