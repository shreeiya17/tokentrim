export const MAX_INTAKE_CHARS = 1000;

export const SPEND_BANDS = [
  ["under_100", "Under $100 a month"],
  ["100_1k", "$100 to $1,000 a month"],
  ["1k_10k", "$1,000 to $10,000 a month"],
  ["over_10k", "Over $10,000 a month"],
  ["unsure", "Not sure"],
] as const;

export const INTAKE_UNAVAILABLE = "The AI helper is not available right now. Please fill in the form below by hand.";
