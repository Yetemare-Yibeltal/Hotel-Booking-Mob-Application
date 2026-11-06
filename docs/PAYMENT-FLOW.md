# Payment Flow

Currency: **ETB**. Amounts are stored as integer santim. The backend calculates every price; the mobile app never sends a price.

Booking status and payment status are separate fields.

## 1. Supported payment methods

| #   | Method                                                                   | Type      | Confirmation                                          | Phase   | Needs provider approval |
| --- | ------------------------------------------------------------------------ | --------- | ----------------------------------------------------- | ------- | ----------------------- |
| 1   | Pay at hotel                                                             | Offline   | Reception records cash/POS payment                    | MVP     | No                      |
| 2   | Bank transfer (CBE, Awash, Abyssinia, Dashen, Amhara and others)         | Manual    | Customer uploads reference/screenshot, staff verifies | MVP     | No                      |
| 3   | Mobile banking transfer (CBE Mobile Banking, other bank apps)            | Manual    | Same as method 2                                      | MVP     | No                      |
| 4   | Wallet transfer (Telebirr, CBE Birr) to hotel number                     | Manual    | Same as method 2                                      | MVP     | No                      |
| 5   | Online checkout via aggregator (Chapa): Telebirr, CBE Birr, bank, others | Automatic | Server verification and signed webhook                | Phase 9 | Yes (sandbox is quick)  |
| 6   | Direct Telebirr merchant API                                             | Automatic | Provider webhook                                      | V3      | Yes                     |
| 7   | Direct CBE Birr merchant API                                             | Automatic | Provider webhook                                      | V3      | Yes                     |
| 8   | Cards (Visa/Mastercard)                                                  | Automatic | Through aggregator                                    | V3      | Yes                     |

Methods 2, 3 and 4 are all "manual transfer" in the code: one flow, different labels and account details per hotel.

The exact methods Chapa offers, fees and settlement time change. Read Chapa's official documentation and your merchant agreement before launch. Do not copy numbers from blogs.

## 2. Manual transfer flow (MVP)

1. Customer chooses _Bank / Mobile banking transfer_.
2. App shows the hotel's receiving accounts (bank name, account name, account number, wallet number) and the exact amount and booking reference.
3. Booking becomes `AWAITING_PAYMENT`; a hold keeps the room for the hotel-configured time (default placeholder: 6 hours).
4. Customer pays in their banking app, returns, enters the transaction reference and uploads a screenshot.
5. Payment becomes `PENDING`. Hotel staff with the accountant or receptionist permission see it in the dashboard.
6. Staff compare amount, account, date and reference with the hotel's bank statement or SMS.
7. Staff press **Verify** (payment `PAID`, booking `CONFIRMED`) or **Reject** with a reason (customer is notified).
8. If nobody verifies before the hold expires, booking becomes `EXPIRED` and the room returns to inventory. Staff can still reopen it if the money truly arrived.

Rules:

- A transaction reference can be used only once per hotel (unique constraint).
- Screenshots are evidence only, never proof by themselves.
- Every verify/reject action is written to the audit log with the staff user.
- Instructions, errors and notifications appear in the customer's language (English or Amharic). Bank names, account numbers and amounts are never translated or reformatted.

## 3. Pay-at-hotel flow (MVP)

1. Hotel setting decides if pay-at-hotel is allowed and whether a deposit is required.
2. No deposit: booking is `CONFIRMED`, payment `PENDING`, balance equals total.
3. Deposit required: customer pays deposit using method 2 to 5; booking confirms after the deposit is verified.
4. At check-in or check-out, reception records the payment; payment becomes `PAID` or `PARTIALLY_PAID`.
5. Receipt is generated for each recorded payment.

## 4. Online checkout flow (Chapa, Phase 9)

```
App -> API: create booking + choose "online"
API -> DB : lock inventory, create hold, create payment (INITIATED) with unique tx_ref
API -> Chapa: initialize transaction (amount from DB, tx_ref, return URL)
API -> App: checkout URL
App -> opens Chapa checkout in an in-app browser
Chapa -> API: signed webhook
API: verify signature, check event not already processed, call Chapa "verify" endpoint
API: amount and currency match? yes -> PAID, booking CONFIRMED, notify customer
App returns -> asks API for booking status (API is the only source of truth)
```

Rules:

- Never trust the app's "payment succeeded" message.
- Store each webhook event id; a repeated event is acknowledged and ignored.
- If the customer closes the app after paying, the webhook still confirms the booking.
- If the amount differs, mark payment for manual review; do not confirm.
- Keep Chapa secret keys only in server environment variables.
- Never store card data.

## 5. Payment statuses

`INITIATED`, `PENDING`, `AUTHORIZED`, `PAID`, `PARTIALLY_PAID`, `FAILED`, `CANCELLED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`

## 6. Who receives the money (business decision)

| Model                         | Meaning                                               | Recommendation                           |
| ----------------------------- | ----------------------------------------------------- | ---------------------------------------- |
| Hotel receives directly       | Each hotel has its own bank/wallet or gateway account | Use for the pilot                        |
| Platform collects and settles | Platform account receives, then pays hotels           | Needs legal and accounting review; later |

The pilot uses the first model. Do not build payment splitting until a provider confirms it in writing.

## 7. Refunds

- Policy snapshot on each booking decides the refundable amount.
- Refund record: amount, reason, method, status, approver.
- Manual-transfer payments: accountant sends money back by the same channel and records the reference.
- Gateway payments: use provider refund support if available; otherwise treat as manual and record it.

## 8. Provider adapter contract

Every provider implements:

```ts
interface PaymentProvider {
  code: string
  initialize(input: InitPaymentInput): Promise<InitPaymentResult>
  verify(txRef: string): Promise<VerifyResult>
  verifyWebhook(headers: Headers, rawBody: Buffer): boolean
  refund?(input: RefundInput): Promise<RefundResult>
}
```

Manual transfer and pay-at-hotel are adapters too (they have no `initialize` URL), so booking code never needs to know the method.

## 9. Tests required before real money

- Same webhook sent twice.
- Payment succeeded, app disconnected.
- Wrong amount or currency.
- Two customers submit the same transfer reference.
- Hold expires while payment is pending verification.
- Staff of hotel A cannot verify payments of hotel B.
