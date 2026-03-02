import cookieParser from 'cookie-parser';
import cors from 'cors';
import errorHandler from "./middlewares/error.middleware.js";
import { swaggerSpec, swaggerUi } from "./swagger/swagger.js";

import express from "express";
const app = express()

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    //!It tells the server to allow cookies, tokens, or authentication headers to be sent from the frontend to the backend.
    credentials: true
}))

//! Parses incoming JSON data from the request body
app.use(express.json({ limit: "16kb" }))

//!Parses URL-encoded form data (extended means it will Allows nested objects, arrays, and complex data)
app.use(express.urlencoded({ extended: true, limit: "16kb" }))

//! serve static file 
app.use(express.static("public"))

//!To access cookies and set cookies 
app.use(cookieParser())

//!Swagger documentation 
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

//routes
import authRoutes from "./routes/auth.routes.js";

//!Routes decleration
app.use("/api/v1/auth", authRoutes);
// app.use("/api/v1/subscribed", subscriptionRouter)

app.use(errorHandler);

export default app