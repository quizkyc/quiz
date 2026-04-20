import { supabase } from './lib/supabase';

async function checkSchema() {
  try {
    const { data, error } = await supabase.from('branches').select('*').limit(1);
    if (error) {
      console.error('Error:', error);
    } else if (data && data.length > 0) {
      console.log('Columns found:', Object.keys(data[0]));
    } else {
      console.log('No data found in branches table.');
    }
  } catch (err) {
    console.error('Fatal:', err);
  }
}

checkSchema();
