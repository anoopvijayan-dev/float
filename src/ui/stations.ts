// The stations: four, one per job, and the ledger (R58), where the books are read. Both
// presentations (the 3D garage and the 2D desk) list these, and the 3D garage gives each a desk.

export interface Station {
  readonly id: 'authorisation' | 'disputes' | 'settlement' | 'applications' | 'ledger';
  readonly name: string;
  readonly job: string;
}

export const STATIONS: readonly Station[] = Object.freeze([
  { id: 'authorisation', name: 'Authorisation queue', job: 'Approve, decline or hold payments.' },
  { id: 'disputes', name: 'Disputes', job: 'Accept or fight chargebacks.' },
  { id: 'settlement', name: 'Settlement', job: 'Run the daily settlement batch before the cutoff.' },
  { id: 'applications', name: 'Merchant applications', job: 'Approve or decline merchants who want to take payments.' },
  { id: 'ledger', name: 'Ledger', job: 'Every posting, by account and by payment.' },
]);
