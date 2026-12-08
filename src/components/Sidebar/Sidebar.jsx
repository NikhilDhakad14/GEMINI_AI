
import React, { useState, useContext } from "react";
import "./Sidebar.css";
import { assets } from "../../assets/assets";
import { Context } from "../../context/context";

const Sidebar = () => {

    const [extended, setExtended] = useState(false);

    const {
        chats,
        activeChatId,
        createNewChat,
        selectChat,
        deleteChat
    } = useContext(Context);

    const handleNewChat = () => {
        createNewChat();
    };

    const handleSelectChat = (id) => {
        selectChat(id);
    };

    const handleDeleteChat = (e, id) => {
        e.stopPropagation();
        deleteChat(id);
    };

    return (
        <div className="sidebar-shell">

            <div className={`sidebar ${extended ? "extended" : ""}`}>

                <div className="top">

                    <img
                        onClick={() => setExtended(!extended)}
                        src={assets.menu_icon}
                        alt="menu"
                        className="menu"
                    />

                    <div
                        className="new-chat"
                        onClick={handleNewChat}
                    >
                        <img src={assets.plus_icon} alt="plus" />
                        {extended && <p>New Chat</p>}
                    </div>

                    <div className="recent">

                        {extended && (
                            <p className="recent-title">Recent Chats</p>
                        )}

                        {chats.map((chat) => (

                            <div
                                className={`recent-entry ${
                                    activeChatId === chat.id ? "active" : ""
                                }`}
                                key={chat.id}
                                title={chat.title}
                                onClick={() => handleSelectChat(chat.id)}
                            >

                                <img
                                    src={assets.message_icon}
                                    alt="message"
                                />

                                {extended && (
                                    <>
                                        <p>{chat.title}</p>

                                        <button
                                            className="delete-chat"
                                            onClick={(e) => handleDeleteChat(e, chat.id)}
                                            title="Delete chat"
                                        >
                                            ×
                                        </button>
                                    </>
                                )}

                            </div>

                        ))}

                    </div>

                </div>

                <div className="bottom">

                    <div className="bottom-item recent-entry">
                        <img src={assets.question_icon} alt="help" />
                        {extended && <p>Help</p>}
                    </div>

                    <div className="bottom-item recent-entry">
                        <img src={assets.history_icon} alt="history" />
                        {extended && <p>History</p>}
                    </div>

                    <div className="bottom-item recent-entry">
                        <img src={assets.setting_icon} alt="settings" />
                        {extended && <p>Settings</p>}
                    </div>

                </div>

            </div>

        </div>
    );
};

export default Sidebar;
