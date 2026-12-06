# POC: poc-line-integration

## Status

Implemented locally; live-provider checks blocked by missing local LINE environment variables. Awaiting integration review.

## Local endpoints

- API: `http://localhost:4000`
- Health: `GET /health`
- LINE status: `GET /api/v1/line/status`
- Webhook: `POST /api/v1/line/webhook`
- LIFF: `http://localhost:3001/`

No public tunnel or external LINE channel setting was changed.
