import mongoose, { Schema, Document, Model } from "mongoose";
import bcryptjs from "bcryptjs";

export interface IUser extends Document {
    name: string;
    prn: string;
    password: string;
    createdAt: Date;
    updatedAt: Date;
    comparePassword(password: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        prn: {
            type: String,
            required: true,
            unique: true,
            indexed: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    try {
        const salt = await bcryptjs.genSalt(10);
        this.password = await bcryptjs.hash(this.password, salt);
    } catch (error: unknown) {
        throw error;
    }
});

// Method to compare password
userSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    return bcryptjs.compare(password, this.password);
};

// Prevent model recompilation
let User: Model<IUser>;

try {
    User = mongoose.model<IUser>("User");
} catch {
    User = mongoose.model<IUser>("User", userSchema);
}

export default User;
