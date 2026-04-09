import { createClient } from '@supabase/supabase-js'

export const sb = createClient(
  'https://ayzmbwrzrvjcnkbbzbwm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5em1id3J6cnZqY25rYmJ6YndtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyOTU4OTksImV4cCI6MjA4MDg3MTg5OX0.2n-ThIQz0DJHHafKSGQxSVUvTqo19Tps28e_VNbOII0'
)
