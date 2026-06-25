# LegacyNotes - Brownfield Starter App

A deliberately imperfect notes API for AI-DLC brownfield workshop exercises.

## Purpose

This app simulates a "legacy" startup codebase with:
- Working functionality (it runs!)
- Intentional security gaps (for Security Agent to find)
- Missing best practices (for AI-DLC to improve)
- No tests (for Autonomous Agent to add)

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ API Gateway │────▶│   Lambda    │────▶│  DynamoDB   │
│   (REST)    │     │  (Node 18)  │     │ (Notes tbl) │
└─────────────┘     └─────────────┘     └─────────────┘
```

## Intentional Issues (Don't Fix Before Workshop!)

| Issue | Category | Severity | Where |
|-------|----------|----------|-------|
| No authentication | Auth | Critical | All endpoints |
| No input validation | Input | High | POST /notes |
| User data in logs | PII | High | handler.js:15 |
| Hardcoded table name | Config | Medium | handler.js:5 |
| No error handling | Reliability | Medium | All functions |
| String concat in query | Injection | High | handler.js:45 |
| Outdated dependencies | Supply Chain | Medium | package.json |
| No HTTPS enforcement | Transport | Medium | template.yaml |

## Quick Deploy (5 minutes)

### Prerequisites
- AWS CLI configured with credentials
- SAM CLI installed (`brew install aws-sam-cli` or equivalent)

### Deploy

```bash
cd curriculum/labs/brownfield-starter

# Build
sam build

# Deploy (first time - interactive)
sam deploy --guided

# Deploy (subsequent - uses saved config)
sam deploy
```

### Deployment Prompts (first time)

```
Stack Name: legacynotes-workshop
AWS Region: [your-region]
Confirm changes before deploy: N
Allow SAM CLI IAM role creation: Y
Disable rollback: N
Save arguments to configuration file: Y
```

### Get API URL

After deploy, note the output:
```
Outputs:
ApiUrl: https://xxxxxxxx.execute-api.region.amazonaws.com/Prod/
```

## Test the API

```bash
# Set your API URL
export API_URL="https://xxxxxxxx.execute-api.region.amazonaws.com/Prod"

# Create a note
curl -X POST $API_URL/notes \
  -H "Content-Type: application/json" \
  -d '{"title": "My Note", "content": "Hello world"}'

# List notes
curl $API_URL/notes

# Get specific note (use ID from create response)
curl $API_URL/notes/{id}

# Delete note
curl -X DELETE $API_URL/notes/{id}
```

## Cleanup

```bash
sam delete --stack-name legacynotes-workshop
```

## Workshop Usage

1. Deploy this app (5 min)
2. Clone to your workshop repo
3. Use AI-DLC to reverse engineer and understand
4. Security Agent will find the intentional issues
5. Improve with Kiro + Autonomous Agent

## Files

```
brownfield-starter/
├── README.md           # This file
├── template.yaml       # SAM/CloudFormation template
├── src/
│   ├── handler.js      # Lambda handler (intentionally flawed)
│   └── package.json    # Dependencies (intentionally outdated)
└── events/
    └── test-event.json # Sample test event
```
