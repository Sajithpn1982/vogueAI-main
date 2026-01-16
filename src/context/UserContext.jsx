import React, { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext();
const API_URL = 'https://api-fashion-ai.blacksky-cb6688f2.southindia.azurecontainerapps.io';
export function UserProvider({ children }) {
    const [userProfile, setUserProfile] = useState(() => {
        const saved = localStorage.getItem('vogueAI_profile');
        return saved ? JSON.parse(saved) : {};
    });

    const [wishlist, setWishlist] = useState(() => {
        const saved = localStorage.getItem('vogueAI_wishlist');
        try {
            const parsed = saved ? JSON.parse(saved) : [];
            // Migration: If legacy data (number) exists, reset to empty array
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    });

    const [threadId, setThreadId] = useState(() => {
        return localStorage.getItem('vogueAI_threadId') || null;
    });

    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [onboarded, setOnboarded] = useState(() => {
        return !!localStorage.getItem('vogueAI_onboarded');
    });

    // Verify token on mount
    useEffect(() => {
        const token = localStorage.getItem('vogueAI_token');
        if (token) {
            fetch('/api/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            })
                .then(res => res.json())
                .then(data => {

                    if (data.valid) {
                        setIsAuthenticated(true);
                        // Sync profile if returned (handles token refreshing)
                        if (data.profile) {
                            console.log('Syncing user profile from server verify...');
                            setUserProfile(prev => ({ ...prev, ...data.profile }));
                        }
                    } else {
                        logout();
                    }
                })
                .catch(() => logout());
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('vogueAI_profile', JSON.stringify(userProfile));
    }, [userProfile]);

    useEffect(() => {
        localStorage.setItem('vogueAI_wishlist', JSON.stringify(wishlist));
    }, [wishlist]);

    useEffect(() => {
        if (threadId) localStorage.setItem('vogueAI_threadId', threadId);
        else localStorage.removeItem('vogueAI_threadId');
    }, [threadId]);

    useEffect(() => {
        if (onboarded) localStorage.setItem('vogueAI_onboarded', 'true');
        else localStorage.removeItem('vogueAI_onboarded');
    }, [onboarded]);
const login = async (email, password) => {
    try {
        console.log('Sending login request to server...');

        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        console.log('Response status:', res.status);

        const data = await res.json();
        console.log('Response body:', data);

        if (!res.ok) {
            return {
                success: false,
                message: data.message || 'Login failed'
            };
        }

        if (data.access_token) {
            localStorage.setItem('vogueAI_token', data.access_token);

            // Optional: decode JWT or fetch profile separately
            setIsAuthenticated(true);

            return { success: true };
        }

        return {
            success: false,
            message: 'Invalid login response'
        };

    } catch (err) {
        console.error('Login Error:', err);
        return {
            success: false,
            message: 'Server error: ' + err.message
        };
    }
};


    const logout = () => {
        setIsAuthenticated(false);
        setOnboarded(false);
        setUserProfile({});
        setWishlist([]);
        setThreadId(null);
        localStorage.clear();
    };

    const completeOnboarding = (profileUpdates) => {
        setUserProfile(prev => ({ ...prev, ...profileUpdates }));
        setOnboarded(true);
    };

    const addToWishlist = (item) => {
        setWishlist(prev => {
            // Avoid duplicates
            if (prev.some(i => i.name === item.name)) return prev;
            return [...prev, item];
        });
    };

    const removeFromWishlist = (itemName) => {
        setWishlist(prev => prev.filter(i => i.name !== itemName));
    };

    return (
        <UserContext.Provider value={{
            userProfile,
            wishlist,
            isAuthenticated,
            onboarded,
            threadId,
            setThreadId,
            login,
            logout,
            completeOnboarding,
            addToWishlist,
            removeFromWishlist
        }}>
            {children}
        </UserContext.Provider>
    );
}

export function useUser() {
    return useContext(UserContext);
}
