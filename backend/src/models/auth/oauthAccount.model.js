import mongoose from "mongoose";

const oauthAccountSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        provider: {
            type: String,
            enum: ["google", "microsoft"],
            required: true
        },

        providerAccountId: {
            type: String,
            required: true
        },

        accessToken: String,
        refreshToken: String,
        idToken: String,
        scope: String,
        tokenType: String,

        expiresAt: Date,

        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

oauthAccountSchema.index(
    { provider: 1, providerAccountId: 1 },
    { unique: true }
);

export default mongoose.model("OAuthAccount", oauthAccountSchema);