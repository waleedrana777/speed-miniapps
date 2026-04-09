import { createClient } from '@supabase/supabase-js';

const SUPA_URL = 'https://ayzmbwrzrvjcnkbbzbwm.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5em1id3J6cnZqY25rYmJ6YndtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyOTU4OTksImV4cCI6MjA4MDg3MTg5OX0.2n-ThIQz0DJHHafKSGQxSVUvTqo19Tps28e_VNbOII0';

export const supabase = createClient(SUPA_URL, SUPA_KEY);
export { SUPA_KEY };

export async function anonAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return session.user;
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) console.error('Auth error:', error);
  return data?.user;
}

// Rooms CRUD
export const rooms = {
  async list() {
    const { data } = await supabase.from('rm_items').select('*').order('ts', { ascending: false });
    return data || [];
  },
  async create(obj) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('rm_items').insert({ ...obj, user_id: user?.id }).select().single();
    return data;
  },
  async update(id, obj) {
    const { data } = await supabase.from('rm_items').update(obj).eq('id', id).select().single();
    return data;
  },
  subscribe(callback) {
    const ch = supabase.channel('rm_items_changes');
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'rm_items' }, callback);
    ch.subscribe();
    return ch;
  }
};

// Subscriptions + join fan-out (RPC — see supabase/migrations/*_notifications.sql)
export const subscriptions = {
  async notifyJoin(roomId) {
    if (!roomId) return 0;
    const { data, error } = await supabase.rpc('notify_room_join', { p_room_id: roomId });
    if (error) { console.warn('[notify_room_join]', error.message); return 0; }
    return data ?? 0;
  },
};

// Notifications CRUD + realtime stream
export const notifications = {
  async list(limit = 50) {
    const { data } = await supabase
      .from('rm_notifications')
      .select('*')
      .order('ts', { ascending: false })
      .limit(limit);
    return data || [];
  },
  async unreadCount() {
    const { count } = await supabase
      .from('rm_notifications')
      .select('*', { count: 'exact', head: true })
      .is('read_at', null);
    return count || 0;
  },
  async markRead(id) {
    await supabase
      .from('rm_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id);
  },
  async markAllRead() {
    await supabase
      .from('rm_notifications')
      .update({ read_at: new Date().toISOString() })
      .is('read_at', null);
  },
  subscribe(userId, callback) {
    const ch = supabase.channel(`rm_notifications:${userId}`);
    ch.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'rm_notifications', filter: `recipient_id=eq.${userId}` },
      (payload) => callback(payload.new),
    );
    ch.subscribe();
    return ch;
  },
};

// Notes CRUD (within a room)
export const notes = {
  async list(roomId) {
    const { data } = await supabase.from('rm_notes').select('*').eq('room_id', roomId).order('ts', { ascending: true });
    return data || [];
  },
  async create(obj) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('rm_notes').insert({ ...obj, user_id: user?.id }).select().single();
    return data;
  },
  async count(roomId) {
    const { count } = await supabase.from('rm_notes').select('*', { count: 'exact', head: true }).eq('room_id', roomId);
    return count || 0;
  },
  subscribe(roomId, callback) {
    const ch = supabase.channel(`rm_notes_${roomId}`);
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'rm_notes', filter: `room_id=eq.${roomId}` }, callback);
    ch.subscribe();
    return ch;
  }
};
