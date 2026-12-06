# LINE POC requirements

- The API MUST fail closed when LINE configuration is missing.
- The webhook MUST reject invalid signatures and deduplicate event keys.
- The status probe MUST use the registered Messaging API channel and return bot/quota/consumption data without secrets.
- LIFF MUST initialize only from a configured public LIFF ID and MUST NOT trust client identity for authorization.
- Mock approval fixtures MUST cover authorization, expiry and duplicate protection before provider delivery is enabled.
- No public tunnel, external channel mutation, production schema, business module, worker, queue or outbox is included.
