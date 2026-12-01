// Stripe Index definitions. Wording from design handoff v1 ("use this wording
// everywhere"). Canonical wording is still open question Q5 / I-1.
export const STRIPE_LEVELS = [
  { level: 1, name: 'Must know', definition: 'Foundational knowledge for most NET clinicians.' },
  { level: 2, name: 'Should know', definition: 'Broadly applicable evidence informing common decisions.' },
  { level: 3, name: 'Good to know', definition: 'Evidence relevant to specific clinical contexts.' },
  { level: 4, name: 'Specialized knowledge', definition: 'Uncommon or complex clinical scenarios.' },
  { level: 5, name: 'Deep dive', definition: 'Highly specific or rare clinical questions.' },
] as const;


