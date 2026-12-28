/** The chapters of the guide, in order, by the name in their address. */
export const CHAPTERS = {
  goal: 'Goal',
  table: 'Table',
  turn: 'Turn',
  guard: 'Attack and guard',
  triggers: 'Triggers',
  ride: 'Ride',
  costs: 'Costs',
  glossary: 'Glossary',
};
export type Chapter = keyof typeof CHAPTERS;
