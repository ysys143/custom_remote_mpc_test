# GitHub Analyzer MCP Server - Deployment Guide

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed and running
- [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install) installed
- A GCP project with Cloud Run API enabled
- Authenticated with GCP (`gcloud auth login`)

## Authentication Setup

```bash
# Login to GCP
gcloud auth login

# Set your project
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable run.googleapis.com containerregistry.googleapis.com

# Configure Docker for GCR
gcloud auth configure-docker
```

## Build Locally

TypeScript is compiled on the host; Docker handles native module compilation for Linux:

```bash
# 1. Build TypeScript
npm run build

# 2. Build Docker image (compiles tree-sitter native modules for Linux)
docker build -t github-analyzer .
```

## Run Locally

```bash
docker run -p 8080:8080 github-analyzer:latest
```

Verify the server is running:

```bash
curl http://localhost:8080/health
# Expected: {"status":"ok"}
```

## Deploy to Cloud Run

Set your GCP project ID and run the deploy script:

```bash
GCP_PROJECT_ID=your-project ./deploy.sh
```

## Verify Deployment

After deployment, the script prints the service URL. Verify with:

```bash
curl https://CLOUD_RUN_URL/health
# Expected: {"status":"ok"}
```

## Usage in Claude

Configure your MCP client to connect to the deployed server:

- **Server URL:** `https://github-analyzer-xxx.run.app/sse`
- **Authentication:** Bearer token in the `Authorization` header
- **Transport:** SSE (Server-Sent Events)

Example MCP client configuration:

```json
{
  "mcpServers": {
    "github-analyzer": {
      "url": "https://github-analyzer-xxx.run.app/sse",
      "headers": {
        "Authorization": "Bearer YOUR_GITHUB_TOKEN"
      }
    }
  }
}
```

## Configuration

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `PORT` | `8080` | Server listen port |
| `NODE_ENV` | `production` | Node environment |

## Troubleshooting

- **Health check fails:** Ensure the container starts within 5 seconds and `/health` returns 200.
- **tree-sitter errors:** The Docker build installs native build tools (python3, make, g++) to compile tree-sitter bindings. If builds fail, check that `npm ci` completes in the builder stage.
- **Git operations fail:** The runtime image includes `git` for `simple-git` operations. Verify with `docker exec <container> git --version`.
