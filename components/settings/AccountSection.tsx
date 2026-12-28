import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../store/AuthContext";
import { useExpenses } from "../../store/ExpenseContext";
import Constants from 'expo-constants';
import { CustomAlert } from "../ui/CustomAlert";

export const AccountSection: React.FC = () => {
    const { signOut } = useAuth();
    const { expenses, resetExpenses } = useExpenses();

    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: "",
        message: "",
        icon: undefined as any,
        buttons: [] as any[]
    });

    const closeAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));
    const showCustomAlert = (title: string, message: string, icon: any, buttons: any[] = [{ text: "OK" }]) => {
        setAlertConfig({ visible: true, title, message, icon, buttons });
    };

    const handleDeleteAll = async () => {
        let result: [string, string, any] = ["Entries Deleted", "All your income and expenses have been removed.", "checkmark-circle"];
        try {
            await resetExpenses();
        } catch (error) {
            console.error(error);
            result = ["Not Deleted", "Your entries could not be deleted. Check your internet connection and try again.", "warning"];
        }
        // wait for the confirm box to close first
        setTimeout(() => showCustomAlert(...result), 300);
    };

    return (
        <View className="mb-8">
            <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">Account & Data</Text>
            <View className="bg-white dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-800">
                {/* Sign Out */}
                <Pressable
                    onPress={() => {
                        showCustomAlert(
                            "Log Out",
                            "Are you sure you want to log out?",
                            "log-out",
                            [
                                { text: "Cancel", style: "cancel" },
                                { text: "Log Out", style: "destructive", onPress: () => signOut() }
                            ]
                        );
                    }}
                    className="flex-row items-center justify-between p-3 border-b border-gray-100 dark:border-gray-800 active:bg-gray-100 dark:active:bg-gray-800"
                >
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-red-50 dark:bg-red-900/20 rounded-full items-center justify-center mr-3">
                            <Ionicons name="log-out-outline" size={14} color="#EF4444" />
                        </View>
                        <Text className="text-sm font-medium text-red-600 dark:text-red-400">Log Out</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
                </Pressable>

                {/* Delete all entries */}
                <Pressable
                    disabled={expenses.length === 0}
                    onPress={() => {
                        showCustomAlert(
                            "Delete All Entries",
                            `This removes all ${expenses.length} income and expense entries from this account on every device. You can't undo it. Export them first if you may need them.`,
                            "trash",
                            [
                                { text: "Cancel", style: "cancel" },
                                { text: "Delete All", style: "destructive", onPress: handleDeleteAll }
                            ]
                        );
                    }}
                    className={`flex-row items-center justify-between p-3 active:bg-gray-100 dark:active:bg-gray-800 ${expenses.length === 0 ? 'opacity-40' : ''}`}
                >
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-red-50 dark:bg-red-900/20 rounded-full items-center justify-center mr-3">
                            <Ionicons name="trash-outline" size={14} color="#EF4444" />
                        </View>
                        <Text className="text-sm font-medium text-red-600 dark:text-red-400">Delete All Entries</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
                </Pressable>
            </View>

            {/* App Info */}
            <View className="items-center mt-6">
                <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 italic">Premium Edition</Text>
                <Text className="text-[10px] text-gray-300 dark:text-gray-600">DailyXpense v2.1.0 (PRO)</Text>
                <Text className="text-[9px] text-gray-300 dark:text-gray-700 mt-0.5">Build: {Constants.expoConfig?.version || 'Stable'}</Text>
            </View>

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                icon={alertConfig.icon}
                buttons={alertConfig.buttons}
                onClose={closeAlert}
            />
        </View>
    );
};
