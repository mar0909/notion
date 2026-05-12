const STORAGE_KEY = 'languages.v1';

const DEFAULT_LANGUAGES = [
  { id: 'es', name: 'Spanish', level: 'beginner', goal: 'travel conversation', flag_emoji: '🇪🇸' },
  { id: 'fr', name: 'French', level: 'intermediate', goal: 'read literature', flag_emoji: '🇫🇷' },
  { id: 'ja', name: 'Japanese', level: 'beginner', goal: 'anime + manga', flag_emoji: '🇯🇵' },
  { id: 'de', name: 'German', level: 'intermediate', goal: 'work', flag_emoji: '🇩🇪' },
  { id: 'it', name: 'Italian', level: 'beginner', goal: 'travel', flag_emoji: '🇮🇹' },
];

function loadLanguages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fall through to defaults
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_LANGUAGES));
  return DEFAULT_LANGUAGES;
}

export const base44 = {
  entities: {
    Language: {
      list: async () => loadLanguages(),
    },
  },
  integrations: {
    Core: {
      InvokeLLM: async ({ prompt }) => {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error ?? `Request failed: ${res.status}`);
        }
        const data = await res.json();
        return data.text;
      },
    },
  },
};
