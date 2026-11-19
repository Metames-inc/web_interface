/** The six prompts from the brief, exactly as offered in suggested prompts. */
export const SCRIPTED_PROMPTS = {
  screen: "Find assets matching: dividend yield > 4%, low volatility, USD.",
  risks: "What are the biggest risks in my portfolio?",
  compare: "Compare these three companies.",
  opportunities: "Find opportunities with $100,000 and moderate risk.",
  strategy: "Buy 100 shares if price reaches $150 and sell at $200.",
  underperformance: "Explain why my portfolio underperformed last month.",
} as const;


/** Action prompts: the assistant drafts, the user confirms (D36). */
export const ACTION_PROMPTS = {
  buy: "Buy 10 shares of NVLI.",
  withdraw: "Withdraw $1,000 to my bank account.",
  tax: "What tax would I pay if I sell NVLI?",
  eligibility: "Can I invest in Marina Logistics Park?",
  kyc: "What does my verification level unlock?",
} as const;
