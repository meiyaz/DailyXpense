import React, { createContext, useContext, useEffect, useState } from "react";
import { cloud, currentUser, onUserChange, type CloudUser } from "../lib/cloud";
import { adoptPreviousAccount } from "../lib/previousAccount";

type Problem = { message: string } | null;

interface AuthContextType {
    user: CloudUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    sendOtp: (email: string) => Promise<{ error: Problem }>;
    verifyOtp: (email: string, code: string) => Promise<{ error: Problem }>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<CloudUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // The last session opens right away, also without internet
        currentUser().then(setUser).finally(() => setIsLoading(false));
        return onUserChange(setUser);
    }, []);

    const sendOtp = async (email: string) => {
        try {
            await cloud.sendCode(email);
            return { error: null };
        } catch (e: any) {
            return { error: e };
        }
    };

    const verifyOtp = async (email: string, code: string) => {
        try {
            const session = await cloud.checkCode(email, code);
            await adoptPreviousAccount(session.user);
            await cloud.signIn(session);
            return { error: null };
        } catch (e: any) {
            return { error: e };
        }
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, sendOtp, verifyOtp, signOut: cloud.signOut }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
