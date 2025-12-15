import mongoose, { Schema, Document, Model } from "mongoose";

export interface IScore extends Document {
    user: mongoose.Types.ObjectId;
    round: number;
    wpm: number;
    accuracy: number;
    timeTaken: number;
    finalScore: number;
    createdAt: Date;
    updatedAt: Date;
}

const scoreSchema = new Schema<IScore>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            indexed: true,
        },
        round: {
            type: Number,
            required: true,
            enum: [0, 1, 2, 3], // 0: Boot-Up, 1: Code, 2: Error, 3: Memory
        },
        wpm: {
            type: Number,
            required: true,
            default: 0,
        },
        accuracy: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            max: 100,
        },
        timeTaken: {
            type: Number,
            required: true,
            default: 0,
        },
        finalScore: {
            type: Number,
            required: true,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Compound index for user + round
scoreSchema.index({ user: 1, round: 1 }, { unique: true });

let Score: Model<IScore>;

try {
    Score = mongoose.model<IScore>("Score");
} catch {
    Score = mongoose.model<IScore>("Score", scoreSchema);
}

export default Score;
