
import React, { useContext, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './Main.css';
import { assets } from '../../assets/assets';
import { Context } from '../../context/context';

const API_URL ="https://gemini-ai-backend-1.onrender.com";

const Main = () => {
    const {
        input,
        setInput,
        onSent,
        messages,
        loading,
        user,
        setUser,
        clearChats
    } = useContext(Context);

    const [showAuthModal, setShowAuthModal] = useState(false);
    const [authMode, setAuthMode] = useState("login");
    const [showPassword, setShowPassword] = useState(false);
    const [toast, setToast] = useState("");

    const [authForm, setAuthForm] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [authLoading, setAuthLoading] = useState(false);
    const [authError, setAuthError] = useState("");

    // Toast notification
    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => {
            setToast("");
        }, 3000);

        return () => clearTimeout(timer);
    }, [toast]);

    // Handle form input changes
    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setAuthForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Login / Signup
    const handleAuthSubmit = async (e) => {
        e.preventDefault();

        setAuthLoading(true);
        setAuthError("");

        try {
            // Signup first
            if (authMode === "signup") {
                const signupResponse = await fetch(
                    `${API_URL}/api/auth/signup`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        credentials: "include",
                        body: JSON.stringify(authForm)
                    }
                );

                const signupData = await signupResponse.json();

                if (!signupResponse.ok) {
                    throw new Error(
                        signupData.message || "Signup failed"
                    );
                }
            }

            // Login after signup, or directly in login mode
            const loginResponse = await fetch(
                `${API_URL}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        email: authForm.email,
                        password: authForm.password
                    })
                }
            );

            const loginData = await loginResponse.json();

            if (!loginResponse.ok) {
                throw new Error(
                    loginData.message || "Login failed"
                );
            }

            setUser(loginData.user);
            setShowAuthModal(false);
            setShowPassword(false);

            setAuthForm({
                name: "",
                email: "",
                password: ""
            });

            setToast(
                authMode === "signup"
                    ? "Account Created Successfully!"
                    : "Login Successfully!"
            );

        } catch (error) {
            setAuthError(error.message);

        } finally {
            setAuthLoading(false);
        }
    };

    // Logout
    const handleLogout = async () => {
        try {
            const response = await fetch(
                `${API_URL}/api/auth/logout`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Logout failed");
            }

            clearChats();
            setUser(null);
            setToast("Logout Successfully!");

        } catch (error) {
            setToast("Unable to logout. Please try again.");
        }
    };

    // Open login/signup modal
    const openAuthModal = (mode) => {
        setAuthMode(mode);
        setAuthError("");
        setShowPassword(false);
        setShowAuthModal(true);
    };

    // Switch between login and signup
    const switchAuthMode = (mode) => {
        setAuthMode(mode);
        setAuthError("");
        setShowPassword(false);

        setAuthForm((prev) => ({
            ...prev,
            name: ""
        }));
    };

    // Chat submit
    const handleSubmit = (e) => {
        e.preventDefault();

        if (!input.trim() || loading) return;

        onSent(input);
    };

    // Suggestion card click
    const handleCardClick = (prompt) => {
        if (loading) return;

        setInput("");
        onSent(prompt);
    };

    // Suggestion cards
    const suggestionCards = [
        {
            text: "Suggest beautiful places to visit",
            icon: assets.compass_icon,
            prompt: "Suggest beautiful places to visit"
        },
        {
            text: "Briefly explain quantum computing",
            icon: assets.bulb_icon,
            prompt: "Briefly explain quantum computing"
        },
        {
            text: "Brainstorm team bonding activity",
            icon: assets.message_icon,
            prompt: "Suggest creative team bonding activities"
        },
        {
            text: "Improve the readability of my code",
            icon: assets.code_icon,
            prompt: "Improve the readability of my code"
        }
    ];

    return (
        <div className="main">

            {/* Toast Notification */}
            {toast && (
                <div className="toast-message">
                    <span>✓</span>
                    {toast}
                </div>
            )}

            {/* Navbar */}
            <div className="nav">

                <div className="logo">
                    <img
                        src={assets.gemini_icon}
                        alt="Gemini Logo"
                    />
                    <span>Gemini</span>
                </div>

                <div className="nav-auth">
                    {user ? (
                        <>
                            <div className="logged-user">
                                <img
                                    src={assets.user_icon}
                                    alt="User"
                                />
                                <span>{user.name}</span>
                            </div>

                            <button
                                className="auth-nav-button logout-button"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <button
                            className="auth-nav-button"
                            onClick={() => openAuthModal("login")}
                        >
                            Login / Sign up
                        </button>
                    )}
                </div>
            </div>

            {/* Login / Signup Popup */}
            {showAuthModal && (
                <div
                    className="auth-overlay"
                    onClick={() => setShowAuthModal(false)}
                >
                    <div
                        className="auth-card"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="auth-close"
                            onClick={() => setShowAuthModal(false)}
                        >
                            ×
                        </button>

                        <div className="auth-heading">
                            <h2>
                                {authMode === "login"
                                    ? "Welcome Back"
                                    : "Create Account"}
                            </h2>

                            <p>
                                {authMode === "login"
                                    ? "Login to save your conversations"
                                    : "Sign up to get your personal chat history"}
                            </p>
                        </div>

                        {/* Login / Signup Tabs */}
                        <div className="auth-tabs">
                            <button
                                type="button"
                                className={authMode === "login" ? "active" : ""}
                                onClick={() => switchAuthMode("login")}
                            >
                                Login
                            </button>

                            <button
                                type="button"
                                className={authMode === "signup" ? "active" : ""}
                                onClick={() => switchAuthMode("signup")}
                            >
                                Sign up
                            </button>
                        </div>

                        {/* Authentication Form */}
                        <form
                            className="auth-form"
                            onSubmit={handleAuthSubmit}
                        >
                            {authMode === "signup" && (
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Your name"
                                    value={authForm.name}
                                    onChange={handleFormChange}
                                    required
                                />
                            )}

                            <input
                                type="email"
                                name="email"
                                placeholder="Email address"
                                value={authForm.email}
                                onChange={handleFormChange}
                                required
                            />

                            <div className="password-field">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Password"
                                    value={authForm.password}
                                    onChange={handleFormChange}
                                    required
                                    minLength={6}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    <i
                                        className={
                                            showPassword
                                                ? "fa-regular fa-eye-slash"
                                                : "fa-regular fa-eye"
                                        }
                                    ></i>
                                </button>
                            </div>

                            {/* Error Message */}
                            {authError && (
                                <p className="auth-error">
                                    {authError}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={authLoading}
                            >
                                {authLoading
                                    ? "Please wait..."
                                    : authMode === "login"
                                        ? "Login"
                                        : "Create Account"}
                            </button>
                        </form>

                        {/* Switch Login / Signup */}
                        <p className="auth-switch">
                            {authMode === "login"
                                ? "Don't have an account?"
                                : "Already have an account?"}

                            <button
                                type="button"
                                onClick={() =>
                                    switchAuthMode(
                                        authMode === "login"
                                            ? "signup"
                                            : "login"
                                    )
                                }
                            >
                                {authMode === "login" ? "Sign up" : "Login"}
                            </button>
                        </p>

                        <p className="guest-note">
                            You can also continue using Gemini as a guest.
                        </p>
                    </div>
                </div>
            )}

            {/* Main Container */}
            <div className="main-container">

                {messages.length === 0 ? (
                    <>
                        {/* Greeting */}
                        <div className="greet">
                            <p>
                                <span>Hello {user?.name || "Nikhil"},</span>
                            </p>

                            <p>How can I help you today?</p>
                        </div>

                        {/* Suggestion Cards */}
                        <div className="cards">
                            {suggestionCards.map((card, index) => (
                                <div
                                    className={`card ${loading ? "card-disabled" : ""}`}
                                    key={index}
                                    onClick={() => handleCardClick(card.prompt)}
                                    role="button"
                                    tabIndex={loading ? -1 : 0}
                                    onKeyDown={(e) => {
                                        if (
                                            (e.key === "Enter" || e.key === " ") &&
                                            !loading
                                        ) {
                                            e.preventDefault();
                                            handleCardClick(card.prompt);
                                        }
                                    }}
                                >
                                    <p>{card.text}</p>

                                    <img
                                        src={card.icon}
                                        alt=""
                                    />
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    /* Chat Messages */
                    <div className="result">
                        {messages.map((message) => (
                            <div
                                className={`result-message ${message.role} ${
                                    message.loading ? "typing" : ""
                                }`}
                                key={message.id}
                            >
                                {/* Different avatar for user and Gemini */}
                                <img
                                    className="message-avatar"
                                    src={
                                        message.role === "user"
                                            ? assets.user_icon
                                            : assets.gemini_icon
                                    }
                                    alt={
                                        message.role === "user"
                                            ? "User"
                                            : "Gemini"
                                    }
                                />

                                {message.role === "user" ? (
                                    <p className="user-message-text">
                                        {message.text}
                                    </p>
                                ) : (
                                    <div className="assistant-content">
                                        {message.loading && !message.text ? (
                                            <div className="loading-indicator">
                                                <div className="loader-dots">
                                                    <span></span>
                                                    <span></span>
                                                    <span></span>
                                                </div>

                                                <p>
                                                    Thinking and preparing your answer...
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="markdown-content">
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkGfm]}
                                                >
                                                    {message.text}
                                                </ReactMarkdown>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Search Box */}
            <div className="main-bottom">
                <form
                    className="search-box"
                    onSubmit={handleSubmit}
                >
                    <input
                        type="text"
                        placeholder="Enter prompt here"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                    />

                    <div className="search-icons">
                        <img
                            src={assets.gallery_icon}
                            alt="Gallery"
                        />

                        <img
                            src={assets.mic_icon}
                            alt="Microphone"
                        />

                        <button
                            type="submit"
                            className="send-button"
                            disabled={!input.trim() || loading}
                        >
                            <img
                                src={assets.send_icon}
                                alt="Send"
                            />
                        </button>
                    </div>
                </form>

                <p className="bottom-info">
                    Gemini may display inaccurate info, including about people,
                    so double-check its responses.
                     <p>NIKHIL DHAKAD</p>
                </p>
               
            </div>
        </div>
    );
};

export default Main;
