
// J-SPARK SMART ATTENDANCE V3
// Supabase connection configuration

const SUPABASE_URL = "https://gxrafwdhcqwflkkuurcs.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_gG2v8SMW616rimwiuD-z8A_S9QfexqN";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("J-SPARK Supabase client initialized.");
