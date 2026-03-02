import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        token: {
            type: String,
            required: true
        },

        deviceInfo: String,
        ipAddress: String,

        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

refreshTokenSchema.index({ token: 1 });
refreshTokenSchema.index({ userId: 1 });

export default mongoose.model("RefreshToken", refreshTokenSchema);