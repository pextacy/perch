# PRD — Perch

> A swipe-based mobile job marketplace. Job seekers swipe through real job postings;
> employers swipe through interested candidates. A mutual right-swipe creates a match and
> opens a chat. Think Bumble mechanics applied to hiring.
>
> **Brand:** _Perch_ — like a bird settling onto the right branch, the app is about landing in
> the right role (and the right candidate landing with you). Tagline: **"Find your perch."**

| Field        | Value                                               |
| ------------ | --------------------------------------------------- |
| Document     | Product Requirements Document                       |
| Version      | 1.0                                                 |
| Status       | Draft for build                                     |
| Platform     | Mobile only (iOS + Android via Expo / React Native) |
| Last updated | 2026-06-19                                          |

---

## 1. Vision

Job search today is asymmetric and noisy: seekers blast applications into a void, employers
drown in irrelevant CVs, and most contact ends in silence. Perch turns discovery into fast,
single-tap decisions and only opens a conversation when **both sides** have expressed interest.
The result is a smaller number of higher-intent connections instead of a flood of dead-end
applications.

**One-liner:** Find your perch — mutual-interest hiring: swipe, match, talk.

---

## 2. Problem

- Seekers apply to dozens of roles and rarely hear back; effort is wasted on roles they were
  never a fit for.
- Employers receive high volumes of unqualified applications and spend hours filtering.
- Existing job boards are one-directional: applying does not signal that the employer is
  interested, so most applications go unanswered.
- Long-form listings make it hard to decide quickly whether a role is worth pursuing.

## 3. Goals & non-goals

**Goals**

- Make the decision to pursue (or skip) a role take a few seconds.
- Guarantee that every open conversation has interest from both sides.
- Surface the elimination-critical facts (pay, work type, seniority) up front.
- Reach marketplace liquidity in one narrow segment before expanding.

**Non-goals (for this version)**

- Not a full ATS / applicant tracking system for large enterprises.
- Not a freelance/gig-task marketplace (no per-task bidding).
- Not a professional social network (no feed, no posts, no followers).
- No web app in v1. Mobile only.

---

## 4. Users & personas

### 4.1 Seeker — "Deniz", 26, junior–mid professional

Actively or passively looking. Wants relevant roles without writing cover letters, wants to
know pay and work type before investing time, hates being ghosted.

### 4.2 Employer / recruiter — "Selin", in-house recruiter

Posts roles, wants pre-qualified candidates who are genuinely interested, wants fewer but better
conversations, needs to move fast on good candidates.

---

## 5. Value proposition

| Side     | What they get                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| Seeker   | Fast, relevant discovery; pay/work-type visible up front; only matched employers can reach them; no photo bias. |
| Employer | Candidates who already opted in; quality over volume; lightweight posting; fast match-to-chat.                  |

---

## 6. Core concept & rules

1. **Two-sided swipe.** Seekers swipe job cards. Employers swipe interested-candidate cards.
2. **Mutual match.** A match is created only when both sides swipe right on each other.
3. **Seeker messages first (Bumble-style).** When a match is created, the seeker opens the
   conversation. This keeps the employer inbox clean and reflects the seeker's higher intent.
4. **No photos on seeker cards.** To reduce bias and legal exposure, seeker cards lead with
   skills, experience, and fit — never a profile photo. (Key deliberate departure from dating apps.)
5. **Elimination facts up front.** Salary range, work type, and seniority appear on the card face.
6. **Ghost mitigation.** Matches carry an expiry timer; response-time behavior is surfaced as a badge.

### Swipe gestures

- Swipe right / tap ✓ = **Interested**
- Swipe left / tap ✕ = **Pass**
- Swipe up / tap ★ = **Priority interest** (limited daily quantity)
- Undo last action (limited for free users)

---

## 7. Differentiators vs. dating apps

| Dating norm        | Perch choice                             | Why                                 |
| ------------------ | ---------------------------------------- | ----------------------------------- |
| Photo-first cards  | Skills/experience-first, no seeker photo | Reduce hiring bias + legal risk     |
| Symmetric interest | Asymmetric (seeker-first messaging)      | Matches real hiring intent          |
| Ghosting tolerated | Expiry + response badges                 | Ghosting is more damaging in hiring |
| Vibe-based         | Fact-based (pay, work type, seniority)   | Faster, more honest filtering       |

---

## 8. Features (MVP) with priority

Priority: **P0** = must ship in MVP, **P1** = fast-follow, **P2** = later.

| #   | Feature                                                                                          | Priority |
| --- | ------------------------------------------------------------------------------------------------ | -------- |
| F1  | Email/phone auth + role selection (seeker/employer)                                              | P0       |
| F2  | Seeker onboarding & profile (headline, skills, experience, salary expectation, work pref, links) | P0       |
| F3  | Employer onboarding + company verification                                                       | P0       |
| F4  | Job posting creation/edit (employer)                                                             | P0       |
| F5  | Swipe deck — seeker swipes jobs                                                                  | P0       |
| F6  | Swipe deck — employer swipes interested candidates                                               | P0       |
| F7  | Real fit score (computed, never faked)                                                           | P0       |
| F8  | Mutual match detection + match screen                                                            | P0       |
| F9  | Realtime chat (seeker-first)                                                                     | P0       |
| F10 | Filters (role, location, salary, work type, seniority)                                           | P0       |
| F11 | Match expiry timer + response badges                                                             | P1       |
| F12 | Priority interest (super) quota                                                                  | P1       |
| F13 | Undo                                                                                             | P1       |
| F14 | Push notifications (match, message)                                                              | P1       |
| F15 | Employer subscription + boost (monetization)                                                     | P2       |
| F16 | Candidate sourcing (employer proactively searches)                                               | P2       |

---

## 9. User stories (selected, P0)

- As a seeker, I select my role, skills, salary expectation, and work preference so I only see relevant jobs.
- As a seeker, I swipe right on a job to express interest, and that intent is recorded.
- As a seeker, I see salary range, work type, and seniority on the card before deciding.
- As an employer, I post a role with title, work type, salary range, seniority, and required skills.
- As an employer, I see candidates who swiped right on my role and swipe right to accept them.
- As either side, when both sides swipe right I get a match and can chat.
- As a seeker, I send the first message after a match.

---

## 10. Screens & flows (text)

**Bottom tabs:** Discover · Matches · Chats · Activity · Profile.

1. **Auth/onboarding:** sign in → pick role → role-specific onboarding → land on Discover.
2. **Discover (seeker):** card stack of real jobs; swipe or use action buttons; filter sheet on top.
3. **Discover (employer):** card stack of candidates who already expressed interest in the employer's roles.
4. **Match screen:** appears on mutual right-swipe; CTA to start chat.
5. **Matches:** list of all matches with status (new / chatting / expiring).
6. **Chats:** conversation list → realtime chat thread.
7. **Activity:** seeker = roles I'm interested in + their status; employer = posted roles + interest counts.
8. **Profile:** edit profile/company, verification status, settings, account.

---

## 11. Matching & fit logic (real, deterministic — never mocked)

The fit score is **computed from real profile and job data**, not generated or hard-coded.

```
fit = round(
    0.45 * skill_overlap          // |seeker.skills ∩ job.skills| / |job.skills|
  + 0.20 * seniority_match        // exact = 1, adjacent = 0.5, else 0
  + 0.20 * work_type_match        // matches seeker work preference = 1, else 0
  + 0.15 * salary_compatibility   // job range overlaps seeker expectation = 1, partial = 0.5, else 0
) * 100
```

A **match** record is created when both a seeker→job right-swipe and an employer→seeker right-swipe
exist for the same (seeker, job) pair. The match opens a chat thread; only the seeker can send the
first message.

---

## 12. Business model

- **Seekers: free.** Core functionality is never paywalled.
- **Employer revenue (primary):**
  - Subscription (monthly/annual): N active jobs + unlimited matches/chat.
  - Boost: push a single job to the top of relevant decks (impulse purchase, P2).
  - Sourcing (P2): proactively swipe passive candidates.
- **Seeker optional premium (P2):** extra daily priority-interest quota, "who swiped right on this role," unlimited undo. Comfort features only.

---

## 13. MVP scope & phases

- **Phase 0 — Validation (concierge):** one city, one vertical, jobs entered manually, matches handled by hand. Validate that people swipe and that mutual matches convert. No monetization.
- **Phase 1 — MVP (this build):** two-sided app, rule-based fit, realtime chat, fully free.
- **Phase 2 — Revenue:** employer subscription + boost.
- **Phase 3 — Scale:** smarter matching, new cities/verticals, sourcing.

Liquidity strategy: **one narrow vertical + one city + fill supply (jobs) first.** Do not launch broadly.

---

## 14. Success metrics

- **North-star: number of real hires / confirmed connections** — not match count (matches alone are a vanity metric).
- Liquidity: right-swipe → match rate.
- Seeker: swipes per session, first-message rate, interest → interview conversion.
- Employer: matches per job, median response time, hires per job.

---

## 15. Constraints (hard)

- **Mobile only**, built with Expo / React Native + TypeScript.
- **No gradients anywhere.** Solid colors only across the entire UI (see DOCS.md design tokens).
- **No mock data of any kind.** No hard-coded sample arrays, no faker, no lorem ipsum, no placeholder images, no fabricated fit scores. The app always reads/writes real data from the backend (Supabase). Empty states handle the no-data case — they are not mocks.
- **No photos on seeker cards.**

---

## 16. Risks & mitigations

| Risk                                            | Mitigation                                                      |
| ----------------------------------------------- | --------------------------------------------------------------- |
| Cold-start (no jobs ↔ no seekers)               | Narrow vertical+city, fill supply first, Phase-0 concierge      |
| Supply/demand imbalance (popular roles flooded) | Visibility balancing in deck ranking                            |
| Fake employers / spam                           | Employer verification (corporate email / tax id) before posting |
| Ghosting after match                            | Expiry timer + response-time badges                             |
| Hiring discrimination                           | No seeker photos; lead with skills/experience                   |

---

## 17. Open questions

- Which vertical + city for launch (junior white-collar vs. hourly/blue-collar)?
- Verification method for employers in the launch market?
- Should employers auto-accept candidates above a fit threshold, or always swipe manually in MVP?
