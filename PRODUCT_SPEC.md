# Focus Timer MVP

## Product goal

Focus Timer helps one person decide what to focus on, run an accurate timed session, and keep a lightweight history. The product optimizes for starting quickly and staying calm while the timer is active.

## Primary journey

Register or log in → name the activity → choose 15, 25, 45, or a custom duration → start → pause/resume if needed → finish automatically or manually → see the recorded session → start another.

## Design authority

- **Designed in Figma:** account-entry layout (node `2:87`): split white/cloud composition, Plus Jakarta Sans, compact rounded fields, blue primary action.
- **Partially designed:** sessions/home direction (node `2:171`): quiet pale surfaces, compact navigation, topic chips, session collection.
- **Derived for this MVP:** login variant, timer idle/running/paused/completed states, history empty/error/loading states, mobile layouts.

## Screens and actions

### Register and login

- Create an account with name, email, and password.
- Log in with email and password.
- Switch between registration and login.
- Show inline validation and server errors; disable submission while authenticating.

### Focus timer

- Enter an activity title.
- Pick 15, 25, or 45 minutes, or enter 1–180 minutes.
- Start a session.
- Pause, resume, or finish the active session.
- See status and a timestamp-derived countdown.
- Start another session after completion.

### Session history

- See completed and in-progress sessions, newest first.
- See title, planned duration, status, and completion date.
- Show an intentional empty state.

## State decisions

- Authentication: unauthenticated, authenticating, authenticated, invalid/expired credentials.
- Session state machine: `IDLE → RUNNING ↔ PAUSED → FINISHED`; `RUNNING → FINISHED` is also valid. Every other transition is rejected.
- A session is created only when the user presses Start, then immediately started. This avoids persisted drafts.
- A running session is reconstructed from backend timestamps after refresh. The UI interval only requests repaints; it never owns elapsed time.
- Pause duration is accumulated on resume. Finishing while paused is valid and preserves elapsed focus time.
- A running session whose deadline has passed is normalized to `FINISHED` when read or acted upon. The client also sends finish once it observes zero.
- Only one `RUNNING` or `PAUSED` session is allowed per user. An abandoned active session can be resumed or finished after returning.
- The backend persists lifecycle events only; there are no per-second writes.

## Visual language

- Plus Jakarta Sans throughout, with sturdy semibold headings and compact labels.
- White background, near-white cloud-tinted surfaces, charcoal text, muted gray copy, sky blue accent.
- 10px controls, 20px large surfaces, subtle gray borders/shadows, generous whitespace.
- The active timer removes history/setup clutter and centers the activity, status, countdown, and essential controls.

## MVP boundaries

No social features, teams, achievements, streaks, complex analytics, AI, calendar integration, notifications, billing, tags, password reset, email verification, or session deletion. Add these only after the core loop is validated.
