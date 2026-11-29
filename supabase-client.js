/* Supabase client (publishable key is safe in the browser; protect data with Row Level Security).
   If the CDN script failed to load, the game keeps working in guest mode. */
const cyberSupabase =
    window.supabase && window.supabase.createClient
        ? window.supabase.createClient(
            "https://vejwcsgoxzirdvjjtnlu.supabase.co",
            "sb_publishable_lldjIFpSWC__s9stXhBxIQ_qbKuy1Bf"
        )
        : null;

if (!cyberSupabase) {
    console.warn("Supabase unavailable. Running in offline guest mode.");
}
