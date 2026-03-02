import axios from "axios";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import OAuthAccount from "../models/auth/oauthAccount.model.js";
import OTP from "../models/auth/otp.model.js";
import RefreshToken from "../models/auth/sessionToken.model.js";
import User from "../models/auth/user.model.js";

import { sendEmail } from "../middlewares/email.middleware.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandlers.js";


const registerUser = asyncHandler(async (req, res) => {
    // const { username, email, password, captchaToken } = req.body;
    const { username, email, password } = req.body;

    // await verifyCaptcha(captchaToken);

    const exists = await User.findOne({ email });
    if (exists) throw new ApiError(409, "Email already exists");

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        username,
        email,
        password: hashedPassword
    });

    return res
        .status(201)
        .json(new ApiResponse(201, user, "User registered successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password, } = req.body;

    // await verifyCaptcha(captchaToken);

    const user = await User.findOne({ email });
    if (!user) throw new ApiError(404, "User not found");

    if (user.lockUntil && user.lockUntil > Date.now()) {
        throw new ApiError(403, "Account temporarily locked");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        user.loginAttempts += 1;
        if (user.loginAttempts >= 5) {
            user.lockUntil = Date.now() + 15 * 60 * 1000;
        }
        await user.save();
        throw new ApiError(401, "Invalid credentials");
    }

    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    const tokens = await generateTokens(user);

    return res
        .status(200)
        .json(new ApiResponse(200, tokens, "Login successful"));
});

const generateTokens = async (user) => {
    const accessToken = jwt.sign(
        { _id: user._id, tokenVersion: user.tokenVersion },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { _id: user._id, tokenVersion: user.tokenVersion },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: "7d" }
    );

    await RefreshToken.create({
        userId: user._id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    return { accessToken, refreshToken };
};

// const verifyCaptcha = async (captchaToken) => {
//     const response = await axios.post(
//         `https://www.google.com/recaptcha/api/siteverify`,
//         {},
//         {
//             params: {
//                 secret: process.env.RECAPTCHA_SECRET,
//                 response: captchaToken
//             }
//         }
//     );

//     if (!response.data.success) {
//         throw new ApiError(400, "Captcha verification failed");
//     }
// };

const refreshAccessToken = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    const decoded = jwt.verify(
        refreshToken,
        process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decoded._id);
    if (!user || user.tokenVersion !== decoded.tokenVersion) {
        throw new ApiError(401, "Invalid token");
    }

    const tokens = await generateTokens(user);

    return res
        .status(200)
        .json(new ApiResponse(200, tokens, "Token refreshed"));
});

const resetPassword = asyncHandler(async (req, res) => {
    const { email, otpCode, newPassword } = req.body;

    if (!email || !otpCode || !newPassword) {
        throw new ApiError(400, "All fields are required");
    }

    const otp = await OTP.findOne({
        email,
        otpCode,
        type: "forgot_password"
    });

    if (!otp) {
        throw new ApiError(400, "Invalid OTP");
    }

    // 🔥 Check expiry
    if (otp.expiresAt < Date.now()) {
        await OTP.deleteOne({ _id: otp._id });
        throw new ApiError(400, "OTP expired");
    }

    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    // 🔐 Password strength check
    if (newPassword.length < 6) {
        throw new ApiError(400, "Password must be at least 6 characters");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    // 🔥 Invalidate all existing tokens
    user.tokenVersion += 1;

    await user.save();

    // Delete OTP after success
    await OTP.deleteOne({ _id: otp._id });

    return res.status(200).json(
        new ApiResponse(200, {}, "Password reset successfully")
    );
});

const sendOTP = asyncHandler(async (req, res) => {
    const { email, type } = req.body;

    if (!email || !type) {
        throw new ApiError(400, "Email and type are required");
    }

    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(404, "User with this email does not exist");
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    await OTP.deleteMany({ email, type });

    await OTP.create({
        userId: user?._id,
        email,
        otpCode,
        type,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    });

    await sendEmail(
        email,
        "Your OTP Code",
        `
        <h2>Email Verification</h2>
        <p>Your OTP is:</p>
        <h1>${otpCode}</h1>
        <p>This OTP expires in 5 minutes.</p>
        `
    );

    return res.status(200).json(
        new ApiResponse(200, {}, "OTP sent successfully to your email")
    );
});

const verifyOTP = asyncHandler(async (req, res) => {
    const { email, otpCode } = req.body;

    const otp = await OTP.findOne({ email, otpCode });

    if (!otp) {
        throw new ApiError(400, "Invalid OTP");
    }

    if (otp.expiresAt < Date.now()) {
        await OTP.deleteOne({ _id: otp._id });
        throw new ApiError(400, "OTP expired");
    }

    await OTP.deleteOne({ _id: otp._id });

    return res.status(200).json(
        new ApiResponse(200, {}, "OTP verified successfully")
    );
});

const logoutUser = asyncHandler(async (req, res) => {
    await RefreshToken.deleteMany({ userId: req.user._id });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Logged out successfully"));
});

const googleLogin = asyncHandler(async (req, res) => {
    const { idToken } = req.body;

    const googleRes = await axios.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
    );

    const { sub, email, name, picture } = googleRes.data;

    let oauth = await OAuthAccount.findOne({
        provider: "google",
        providerAccountId: sub
    });

    let user;

    if (!oauth) {
        user = await User.create({
            username: name,
            email,
            profileImage: picture,
            isEmailVerified: true
        });

        oauth = await OAuthAccount.create({
            userId: user._id,
            provider: "google",
            providerAccountId: sub
        });
    } else {
        user = await User.findById(oauth.userId);
    }

    const tokens = await generateTokens(user);

    return res
        .status(200)
        .json(new ApiResponse(200, tokens, "Google login successful"));
});

const microsoftLogin = asyncHandler(async (req, res) => {
    const { accessToken } = req.body;

    const msRes = await axios.get(
        "https://graph.microsoft.com/v1.0/me",
        { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const { id, mail, displayName } = msRes.data;

    let oauth = await OAuthAccount.findOne({
        provider: "microsoft",
        providerAccountId: id
    });

    let user;

    if (!oauth) {
        user = await User.create({
            username: displayName,
            email: mail,
            isEmailVerified: true
        });

        oauth = await OAuthAccount.create({
            userId: user._id,
            provider: "microsoft",
            providerAccountId: id
        });
    } else {
        user = await User.findById(oauth.userId);
    }

    const tokens = await generateTokens(user);

    return res
        .status(200)
        .json(new ApiResponse(200, tokens, "Microsoft login successful"));
});

export {
    googleLogin, loginUser, logoutUser, microsoftLogin, refreshAccessToken, registerUser, resetPassword, sendOTP,
    verifyOTP
};

