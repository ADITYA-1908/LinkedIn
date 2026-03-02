import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            default: null
        },
        role: {
            type: String,
            enum: ["USER", "ADMIN", "RECRUITER"],
            default: "USER"
        },
        bio: {
            type: String,
            default: ""
        },
        profileImage: {
            type: String,
            default: ""
        },
        isEmailVerified: {
            type: Boolean,
            default: false
        },
        twoFactorEnabled: {
            type: Boolean,
            default: false
        },
        loginAttempts: {
            type: Number,
            default: 0
        },
        lockUntil: {
            type: Date
        },
        tokenVersion: {
            type: Number,
            default: 0
        },
        version: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });

export default mongoose.model("User", userSchema);