const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://dpdrtwupvgsqpkjdzkdz.supabase.co';
const supabaseAnonKey = 'sb_publishable_vzTuG79GQ3UF1L3P5SvzbQ_7NZ7RK8X';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function check() {
  const { data, error } = await supabase.from('branches').select('*');
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Branches:', data.map(d => d.name));
    if (data.some(d => d.name.includes('Tres Cruces'))) {
      console.log('TRES CRUCES FOUND!');
    } else {
      console.log('TRES CRUCES NOT FOUND IN DB.');
    }
  }
}
check();
