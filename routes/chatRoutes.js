
import express from "express";
import Chat from "../models/Chat.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require login
router.use(authMiddleware);

// GET: Logged-in user ki saari chats
router.get("/", async (req, res) => {
    try {
        const chats = await Chat.find({
            user: req.session.userId
        }).sort({ updatedAt: -1 });

        res.status(200).json({
            success: true,
            chats
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch chats"
        });
    }
});

// POST: Chat save ya update
router.post("/", async (req, res) => {
    try {
        const { clientId, title, messages } = req.body;

        if (!clientId || !Array.isArray(messages)) {
            return res.status(400).json({
                success: false,
                message: "Invalid chat data"
            });
        }

        const safeMessages = messages.map((message) => ({
            role: message.role,
            text: message.text
        }));

        const chat = await Chat.findOneAndUpdate(
            {
                user: req.session.userId,
                clientId
            },
            {
                $set: {
                    title: title || "New Chat",
                    messages: safeMessages
                }
            },
           {
    returnDocument: "after",
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true
}
        );

        res.status(200).json({
            success: true,
            chat
        });

    } catch (error) {
        console.error("Save chat error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to save chat"
        });
    }
});

// DELETE: Specific chat delete
router.delete("/:clientId", async (req, res) => {
    try {
        const deletedChat = await Chat.findOneAndDelete({
            user: req.session.userId,
            clientId: req.params.clientId
        });

        if (!deletedChat) {
            return res.status(404).json({
                success: false,
                message: "Chat not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Chat deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete chat"
        });
    }
});

export default router;
