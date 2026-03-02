import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        identifier: {
            type: String, // email OR phone
            required: true,
        },

        channel: {
            type: String,
            enum: ["email", "phone"],
            required: true,
        },

        otpCode: {
            type: String,
            required: true
        },

        type: {
            type: String,
            enum: ["email_verification", "2fa", "forgot_password"],
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

// Auto delete expired OTP
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OTP", otpSchema);