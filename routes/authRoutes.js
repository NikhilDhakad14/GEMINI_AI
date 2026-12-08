
import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
const router = express.Router();

// SIGNUP API
router.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check empty fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Check existing user
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email
            }
        });

    } catch (error) {
        console.log("Signup Error:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});


// LOGIN API
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check empty fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }
req.session.regenerate((err) => {
    if (err) {
        return res.status(500).json({
            success: false,
            message: "Session error"
        });
    }

    req.session.userId = user._id.toString();

    req.session.save((err) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: "Session save failed"
            });
        }

        res.json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    });
});

    } catch (error) {
        console.log("Login Error:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});
// CHECK LOGIN STATUS
router.get("/me", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.session.userId)
            .select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// LOGOUT API
router.post("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed"
            });
        }

        res.clearCookie("gemini.sid", {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/"
        });

        res.json({
            success: true,
            message: "Logout successful"
        });
    });
});
export default router;
