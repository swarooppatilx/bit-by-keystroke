import mongoose, { Connection } from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "";

if (!MONGODB_URI) {
    throw new Error("Please define the MONGODB_URI environment variable inside .env.local");
}

let cachedConnection: Connection | null = null;

export async function connectToDB(): Promise<Connection> {
    if (cachedConnection) {
        return cachedConnection;
    }

    try {
        const conn = await mongoose.connect(MONGODB_URI, {
            dbName: "bit-by-keystroke",
        });

        cachedConnection = conn.connection;
        console.log("Connected to MongoDB");
        return cachedConnection;
    } catch (error) {
        console.error("Failed to connect to MongoDB:", error);
        throw error;
    }
}

export default connectToDB;
