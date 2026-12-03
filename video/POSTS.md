# Elvarq launch posts

Each post pairs with one video in `out/`. Replace `[link]` with the public URL once the domain is final.
Character counts are for X (limit 280). The token ticker is **$ELQ**; posts use it as a cashtag only, without claims about token utility.

---

## X profile

| Field | Value |
|---|---|
| Name | Elvarq 👻 |
| Bio | ask anything, unseen. 👻 Private AI copilot for Hyperliquid & Elysium traders. Your wallet, IP and device never reach the model. $ELQ |
| Location | Elysium · chain 99901 |
| Website | [link] |
| Profile photo | `out/brand/elvarq-x-avatar.png` |
| Header | `out/brand/elvarq-x-banner.png` |
| Pinned post | Launch thread (section 1) |

Alternative bios:
- Private AI for Hyperliquid & Elysium. Live funding, positions & token checks. Identity stripped, receipt on every answer. Chain 99901 · $ELQ 👻
- Your edge stays yours. 👻 The private AI layer for Hyperliquid & Elysium traders. $ELQ

---

## 1. Intro video: `elvarq-intro.mp4` (43s)

### X: launch thread

**1/**
Every question you ask an AI also says who you are.

Your wallet. Your IP. Your device.

Meet Elvarq, the private AI layer for Hyperliquid and Elysium.

ask anything, unseen. 👻
[video: elvarq-intro.mp4]

**2/**
Your wallet, IP, device and user ID are stripped on our server before your question goes anywhere.

Every request goes out under one shared key, to providers that don't store or train on prompts.

Only the question leaves. Nothing in it points back to you.

**3/**
Answers are built from live data, not model memory.

Four read-only tools:
· hl_market: price, OI, volume, funding
· hl_funding_history: streaks and flips
· hl_positions: who's positioned, and where they get liquidated
· ely_token: on-chain risk for Elysium tokens

**4/**
Every answer comes with a receipt: the generation ID, exact token counts and cost.

One click puts it next to OpenRouter's own record for the same generation, so you can check the bill yourself.

**5/**
Built on Elysium (chain 99901, gas in HYPE).

· Sign in with your wallet, with no email or password
· Top up with a plain HYPE transfer, with no contract approvals
· Paste any launchpad token and get 7 on-chain checks

**6/**
Trust nothing. Verify everything.

Prompts stored: none
Server log: route · status · ms
Trading access: none

Chats stay in your browser.

Elvarq · $ELQ
[link]

### Single post (short)

Every question you ask an AI also says who you are.

Elvarq strips your wallet, IP and device before the question leaves our server, then answers with live Hyperliquid and Elysium data and puts a receipt on every answer.

ask anything, unseen. 👻 $ELQ [link]

### Community announcement (Telegram / Discord)

> **👻 Introducing Elvarq ($ELQ): ask anything, unseen.**
>
> Elvarq is a private AI copilot for Hyperliquid and Elysium traders.
>
> **Private by design.** Your wallet, IP, device and user ID are removed on our server before anything reaches a model. Every request uses one shared key, and only zero-retention providers are used. Chat history lives in your browser, not on our servers.
>
> **Real data.** Read-only tools pull funding, open interest, the largest positions and token risk at the moment you ask. The raw data sits next to every answer.
>
> **Verifiable.** Every answer carries a receipt (generation ID, tokens and cost) that you can check against OpenRouter's own record.
>
> **Native to Elysium.** Sign in with your wallet, top up with HYPE on chain 99901, and check any launchpad token before you ape.
>
> Watch the 43-second intro above, and the four tech explainers are coming this week.
> 👉 [link]

### YouTube / website

**Title:** Elvarq: private AI for Hyperliquid & Elysium traders (43s intro)

**Description:**
Every question you ask an AI also says who you are. Elvarq removes your wallet, IP and device before your question leaves our server. It answers with live Hyperliquid and Elysium data and attaches a verifiable receipt to every answer.

00:00 The problem
00:09 ask anything, unseen
00:14 Identity stripping
00:19 Live tools
00:24 Receipts
00:29 Built on Elysium
00:35 Trust nothing, verify everything

---

## 2. Tech explainer 01: `elvarq-01-identity-stripping.mp4` (36s)

### X post

How does Elvarq keep your questions anonymous? 🧵👇 (36s)

1. You ask from your browser
2. Our server removes your wallet, IP, device and user ID
3. One shared key for everyone
4. Zero-retention provider: `data_collection: "deny"`

Only the question leaves. [link]

### X thread add-on

The honest limit: stripping hides *who* asked, not *what* you wrote.

The model reads your question to answer it. Don't paste your own address or name into it.

We'd rather tell you than pretend otherwise.

### Technical post (LinkedIn / Mirror / blog intro)

**Elvarq tech 01: identity stripping**

Most AI apps forward far more than your prompt: account IDs, wallet addresses, `x-forwarded-for` and the user agent. Over time, a provider can link your questions into a profile.

Elvarq builds every upstream request from scratch on the server:

- **Dropped before routing:** wallet address, IP address, device / user agent, and user ID
- **Shared credentials:** every request uses the same provider key, so nothing groups your questions together
- **Zero retention:** requests set `provider.data_collection: "deny"`, so the router only uses providers that don't store or train on prompts
- **Local history:** your chats stay in your browser, and our server keeps only billing records

You can watch it happen in the request inspector on the landing page, where the identity fields drop out one by one.

---

## 3. Tech explainer 02: `elvarq-02-live-tools.mp4` (37s)

### X post

AI models remember the past. Markets don't wait.

Elvarq answers from four read-only tools that fetch Hyperliquid and Elysium data at the moment you ask:

`hl_market` · `hl_funding_history` · `hl_positions` · `ely_token`

The raw data sits next to every answer, so you can check the numbers. [link]

### Example post

"ETH funding just flipped. Who's positioned?"

What happens in Elvarq:
→ calls `hl_funding_history("ETH")`
→ calls `hl_positions("ETH")`
→ answers with the streak, annualised rate, and long/short split
→ shows the raw tables underneath

Every tool reads. None can sign or trade.

---

## 4. Tech explainer 03: `elvarq-03-receipts.mp4` (38s)

### X post

Don't trust the bill. Check it.

Every Elvarq answer carries a receipt:
· generation ID
· exact tokens in and out
· cost the provider reported

One click compares it with OpenRouter's own record for the same ID. ✓ [link]

### Detail post

How a Elvarq receipt adds up (Claude Haiku 5.5, $1/M in, $5/M out):

1,800 in × $1/M = $0.00180
420 out × $5/M = $0.00210
**Total: $0.0039**

What we keep: the receipt (model, tokens, cost, time and generation ID).
What we don't keep: your question, your chat history, your IP.

The bill, never the conversation.

---

## 5. Tech explainer 04: `elvarq-04-elysium.mp4` (47s)

### X post

Elvarq is built on Elysium. ⛓️

· Chain 99901, gas in HYPE
· Sign in with your wallet. It doesn't send a transaction or cost gas
· Top up with a plain HYPE transfer to the vault, with no approvals
· Seven on-chain checks for any launchpad token

[link]

### Token check post

Before you ape an Elysium launchpad token, paste the address into Elvarq:

✅ Liquidity locked
✅ Supply fixed
⚠️ Owner powers
✅ Trading tax
⚠️ Holder concentration
⚠️ Launch sniping
✅ Creator selling

Score 70/100: Caution.

Read-only, no wallet needed, shareable link.
The score describes the contract, not the price. Not financial advice.

### Community announcement

> **⛓️ Elvarq on Elysium**
>
> **Sign in with your wallet.** You sign one SIWE message on chain 99901, with no email, no password and no gas.
> **Top up with HYPE.** Send a plain transfer to the Elvarq vault, and it's credited to the wallet that sent it. There are no contract approvals.
> **Check any token.** `/check 0x…` in chat, or use the standalone token page. It runs seven contract and holder checks and gives a plain-language verdict.
>
> 👉 [link]

---

## Posting schedule (suggested)

| Day | Post | Video |
|---|---|---|
| Day 1 | Launch thread + community announcement | `elvarq-intro.mp4` |
| Day 2 | Identity stripping | `elvarq-01-identity-stripping.mp4` |
| Day 3 | Live tools | `elvarq-02-live-tools.mp4` |
| Day 4 | Receipts | `elvarq-03-receipts.mp4` |
| Day 5 | Elysium + token check | `elvarq-04-elysium.mp4` |

Cashtag: add **$ELQ** to every X post (one per post is enough).
Hashtags (use 1–2, not all): #Elvarq #Hyperliquid #Elysium #HYPE #AI #Privacy
