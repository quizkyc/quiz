import { db } from './lib/db';

async function check() {
  try {
    const branches = await db.getBranches();
    console.log('--- BRANCHES LIST ---');
    branches.forEach(b => {
      console.log(`ID: ${b.id} | Name: ${b.name} | Location: ${b.location}`);
    });
    console.log('---------------------');
    
    const tresCruces = branches.find(b => b.name.includes('Tres Cruces'));
    if (tresCruces) {
      console.log('SUCCESS: Tres Cruces found!');
    } else {
      console.log('ERROR: Tres Cruces NOT found in the list.');
    }
  } catch (err) {
    console.error('Fatal error:', err);
  }
}

check();
