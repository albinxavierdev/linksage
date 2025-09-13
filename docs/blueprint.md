# **App Name**: LinkSage

## Core Features:

- Link Metadata Fetching: Fetches title and description of a given URL.
- AI-Powered Tag Generation: Generates 3-6 tags for a link using the OpenRouter API.
- Link Saving: Saves link URL, title, description, and AI-generated tags to a local SQLite database.
- AI-Assisted Search: Takes a user query, expands it into related keywords using the OpenRouter LLM tool, and returns matching links from the database based on title, description, or tags.
- Search Interface: Displays an input bar for search queries and results in a card-based UI.
- Link Submission Form: Provides a form to submit new links and trigger AI tagging.
- All Links View: Lists all saved links in reverse chronological order.

## Style Guidelines:

- Primary color: Slate blue (#6A8CAF) to convey trustworthiness and competence.
- Background color: Very light gray (#F0F2F5), nearly white, for a clean backdrop.
- Accent color: Muted olive green (#8F9E7F), for highlighting interactive elements without excessive vibrancy.
- Font pairing: 'Space Grotesk' sans-serif for headlines and short amounts of text, 'Inter' sans-serif for longer body text.
- Use rounded cards and a clean, modern layout with Tailwind CSS.
- Subtle hover states on interactive elements to provide visual feedback.
- Minimal set of simple, line-style icons to improve UX while maintaining a modern style.