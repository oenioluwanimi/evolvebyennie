export type ProjectStatus = 'live' | 'in-progress' | 'concept' | 'details-pending';

export function projectStatusLabel(status: ProjectStatus): string {
  return {
    live: 'Live project',
    'in-progress': 'Work in progress',
    concept: 'Concept project',
    'details-pending': 'Case study in preparation',
  }[status];
}
