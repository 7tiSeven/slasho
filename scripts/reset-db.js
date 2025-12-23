#!/usr/bin/env node

const { Client } = require('pg');

require('dotenv').config();

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://echo:echo@localhost:5432/echo';

async function resetDatabase() {
  const client = new Client({ connectionString: DATABASE_URL });

  try {
    await client.connect();
    console.log('Connected to database');

    // Drop all tables in reverse dependency order
    const dropStatements = [
      'DROP TABLE IF EXISTS mom_reports CASCADE',
      'DROP TABLE IF EXISTS notes CASCADE',
      'DROP TABLE IF EXISTS transcript_segments CASCADE',
      'DROP TABLE IF EXISTS participants CASCADE',
      'DROP TABLE IF EXISTS meetings CASCADE',
      'DROP TABLE IF EXISTS schema_migrations CASCADE',
      'DROP TYPE IF EXISTS meeting_status CASCADE',
      'DROP FUNCTION IF EXISTS update_updated_at_column CASCADE',
    ];

    for (const sql of dropStatements) {
      await client.query(sql);
      console.log(`Executed: ${sql.substring(0, 50)}...`);
    }

    console.log('\nDatabase reset complete. Run "npm run db:migrate" to recreate tables.');
  } catch (err) {
    console.error('Reset failed:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Confirm before proceeding
const args = process.argv.slice(2);
if (args.includes('--force') || args.includes('-f')) {
  resetDatabase();
} else {
  console.log('WARNING: This will delete all data in the database!');
  console.log('Run with --force or -f to confirm.');
  process.exit(1);
}
