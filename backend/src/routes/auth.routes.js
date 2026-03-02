import { Router } from "express";
import verifyJWT from "../middlewares/auth.middleware.js";

import {
    registerUser,
    loginUser,
    resetPassword,
    googleLogin,
    microsoftLogin,
    sendOTP,
    verifyOTP,
    refreshAccessToken,
    logoutUser,
} from "../controllers/auth.controller.js";

const router = Router();

/* ================= REGISTER ================= */
router.post("/register", registerUser);

/* ================= LOGIN ================= */
router.post("/login", loginUser);

/* ================= RESET-Password ================= */
router.post("/reset-password", resetPassword);

/* ================= OAUTH ================= */
router.post("/google", googleLogin);
router.post("/microsoft", microsoftLogin);

/* ================= OTP ================= */
router.post("/send-otp", sendOTP);
router.post("/verify-otp", verifyOTP);

/* ================= TOKEN ================= */
router.post("/refresh", refreshAccessToken);

/* ================= LOGOUT ================= */
router.post("/logout", verifyJWT, logoutUser);

export default router;