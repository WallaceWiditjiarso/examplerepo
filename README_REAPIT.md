# Reapit integration for the enquiry form

## What changed
- The `/api/contact` route now sends the enquiry to Reapit instead of MongoDB.
- The integration stores each submission as a Reapit `metadata` custom entity.
- A diagnostic endpoint is available at `/api/test`.

## Required environment variables
Copy `.env.example` to `.env.local` and fill in:

- `REAPIT_CLIENT_ID`
- `REAPIT_CLIENT_SECRET`
- `REAPIT_CUSTOMER_ID`
- `REAPIT_API_VERSION`
- `REAPIT_ENQUIRY_ENTITY_TYPE`

For sandbox testing, `REAPIT_CUSTOMER_ID=SBOX`.

## Local test endpoints
### 1. Check config only
GET `/api/test`

### 2. Check token/auth as well
GET `/api/test?checkReapit=true`

### 3. Submit an enquiry
POST `/api/contact`
Content-Type: `application/json`

Example body:
```json
{
  "name": "Wallace Widitjiarso",
  "email": "wallace@example.com",
  "phone": "+61 400 000 000",
  "propertyInterest": "off-plan",
  "investorType": "local",
  "message": "Interested in a 2 bedroom apartment."
}
```

## Notes
- This implementation uses Reapit's `metadata` endpoint as a safe generic store for website enquiries.
- If later you decide to map enquiries into a specific Reapit entity such as contacts or applicants, only the payload builder in `lib/reapit.ts` needs to change.
