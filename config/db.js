
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;

        if (!mongoURI) {
            throw new Error('MONGO_URI is missing from environment variables');
        }

        await mongoose.connect(mongoURI);

        console.log('MongoDB connected successfully');
        console.log(`Database: ${mongoose.connection.name}`);

    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        throw error;
    }
};

module.exports = connectDB;
