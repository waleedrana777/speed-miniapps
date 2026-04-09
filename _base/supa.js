// Supabase singleton — configure once in your app's HTML
const SUPA_URL = window.__SUPA_URL || '';
const SUPA_KEY = window.__SUPA_KEY || '';

let _sb = null;
function sb() {
  if (!_sb) {
    _sb = supabase.createClient(SUPA_URL, SUPA_KEY);
  }
  return _sb;
}

// Auth — anonymous by default, upgrade to magic link
async function anonAuth() {
  const { data: { session } } = await sb().auth.getSession();
  if (session) return session.user;
  const { data, error } = await sb().auth.signInAnonymously();
  if (error) console.error('Auth error:', error);
  return data?.user;
}

async function magicLink(email) {
  return sb().auth.signInWithOtp({ email });
}

function userId() {
  return sb().auth.getUser().then(({ data }) => data?.user?.id);
}

// CRUD — prefix is your 4-letter app code
function items(prefix) {
  const table = `${prefix}_items`;
  return {
    async list(order = 'ts', asc = false) {
      const { data } = await sb().from(table).select('*').order(order, { ascending: asc });
      return data || [];
    },
    async get(id) {
      const { data } = await sb().from(table).select('*').eq('id', id).single();
      return data;
    },
    async create(obj) {
      const uid = await userId();
      const { data } = await sb().from(table).insert({ ...obj, user_id: uid }).select().single();
      return data;
    },
    async update(id, obj) {
      const { data } = await sb().from(table).update(obj).eq('id', id).select().single();
      return data;
    },
    async del(id) {
      await sb().from(table).delete().eq('id', id);
    },
    subscribe(callback) {
      return sb().channel(`${table}_changes`).on(
        'postgres_changes', { event: '*', schema: 'public', table },
        (payload) => callback(payload)
      ).subscribe();
    }
  };
}
