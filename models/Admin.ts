import mongoose from "mongoose";

export interface RoundConfig {
    roundNumber: number;
    durationMs: number;
    roundName: string;
    description: string;
    scoringFormula: {
        wpmWeight: number;
        accuracyWeight: number;
        speedBonusMax: number;
    };
}

export interface RoundAssets {
    boot: string;
    code: string;
    error: string;
    errorCode: string;
    memory: string[];
}

export interface GameConfig {
    competitionStartTime: number; // unix timestamp
    competitionEndTime: number; // unix timestamp
    maxRounds: number;
    roundConfigs: RoundConfig[];
    waitingPeriodMs: number; // ms between rounds (reading/waiting phase)
    copyCasteDisabled: boolean;
    tabSwitchDisqualification: boolean;
    serverSyncInterval: number; // ms
    allowNetworkReconnect: boolean;
    memoryOrderMatters: boolean;
    errorFixingIgnoreWhitespace: boolean;
    assets: RoundAssets;
}

const gameConfigSchema = new mongoose.Schema<GameConfig>(
    {
        competitionStartTime: { type: Number, required: true },
        competitionEndTime: { type: Number, required: true },
        maxRounds: { type: Number, required: true, default: 4 },
        waitingPeriodMs: { type: Number, required: true, default: 30000 },
        roundConfigs: [
            {
                roundNumber: { type: Number, required: true },
                durationMs: { type: Number, required: true },
                roundName: { type: String, required: true },
                description: { type: String, required: true },
                scoringFormula: {
                    wpmWeight: { type: Number, required: true, default: 0.5 },
                    accuracyWeight: {
                        type: Number,
                        required: true,
                        default: 0.5,
                    },
                    speedBonusMax: {
                        type: Number,
                        required: true,
                        default: 10,
                    },
                },
            },
        ],
        copyCasteDisabled: { type: Boolean, required: true, default: true },
        tabSwitchDisqualification: {
            type: Boolean,
            required: true,
            default: true,
        },
        serverSyncInterval: { type: Number, required: true, default: 5000 },
        allowNetworkReconnect: { type: Boolean, required: true, default: true },
        memoryOrderMatters: { type: Boolean, required: true, default: false },
        errorFixingIgnoreWhitespace: {
            type: Boolean,
            required: true,
            default: false,
        },
        assets: {
            boot: { type: String },
            code: { type: String },
            error: { type: String },
            errorCode: { type: String },
            memory: [{ type: String }],
        },
    },
    { timestamps: true },
);

// Only one config document should exist
gameConfigSchema.index({ _id: 1 }, { unique: true });

export default mongoose.models.GameConfig ||
    mongoose.model<GameConfig>("GameConfig", gameConfigSchema);
