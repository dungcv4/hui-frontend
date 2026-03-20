import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { customerAuthAPI } from '../services/api';

const CustomerAuthContext = createContext(null);

export const CustomerAuthProvider = ({ children }) => {
    const [member, setMember] = useState(null);
    const [loading, setLoading] = useState(true);
    const [token, setToken] = useState(localStorage.getItem('customer_token'));

    const clearAuthData = useCallback(() => {
        setToken(null);
        setMember(null);
        localStorage.removeItem('customer_token');
        localStorage.removeItem('customer_member');
    }, []);

    useEffect(() => {
        const initAuth = async () => {
            const savedToken = localStorage.getItem('customer_token');
            const savedMember = localStorage.getItem('customer_member');

            if (savedToken && savedMember) {
                try {
                    setToken(savedToken);
                    setMember(JSON.parse(savedMember));

                    const response = await customerAuthAPI.getMe();
                    setMember(response.data);
                    localStorage.setItem('customer_member', JSON.stringify(response.data));
                } catch (error) {
                    console.error('Customer auth verification failed:', error);
                    if (error.response?.status === 401) {
                        clearAuthData();
                    }
                }
            }
            setLoading(false);
        };

        initAuth();
    }, [clearAuthData]);

    const login = async (phone, password) => {
        try {
            const response = await customerAuthAPI.login(phone, password);
            const { access_token, member: memberData } = response.data;

            setToken(access_token);
            setMember(memberData);
            localStorage.setItem('customer_token', access_token);
            localStorage.setItem('customer_member', JSON.stringify(memberData));

            return { success: true };
        } catch (error) {
            console.error('Customer login failed:', error);
            return {
                success: false,
                error: error.response?.data?.detail || 'Đăng nhập thất bại'
            };
        }
    };

    const logout = clearAuthData;

    const value = {
        member,
        token,
        loading,
        login,
        logout,
        isAuthenticated: !!token && !!member,
    };

    return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
};

export const useCustomerAuth = () => {
    const context = useContext(CustomerAuthContext);
    if (!context) {
        throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
    }
    return context;
};
