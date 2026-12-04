export const TAB_OF = Object.freeze({
  today: 'today', calendar: 'today', food: 'today',
  diary: 'diary', w: 'diary', programs: 'diary',
  home: 'diary', plan: 'diary', build: 'diary',
  catalog: 'library', gym: 'library',
  body: 'body', analytics: 'body', advisor: 'body', ex: 'library',
  ai: 'ai',
  profile: 'profile', settings: 'profile',
});

export function parseRoute(hash) {
  let decoded;
  try { decoded = decodeURIComponent(hash.slice(1)); } catch { return { name: 'today', arg: '' }; }
  const [name, ...rest] = decoded.split('-');
  return Object.hasOwn(TAB_OF, name) ? { name, arg: rest.join('-') } : { name: 'today', arg: '' };
}
