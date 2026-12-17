
require("dotenv").config();

const prisma = require("./config/prisma");

async function testDatabase() {
    try {
        await prisma.$connect();

        console.log("SUCCESS!");
        console.log("Node.js connected to PostgreSQL!");
    } catch (error) {
        console.error("DATABASE CONNECTION FAILED:");
        console.error(error.message);
    } finally {
        await prisma.$disconnect();
    }
}

testDatabase();
