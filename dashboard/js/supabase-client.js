// Store the Supabase project URL
const SUPABASE_URL = "YOUR_SUPABASE_URL";

// Store the Supabase publishable key
const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

// Initialize the Supabase client
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
