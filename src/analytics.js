import { e1rm, toDate, workingSets } from './logic.js';

export const activityLabels = { strength: 'Силовые', cardio: 'Кардио', home: 'Дома' };

export function activityKind(workout, group) {
  if (workout.programID?.startsWith?.('home:')) return 'home';
  return group === 'cardio' ? 'cardio' : 'strength';
}

export const activitySets = (entry, kind) => workingSets(entry, kind === 'strength' ? 'other' : kind);

export function activitySummary(sets, kind) {
  if (kind === 'cardio') return {
    minutes: sets.reduce((sum, s) => sum + (s.weight ?? 0), 0),
    distance: sets.reduce((sum, s) => sum + (s.reps ?? 0), 0),
  };
  if (kind === 'home') return { seconds: sets.reduce((sum, s) => sum + s.reps, 0) };
  return {
    max: Math.max(0, ...sets.map((s) => e1rm({ ...s, weight: s.weight ?? 0 }))),
    weight: Math.max(0, ...sets.map((s) => s.weight ?? 0)),
    reps: Math.max(0, ...sets.map((s) => s.reps)),
    volume: sets.reduce((sum, s) => sum + (s.weight ?? 0) * s.reps, 0),
  };
}

export function exerciseHistory(workouts, groupOf, onlyName) {
  const series = new Map();
  for (const workout of [...workouts].sort((a, b) => toDate(a.date) - toDate(b.date))) {
    for (const entry of workout.exercises) {
      if (onlyName != null && entry.name !== onlyName) continue;
      const group = groupOf(entry.name);
      const kind = activityKind(workout, group);
      const sets = activitySets(entry, kind);
      if (!sets.length) continue;
      const key = JSON.stringify([entry.name, kind]);
      if (!series.has(key)) series.set(key, { name: entry.name, group, kind, rows: [] });
      const { rows } = series.get(key);
      if (rows.at(-1)?.workout === workout) rows.at(-1).sets.push(...sets);
      else rows.push({ workout, sets: [...sets] });
    }
  }
  return [...series.values()].map((item) => ({
    ...item, rows: item.rows.map((row) => ({ ...row, stats: activitySummary(row.sets, item.kind) })),
  }));
}
