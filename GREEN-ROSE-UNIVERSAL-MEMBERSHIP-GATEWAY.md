# Green Rose Universal Membership Gateway Standard

Status: approved product rule; implementation and production enforcement are not yet complete.

## 1. Public and member areas

- The Green Rose Headquarters landing page is public and may be viewed without an account.
- Every Green Rose-owned destination deeper than Headquarters requires a free, verified Green Rose membership before protected content is served.
- This rule applies to navigation clicks, bookmarked URLs, direct links, embedded app routes, and protected media/API requests. A hidden page or client-side redirect alone is not access control.
- Third-party destinations are outside this gateway unless Green Rose controls their hosting or has an integration that can enforce the same identity.

## 2. One shared membership

- Use the existing Firebase Authentication project `ccc-cosmic-broadcast-network` and its existing email/password identity provider. Do not create a separate account database for each application.
- Registration is free and requires email verification.
- Existing verified members sign in with the same account across all Green Rose applications.
- Use Firebase Auth's persistent browser session so members are remembered on that device/browser until they sign out, the session is cleared, or the provider requires reauthentication.
- Provide password reset, resend-verification, refresh-verification, and sign-out flows.
- Membership must not automatically subscribe anyone to marketing or announcement email. Any mailing-list consent is separate, optional, and explicit.

## 3. Gateway experience

- Show one consistent Green Rose-branded gateway when a visitor requests a protected destination without a verified session.
- Preserve the originally requested destination and return the member there after successful verification/sign-in.
- Explain in plain language that membership is free and email verification is required.
- Keep the flow mobile-friendly, accessible, and simple. Do not make visitors search for separate app accounts.
- If a signed-in account is not email-verified, show clear verification instructions and a resend action rather than granting access.

## 4. Required security architecture

- A trusted server-side edge/backend must verify Firebase ID-token signatures and claims, including issuer, audience/project, expiry, subject, and `email_verified === true`, before serving protected HTML, data, media, or API responses.
- Cache public Headquarters assets separately. Protected responses must not be publicly cacheable or leak through an alternate origin.
- GitHub Pages source URLs, preview URLs, direct asset URLs, and alternate hostnames must not provide a bypass to protected content. If an origin remains publicly reachable, it must contain no protected content or confidential member data.
- Never place Firebase service-account credentials, signing secrets, Cloudflare API tokens, or other privileged secrets in browser code or the public repository.
- The existing `admin-comptroller` Cloudflare Worker is an administrator-only private-intake service. It is not the public membership gateway and must not be repurposed as one.
- Fail closed: if token verification or the membership service is unavailable, do not serve protected content.
- Apply appropriate rate limiting, secure headers, origin controls, and privacy-conscious logging. Do not log passwords or raw ID tokens.

## 5. Rollout order

1. Confirm domain/DNS control, Cloudflare proxy/Worker routing capability, Firebase authorized domains, and the current production hosting/origin topology.
2. Implement and test the shared Firebase sign-in/registration gateway.
3. Implement a separate member-authenticated edge Worker or equivalent trusted backend that verifies Firebase tokens.
4. Put every Green Rose-owned protected destination behind that enforcement layer and remove public-origin bypasses.
5. Test unauthenticated, verified, unverified, expired-session, sign-out, direct-link, alternate-host, and service-outage cases.
6. Only after those tests pass, update Headquarters links and flyer-facing instructions to direct visitors to the production gateway.

## 6. Existing implementation notes

- `cosmic-poetry-slam/membership.js` currently contains an app-specific Firebase email/password flow and uses the shared Firebase project. It is a useful reference, not proof that every app is protected.
- The current Cosmic Jukebox and other GitHub Pages destinations are static public sites. Adding a client-side check to those pages would improve the visitor experience but would not meet the security requirement above.
- Do not announce that universal membership enforcement is live until the edge/backend routing and bypass tests are complete.

## 7. Acceptance criteria

A release is complete only when all of the following are true:

- Headquarters loads publicly.
- Every Green Rose-owned protected destination requires one verified shared account.
- New members can register for free and verify by email.
- Existing verified members can enter without registering again.
- A returning member on the same browser/device is remembered.
- Direct URLs and alternate origins cannot bypass the gate.
- The visitor returns to the originally requested destination after sign-in.
- Sign-out removes access on the next protected request.
- Marketing email remains opt-in and separate from membership.
