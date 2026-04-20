import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dpdrtwupvgsqpkjdzkdz.supabase.co';
const supabaseAnonKey = 'sb_publishable_vzTuG79GQ3UF1L3P5SvzbQ_7NZ7RK8X';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkSchema() {
  try {
    const { data: userData } = await supabase.from('users').select('*').limit(1);
    if (userData && userData.length > 0) {
       console.log('User columns:', Object.keys(userData[0]));
    }
    
    const { data: branchData } = await supabase.from('branches').select('*').limit(1);
    if (branchData && branchData.length > 0) {
       console.log('Branch columns:', Object.keys(branchData[0]));
    }
  } catch (err) {
    console.error('Fatal:', err);
  }
}

checkSchema();
