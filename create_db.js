const { Client } = require('pg');

const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: process.env.DB_PASSWORD || 'Ankit@005', // using hardcoded fallback based on seen env
    database: 'postgres', // Connect to default DB to create new one
});

async function createDB() {
    try {
        await client.connect();
        console.log('Connected to postgres DB');

        // Check if database exists
        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'bhumiputrasathi'");
        if (res.rowCount === 0) {
            console.log("Database 'bhumiputrasathi' does not exist. Creating...");
            await client.query('CREATE DATABASE bhumiputrasathi');
            console.log("Database 'bhumiputrasathi' created successfully.");
        } else {
            console.log("Database 'bhumiputrasathi' already exists.");
        }
    } catch (err) {
        console.error('Error creating database:', err);
    } finally {
        await client.end();
    }
}

createDB();
