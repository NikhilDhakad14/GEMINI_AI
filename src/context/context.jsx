
import { createContext, useState, useEffect } from "react";
import runChat from "../config/gemini";

export const Context = createContext();

const API_URL = "https://gemini-ai-backend-1.onrender.com";

const ContextProvider = (props) => {
    // Load saved guest chats
    const [chats, setChats] = useState(() => {
        try {
            const savedChats = localStorage.getItem("gemini_chats");
            const parsedChats = savedChats ? JSON.parse(savedChats) : [];

            return parsedChats.map((chat) => ({
                ...chat,
                messages: (chat.messages || []).map((message) => ({
                    ...message,
                    loading: false
                }))
            }));
        } catch (error) {
            console.error("Error loading chats:", error);
            return [];
        }
    });

    const [input, setInput] = useState("");
    const [user, setUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    const [loading, setLoading] = useState(false);

    const [activeChatId, setActiveChatId] = useState(() => {
        return localStorage.getItem("gemini_active_chat") || null;
    });

    // Check logged-in user
    useEffect(() => {
        const checkUser = async () => {
            try {
                const response = await fetch(`${API_URL}/api/auth/me`, {
                    credentials: "include"
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    setUser(data.user);
                }
            } catch (error) {
                console.error("Auth check error:", error);
            } finally {
                setAuthChecked(true);
            }
        };

        checkUser();
    }, []);

    // Fetch chats and import guest chats after login
    useEffect(() => {
        if (!authChecked || !user) return;

        const fetchChats = async () => {
            try {
                // Get guest chats from localStorage
                const guestChats = JSON.parse(
                    localStorage.getItem("gemini_chats") || "[]"
                );

                // Import guest chats into MongoDB
                for (const chat of guestChats) {
                    const validMessages = (chat.messages || [])
                        .filter((message) => message.text && !message.loading)
                        .map((message) => ({
                            role: message.role,
                            text: message.text
                        }));

                    if (validMessages.length === 0) continue;

                    const importResponse = await fetch(`${API_URL}/api/chats`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        credentials: "include",
                        body: JSON.stringify({
                            clientId: chat.id,
                            title: chat.title || "New Chat",
                            messages: validMessages
                        })
                    });

                    if (!importResponse.ok) {
                        throw new Error("Guest chats import failed");
                    }
                }

                // Remove guest chats after successful import
                if (guestChats.length > 0) {
                    localStorage.removeItem("gemini_chats");
                    localStorage.removeItem("gemini_active_chat");
                }

                // Fetch logged-in user's chats
                const response = await fetch(`${API_URL}/api/chats`, {
                    method: "GET",
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to fetch chats");
                }

                const formattedChats = data.chats.map((chat) => ({
                    id: chat.clientId,
                    title: chat.title,
                    messages: chat.messages.map((message, index) => ({
                        id: `${chat.clientId}-${index}`,
                        role: message.role,
                        text: message.text,
                        loading: false
                    }))
                }));

                setChats(formattedChats);

                setActiveChatId((currentId) => {
                    if (formattedChats.some((chat) => chat.id === currentId)) {
                        return currentId;
                    }
                    return null;
                });

                console.log("Chats loaded successfully!");
            } catch (error) {
                console.error("Fetch/Import chats error:", error);
            }
        };

        fetchChats();
    }, [user, authChecked]);

    // Save only guest chats in localStorage
    useEffect(() => {
        if (!authChecked) return;

        if (!user) {
            localStorage.setItem("gemini_chats", JSON.stringify(chats));
        }
    }, [chats, user, authChecked]);

    // Save selected chat ID
    useEffect(() => {
        if (activeChatId) {
            localStorage.setItem("gemini_active_chat", activeChatId);
        } else {
            localStorage.removeItem("gemini_active_chat");
        }
    }, [activeChatId]);

    const activeChat = chats.find(
        (chat) => chat.id === activeChatId
    );

    const messages = activeChat ? activeChat.messages : [];

    const delay = (ms) =>
        new Promise((resolve) => setTimeout(resolve, ms));

    // Update assistant message
    const updateAssistantMessage = (chatId, messageId, text, isLoading) => {
        setChats((prevChats) =>
            prevChats.map((chat) =>
                chat.id === chatId
                    ? {
                        ...chat,
                        messages: chat.messages.map((message) =>
                            message.id === messageId
                                ? {
                                    ...message,
                                    text,
                                    loading: isLoading
                                }
                                : message
                        )
                    }
                    : chat
            )
        );
    };

    // Save chat to MongoDB
    const saveChatToMongoDB = async (chatId, title, messages) => {
        if (!user) return;

        try {
            const response = await fetch(`${API_URL}/api/chats`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    clientId: chatId,
                    title,
                    messages
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Chat save failed");
            }

            console.log("Chat saved successfully!");
        } catch (error) {
            console.error("MongoDB Save Error:", error);
        }
    };

    // Send prompt
    const onSent = async (prompt) => {
        const finalPrompt = prompt.trim();

        if (!finalPrompt || loading) return;

        const now = Date.now();
        const chatId = activeChatId || String(now);

        // Generate short chat title
        const chatTitle = finalPrompt.length > 35
            ? finalPrompt.slice(0, 35).trim() + "..."
            : finalPrompt;

        // Get previous messages
        const previousChat = chats.find(
            (chat) => chat.id === chatId
        );

        const previousMessages = previousChat?.messages || [];

        // Keep existing title or create a new one
        const finalChatTitle = previousChat?.title || chatTitle;

        // Prepare conversation history
        const conversationHistory = [
            ...previousMessages
                .filter((message) => message.text && !message.loading)
                .map((message) => ({
                    role: message.role,
                    content: message.text
                })),
            {
                role: "user",
                content: finalPrompt
            }
        ];

        const userMessageId = `${now}-user`;
        const assistantMessageId = `${now}-assistant`;

        setActiveChatId(chatId);
        setInput("");
        setLoading(true);

        const newMessages = [
            {
                id: userMessageId,
                role: "user",
                text: finalPrompt
            },
            {
                id: assistantMessageId,
                role: "assistant",
                text: "",
                loading: true
            }
        ];

        // Add messages to state
        setChats((prevChats) => {
            const existingChat = prevChats.find(
                (chat) => chat.id === chatId
            );

            if (existingChat) {
                return prevChats.map((chat) =>
                    chat.id === chatId
                        ? {
                            ...chat,
                            messages: [...chat.messages, ...newMessages]
                        }
                        : chat
                );
            }

            return [
                {
                    id: chatId,
                    title: chatTitle,
                    messages: newMessages
                },
                ...prevChats
            ];
        });

        let displayedText = "";
        let pendingText = "";
        let typingQueue = Promise.resolve();

        // Display response word by word
        const addTextToScreen = (text) => {
            displayedText += text;

            updateAssistantMessage(
                chatId,
                assistantMessageId,
                displayedText,
                true
            );
        };

        try {
            await runChat(conversationHistory, (chunk) => {
                pendingText += chunk;

                const words = pendingText.match(/\S+\s+/g) || [];

                if (words.length > 0) {
                    const completedWords = words.join("");

                    pendingText = pendingText.slice(
                        completedWords.length
                    );

                    typingQueue = typingQueue.then(async () => {
                        const wordParts = completedWords.match(/\S+\s*/g) || [];

                        for (const word of wordParts) {
                            addTextToScreen(word);
                            await delay(35);
                        }
                    });
                }
            });

            // Display remaining text
            if (pendingText) {
                const remainingText = pendingText;
                pendingText = "";

                typingQueue = typingQueue.then(async () => {
                    const wordParts = remainingText.match(/\S+\s*/g) || [];

                    for (const word of wordParts) {
                        addTextToScreen(word);
                        await delay(35);
                    }
                });
            }

            await typingQueue;

            updateAssistantMessage(
                chatId,
                assistantMessageId,
                displayedText,
                false
            );
        } catch (error) {
            console.error("Groq Error:", error);

            await typingQueue;

            displayedText = displayedText ||
                "Sorry! Something went wrong. Please try again.";

            updateAssistantMessage(
                chatId,
                assistantMessageId,
                displayedText,
                false
            );
        } finally {
            // Prepare final conversation for MongoDB
            const finalAssistantText = displayedText ||
                "Sorry! Something went wrong. Please try again.";

            const finalChatMessages = [
                ...previousMessages
                    .filter((message) => message.text && !message.loading)
                    .map((message) => ({
                        role: message.role,
                        text: message.text
                    })),
                {
                    role: "user",
                    text: finalPrompt
                },
                {
                    role: "assistant",
                    text: finalAssistantText
                }
            ];

            await saveChatToMongoDB(
                chatId,
                finalChatTitle,
                finalChatMessages
            );

            setLoading(false);
        }
    };

    // Create new chat
    const createNewChat = () => {
        if (loading) return;

        setActiveChatId(null);
        setInput("");
    };

    // Select old chat
    const selectChat = (id) => {
        if (loading) return;

        setActiveChatId(id);
        setInput("");
    };

    // Clear chats from UI
    const clearChats = () => {
        setChats([]);
        setActiveChatId(null);
        setInput("");

        localStorage.removeItem("gemini_chats");
        localStorage.removeItem("gemini_active_chat");
    };

    // Delete chat
    const deleteChat = async (id) => {
        if (loading) return;

        if (user) {
            try {
                const response = await fetch(`${API_URL}/api/chats/${id}`, {
                    method: "DELETE",
                    credentials: "include"
                });

                if (!response.ok) {
                    throw new Error("Chat delete failed");
                }
            } catch (error) {
                console.error("Delete Chat Error:", error);
                return;
            }
        }

        setChats((prevChats) =>
            prevChats.filter((chat) => chat.id !== id)
        );

        if (activeChatId === id) {
            setActiveChatId(null);
        }
    };

    // Context values
    const contextValue = {
        input,
        setInput,
        chats,
        activeChatId,
        messages,
        loading,
        user,
        setUser,
        authChecked,
        onSent,
        createNewChat,
        selectChat,
        deleteChat,
        clearChats
    };

    return (
        <Context.Provider value={contextValue}>
            {props.children}
        </Context.Provider>
    );
};

export default ContextProvider;
