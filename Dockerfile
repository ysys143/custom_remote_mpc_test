# Stage 1: Builder - install and compile native modules (tree-sitter)
FROM node:20-slim AS builder

# Install build dependencies for tree-sitter native modules
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files and npm config
COPY package*.json ./
COPY .npmrc ./

# Install production dependencies (rebuilds native modules for Linux)
RUN npm ci --production

# Stage 2: Runtime - minimal image with pre-built code
FROM node:20-slim AS runtime

# Install git binary for simple-git
RUN apt-get update && apt-get install -y \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy pre-built dist from host (run `npm run build` before `docker build`)
COPY dist/ ./dist/

# Copy production node_modules with Linux-native binaries from builder
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./

# Create non-root user for security
RUN useradd -m -u 1001 appuser
USER appuser

# Environment
ENV NODE_ENV=production \
    PORT=8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:8080/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["node", "dist/index.js"]
