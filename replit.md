# APC — AI-Powered Emotional Support App

## Overview

APC is a mobile-first mental wellness app built with Expo (React Native). It provides emotional support through AI counselor personas, calming tools (breathing and grounding exercises), and crisis resources.

**This is NOT a therapy app, NOT a medical app, and NOT a crisis hotline.**

## Features

- Email/password auth (AsyncStorage-backed, local only)
- AI chat with 4 counselor personas (streaming via OpenAI/Replit AI Integrations)
- Breathing & grounding calm tools
- Crisis detection with emergency resource modal (language-aware phone numbers)
- Polished settings/profile screen with companion picker
- **Language support: English & Korean** (context-based, persisted to AsyncStorage)
- Bottom tab navigation with NativeTabs (liquid glass on iOS 26+) + classic fallback

## Stack

- **Frontend:** Expo SDK 54 + Expo Router (file-based routing)
- **Backend:** Express (Node.js + TypeScript) on port 5000
- **AI:** OpenAI API (defaults to `gpt-4o-mini`). Requires `OPENAI_API_KEY`. Optional `OPENAI_MODEL` and `OPENAI_BASE_URL` (any OpenAI-compatible endpoint works: Azure, OpenRouter, Together, Groq, local Ollama, etc.). See `.env.example`.
- **Storage:** AsyncStorage (local, on-device — no database required)
- **UI:** React Native StyleSheet + Feather icons + Inter font

## Project Structure

```
app/
  _layout.tsx          # Root layout with auth check, providers
  (auth)/
    _layout.tsx        # Auth stack layout
    login.tsx          # Sign in screen
    register.tsx       # Sign up screen
  (tabs)/
    _layout.tsx        # Bottom tab navigation (NativeTabs + classic fallback)
    index.tsx          # Home screen
    chat.tsx           # AI chat screen
    calm.tsx           # Calm tools (breathing + grounding)
    settings.tsx       # Profile & settings

components/
  BreathingExercise.tsx  # Animated inhale/hold/exhale timer
  ChatInput.tsx          # Chat text input with send button
  CrisisModal.tsx        # Crisis support modal with hotlines
  ErrorBoundary.tsx      # React error boundary
  GroundingExercise.tsx  # 5-4-3-2-1 grounding flow
  MessageBubble.tsx      # Chat message bubble
  TypingIndicator.tsx    # Animated typing dots

constants/
  colors.ts        # App color palette (calm wellness theme)
  counselors.ts    # Counselor configs with system prompts + crisis detection

context/
  AuthContext.tsx  # Auth state + user management (AsyncStorage-backed)

server/
  index.ts    # Express app setup
  routes.ts   # POST /api/chat — streaming AI chat endpoint
```

## Features

1. **Authentication** — Email/password sign up & sign in, stored in AsyncStorage
2. **Home Screen** — Personalized greeting, counselor card, quick action grid
3. **AI Chat** — Streaming chat with 4 counselor personas, suggested prompts, crisis detection, persistent chat history (auto-saved per conversation, filterable by counselor, load/delete past chats via header clock button)
4. **Calm Tools** — Animated breathing exercise + 5-4-3-2-1 grounding exercise
5. **Crisis Support** — Keyword detection triggers modal with 988/911 resources
6. **Settings** — Edit display name, change default counselor, disclaimer, sign out

## Counselor Personas

- **Calm Listener** — Reflective, validating, gentle (soft blue)
- **Action Coach** — Practical, structured, solution-focused (muted green)
- **Reframer** — Perspective-shifting, reframes negative thoughts (lavender)
- **Motivator** — Encouraging, hopeful, forward-looking (coral)

## AI Integration

Uses Replit AI Integrations (OpenAI-compatible, no API key required). The backend streams responses via SSE. Each counselor maps to a distinct system prompt in `constants/counselors.ts`.

## Workflows

- `Start Backend` — runs `npm run server:dev` on port 5000
- `Start Frontend` — runs `npm run expo:dev` on port 8081

## Safety

Crisis keyword detection in `constants/counselors.ts` triggers the crisis modal with:
- Emergency services (911)
- 988 Suicide & Crisis Lifeline
- Links to calming exercises
