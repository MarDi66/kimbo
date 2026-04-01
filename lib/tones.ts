export const TONES = [
  "professional",
  "educational",
  "friendly",
  "marketing",
  "technical",
  "casual",
] as const;

export type Tone = (typeof TONES)[number];

export const TONE_LABELS: Record<Tone, string> = {
  professional: "Professional",
  educational: "Educational",
  friendly: "Friendly",
  marketing: "Marketing",
  technical: "Technical",
  casual: "Casual",
};

export const TONE_DESCRIPTIONS: Record<Tone, string> = {
  professional: "Formal, authoritative, and business-appropriate",
  educational: "Clear, explanatory, and step-by-step focused",
  friendly: "Warm, conversational, and approachable",
  marketing: "Persuasive, benefit-focused, and action-oriented",
  technical: "Precise, detailed, and jargon-appropriate",
  casual: "Relaxed, informal, and easy-going",
};

/** Prompt fragment injected into AI generation based on the chosen tone. */
export const TONE_PROMPTS: Record<Tone, string> = {
  professional:
    "Use a formal, authoritative tone. Keep the language polished, business-appropriate, and confident. Avoid colloquialisms.",
  educational:
    "Use a clear, explanatory tone. Focus on teaching the reader step by step. Define terms where helpful and prioritize clarity over brevity.",
  friendly:
    "Use a warm, conversational tone. Be approachable and encouraging. Write as if explaining to a friend — keep it natural without being too informal.",
  marketing:
    "Use a persuasive, benefit-driven tone. Highlight value propositions, outcomes, and impact. Use action-oriented language that motivates the reader.",
  technical:
    "Use a precise, technical tone. Be detailed, use domain-specific terminology where appropriate, and prioritize accuracy and depth.",
  casual:
    "Use a relaxed, informal tone. Keep it light and easy-going. Short sentences, conversational phrasing, and a laid-back vibe.",
};

export const DEFAULT_TONE: Tone = "professional";
