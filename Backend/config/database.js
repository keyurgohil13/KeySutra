const mongoose = require('mongoose');
require('dotenv').config();
const dbConnect = async () => {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is missing in Backend/.env");
    }

    await mongoose.connect(process.env.DATABASE_URL);
    console.log("Database Connected Successfully!!");
}
module.exports = dbConnect;