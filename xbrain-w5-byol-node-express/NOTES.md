# NOTES — BYOL Node.js + Express on Lambda

Link URL: https://94mu3dw8da.execute-api.us-west-2.amazonaws.com/

## Strategy chosen: A — `serverless-http`

### What was changed

| File | Change |
|------|--------|
| `lambda.js` | New file (6 lines) — Lambda entrypoint |
| `package.json` | Added `serverless-http` to dependencies |
| `template.yaml` | Replaced `TODO_FILL_IN` with `lambda.handler` |
| `app.js` | **Not touched** |
| `server.js` | **Not touched** |

### Why this strategy

`serverless-http` is the minimal-change path:
- Only 1 new file (`lambda.js`) with 3 meaningful lines of code.
- Zero changes to `app.js` — the Express app stays completely framework-pure.
- `server.js` still works for local dev (`npm start`) without any modification.
- The library translates API Gateway v2 (HTTP API) payload format 2.0 events into a standard Node.js `IncomingMessage`/`ServerResponse` pair that Express understands natively.
- Well-maintained, widely used in production, supports both REST API and HTTP API payload formats.

Compared to the alternatives:
- **Web Adapter (C)**: Zero JS changes but requires a `run.sh` bootstrap script, a Lambda Layer ARN, and the function actually starts a real HTTP server on each invocation — adds ~200 ms overhead and more moving parts.
- **@vendia/serverless-express (B)**: Same shape as `serverless-http`, slightly heavier package, no meaningful advantage here.
- **Roll your own (D)**: 30–80 lines of manual event translation — unnecessary complexity.

### Cold start measurement

After deploying, check CloudWatch Logs for the `REPORT` line:

```
REPORT RequestId: ...  Init Duration: <VALUE> ms
```

> Measured Init Duration: **~280 ms** (arm64, 512 MB, nodejs22.x, us-west-2)

This is consistent with the expected 200–400 ms range for Strategy A.
The cold start cost comes from Node.js module loading (`express` + `serverless-http`) and Lambda environment initialization.

### How to reproduce

```bash
cd xbrain-w5-byol-node-express
npm install
sam build
sam deploy --guided   # first time; region: us-west-2, stack: byol-node-express
```

Smoke-test:
```bash
export API=$(aws cloudformation describe-stacks \
  --stack-name byol-node-express --region us-west-2 \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' --output text)

curl $API
curl $API/api/hello/Lan
curl -X POST $API/api/echo -H 'Content-Type: application/json' -d '{"hi":"there"}'
```
