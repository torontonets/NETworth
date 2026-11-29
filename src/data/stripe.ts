// Stripe Index definitions. Wording from design handoff v1 ("use this wording
// everywhere"). Canonical wording is still open question Q5 / I-1.
export const STRIPE_LEVELS = [
  { level: 1, name: 'Must know', definition: 'Foundational knowledge for most NET clinicians.' },
  { level: 2, name: 'Should know', definition: 'Broadly applicable evidence informing common decisions.' },
  { level: 3, name: 'Good to know', definition: 'Evidence relevant to specific clinical contexts.' },
  { level: 4, name: 'Specialized knowledge', definition: 'Uncommon or complex clinical scenarios.' },
  { level: 5, name: 'Deep dive', definition: 'Highly specific or rare clinical questions.' },
] as const;

export const STRIPE_NOTE = 'More stripes mean greater specificity, not higher quality.';

// Hand-drawn stroke shapes, copied unchanged from design/handoff-v1/assets/stripe-index.
export const STRIPE_PATHS = [
  'M3.3 1.5 L3.2 4.2 L3.2 6.9 L3.2 9.6 L3.4 12.3 L3.6 15.0 L4.0 17.7 L4.4 20.4 L4.9 23.1 L5.5 25.8 L6.1 28.5 L7.8 28.5 L7.6 25.8 L7.4 23.1 L7.3 20.4 L7.2 17.7 L7.2 15.0 L7.1 12.3 L7.1 9.6 L7.0 6.9 L7.0 4.2 L6.9 1.5Z',
  'M2.9 2.5 L3.2 5.0 L3.6 7.5 L4.0 10.1 L4.4 12.6 L4.8 15.1 L5.2 17.6 L5.5 20.1 L5.9 22.7 L6.2 25.2 L6.6 27.7 L8.6 27.7 L8.6 25.2 L8.6 22.7 L8.6 20.1 L8.4 17.6 L8.2 15.1 L7.9 12.6 L7.5 10.1 L7.1 7.5 L6.5 5.0 L5.9 2.5Z',
  'M2.9 1.5 L2.8 4.0 L2.7 6.6 L2.7 9.1 L2.9 11.7 L3.2 14.2 L3.6 16.7 L4.2 19.3 L4.9 21.8 L5.6 24.4 L6.3 26.9 L7.9 26.9 L7.6 24.4 L7.3 21.8 L7.1 19.3 L6.9 16.7 L6.8 14.2 L6.8 11.7 L6.8 9.1 L6.8 6.6 L6.8 4.0 L6.9 1.5Z',
  'M2.5 2.5 L3.0 5.1 L3.6 7.7 L4.1 10.3 L4.6 12.9 L5.0 15.5 L5.5 18.1 L5.9 20.7 L6.2 23.3 L6.6 25.9 L6.9 28.5 L8.7 28.5 L8.8 25.9 L8.9 23.3 L8.8 20.7 L8.8 18.1 L8.6 15.5 L8.2 12.9 L7.8 10.3 L7.2 7.7 L6.6 5.1 L5.9 2.5Z',
  'M2.8 1.5 L2.8 4.1 L2.9 6.7 L3.0 9.4 L3.3 12.0 L3.6 14.6 L4.0 17.2 L4.5 19.8 L5.0 22.5 L5.6 25.1 L6.2 27.7 L8.4 27.7 L8.2 25.1 L8.1 22.5 L7.9 19.8 L7.8 17.2 L7.6 14.6 L7.4 12.0 L7.3 9.4 L7.1 6.7 L6.8 4.1 L6.6 1.5Z',
];
