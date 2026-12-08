
import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        clientId: {
            type: String,
            required: true
        },

        title: {
            type: String,
            default: "New Chat"
        },

        messages: [
            {
                role: {
                    type: String,
                    enum: ["user", "assistant"],
                    required: true
                },

                text: {
                    type: String,
                    required: true
                }
            }
        ]
    },
    { timestamps: true }
);

// Same user ke andar clientId unique rahegi
chatSchema.index({ user: 1, clientId: 1 }, { unique: true });

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
