#!/bin/bash
set -e

# Configuration
PROJECT_ID=${GCP_PROJECT_ID:-"your-gcp-project"}
IMAGE_NAME="github-analyzer"
REGION="us-central1"

# Build TypeScript on host
echo "Building TypeScript..."
npm run build

# Build Docker image and push to GCR
docker build -t gcr.io/${PROJECT_ID}/${IMAGE_NAME}:latest .
docker push gcr.io/${PROJECT_ID}/${IMAGE_NAME}:latest

# Deploy to Cloud Run
gcloud run deploy ${IMAGE_NAME} \
  --image gcr.io/${PROJECT_ID}/${IMAGE_NAME}:latest \
  --platform managed \
  --region ${REGION} \
  --memory 2Gi \
  --timeout 600 \
  --max-instances 5 \
  --concurrency 1 \
  --set-env-vars "NODE_ENV=production" \
  --allow-unauthenticated

echo "Deployment complete!"
echo "Service URL: $(gcloud run services describe ${IMAGE_NAME} --region ${REGION} --format 'value(status.url)')"
