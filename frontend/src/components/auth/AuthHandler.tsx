
import { useEffect, useState } from "react";

import Login from "./Login";
import Register from "./Register";
import PromptPage from "../prompt/PromptPage";
import CanvasPage from "../canvas/CanvasPage";

import { heartbeat } from "../../services/authApi";

type AuthView = "login" | "register";
type AppView = "prompt" | "canvas";

export default function AuthHandler() {
    const [authenticated, setAuthenticated] = useState(
        () => Boolean(localStorage.getItem("loom_token"))
    );

    const [authView, setAuthView] = useState<AuthView>("login");

    const [userName, setUserName] = useState(
        () => localStorage.getItem("loom_username") || "Account"
    );

    const [initialPrompt, setInitialPrompt] = useState<{ canvasId: number; prompt: string } | null>(null);

    const [canvasId, setCanvasId] = useState<number | null>(() => {
        const storedCanvasId = localStorage.getItem("loom_current_canvas");
        return storedCanvasId ? Number(storedCanvasId) : null;
    });

    const [appView, setAppView] = useState<AppView>(() => {
        const storedCanvasId = localStorage.getItem("loom_current_canvas");
        return storedCanvasId ? "canvas" : "prompt";
    });

    useEffect(() => {
        if (!authenticated) return;

        heartbeat().catch((error) => {
            console.error("Heartbeat failed:", error);
        });

        const interval = window.setInterval(() => {
            heartbeat().catch((error) => {
                console.error("Heartbeat failed:", error);
            });
        }, 60_000);

        return () => window.clearInterval(interval);
    }, [authenticated]);

    function handleSelectCanvas(selectedCanvasId: number) {
        setInitialPrompt(null);
        localStorage.setItem(
            "loom_current_canvas",
            selectedCanvasId.toString()
        );

        setCanvasId(selectedCanvasId);
        setAppView("canvas");
    }

    function handleCanvasCreated(canvas: {
        id: number;
        title: string;
        created_at: string;
        updated_at: string;
    }, prompt: string) {
        setInitialPrompt({ canvasId: canvas.id, prompt });
        setCanvasId(canvas.id);

        localStorage.setItem(
            "loom_current_canvas",
            canvas.id.toString()
        );

        setAppView("canvas");
    }

    function handleHome() {
        localStorage.removeItem("loom_current_canvas");

        setCanvasId(null);
        setAppView("prompt");
    }

    function handleLogout() {
        Object.keys(localStorage)
            .filter((key) => key.startsWith("nexus_conversation_"))
            .forEach((key) => localStorage.removeItem(key));
        setInitialPrompt(null);
        localStorage.removeItem("loom_token");
        localStorage.removeItem("loom_username");
        localStorage.removeItem("loom_current_canvas");

        setUserName("Account");
        setCanvasId(null);
        setAuthenticated(false);
        setAppView("prompt");
        setAuthView("login");
    }

    if (authenticated) {
        return (
            <div className="min-h-screen">
                {appView === "prompt" ? (
                    <PromptPage
                        userName={userName}
                        onSelectCanvas={handleSelectCanvas}
                        onSend={handleCanvasCreated}
                        onLogout={handleLogout}
                    />
                ) : (
                    <CanvasPage
                        canvasId={canvasId!}
                        initialPrompt={initialPrompt?.canvasId === canvasId ? initialPrompt.prompt : undefined}
                        onInitialPromptHandled={() => setInitialPrompt(null)}
                        userName={userName}
                        onHome={handleHome}
                        onLogout={handleLogout}
                        onSelectCanvas={handleSelectCanvas}
                        onCanvasUpdated={() => { }}
                    />
                )}
            </div>
        );
    }

    if (authView === "register") {
        return (
            <Register
                onRegistered={(token, registeredUserName) => {
                    localStorage.setItem("loom_token", token);
                    localStorage.setItem("loom_username", registeredUserName);

                    setUserName(registeredUserName);
                    setAuthenticated(true);
                    setAppView("prompt");
                }}
                onBackToLogin={() => {
                    setAuthView("login");
                }}
            />
        );
    }

    return (
        <Login
            onLogin={(loggedInUserName) => {
                localStorage.setItem("loom_username", loggedInUserName);

                setUserName(loggedInUserName);
                setAuthenticated(true);
                setAppView("prompt");
            }}
            onRegister={() => {
                setAuthView("register");
            }}
        />
    );
}
