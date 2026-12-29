import React from 'react';
import { View, Text, TextInput, Pressable, Modal, ScrollView } from 'react-native';
import { Ionicons } from "@expo/vector-icons";
import { useSettings } from "../../store/SettingsContext";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../../lib/categories";

interface CategoryModalProps {
    visible: boolean;
    onClose: () => void;
    editingCategory: any;
    newCategoryName: string;
    setNewCategoryName: (val: string) => void;
    newCategoryType: 'expense' | 'income';
    setNewCategoryType: (val: 'expense' | 'income') => void;
    newCategoryIcon: string;
    setNewCategoryIcon: (val: string) => void;
    newCategoryColor: string;
    setNewCategoryColor: (val: string) => void;
    newCategoryGroup: string;
    setNewCategoryGroup: (val: string) => void;
    handleSaveCategory: () => void;
    handleDeleteFromModal: () => void;
    isDark: boolean;
}

const Label = ({ children }: { children: React.ReactNode }) => (
    <Text className="text-xs font-bold text-gray-400 mb-2 uppercase">{children}</Text>
);

export const CategoryModal: React.FC<CategoryModalProps> = ({
    visible,
    onClose,
    editingCategory,
    newCategoryName,
    setNewCategoryName,
    newCategoryType,
    setNewCategoryType,
    newCategoryIcon,
    setNewCategoryIcon,
    newCategoryColor,
    setNewCategoryColor,
    newCategoryGroup,
    setNewCategoryGroup,
    handleSaveCategory,
    handleDeleteFromModal,
    isDark
}) => {
    const { categories, isPremium } = useSettings();
    const groups = [...new Set(categories.map((c) => c.group).filter(Boolean))] as string[];
    const ready = Boolean(newCategoryName.trim());

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <Pressable className="flex-1 bg-black/50 justify-end" onPress={onClose}>
                <Pressable className="bg-white dark:bg-gray-900 rounded-t-3xl h-[85%] shadow-2xl p-5" onPress={(e) => e.stopPropagation()}>
                    <View className="flex-row justify-between items-center mb-4">
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: newCategoryColor }} className="w-10 h-10 rounded-xl items-center justify-center mr-3">
                                <Ionicons name={newCategoryIcon as any} size={20} color="white" />
                            </View>
                            <Text className="text-xl font-bold text-gray-800 dark:text-white">{editingCategory ? "Edit Category" : "New Category"}</Text>
                        </View>
                        <Pressable onPress={onClose} accessibilityLabel="Close" className="p-1 bg-gray-100 dark:bg-gray-800 rounded-full">
                            <Ionicons name="close" size={20} color="#6b7280" />
                        </Pressable>
                    </View>

                    <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        <Label>Name</Label>
                        <TextInput
                            className="text-xl font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl mb-5"
                            value={newCategoryName}
                            onChangeText={setNewCategoryName}
                            placeholder="e.g. Subscriptions"
                            placeholderTextColor="#9ca3af"
                            maxLength={30}
                        />

                        <View className="flex-row gap-3 mb-5">
                            <Pressable
                                onPress={() => setNewCategoryType('expense')}
                                className={`flex-1 py-3 items-center rounded-xl border ${newCategoryType === 'expense' ? 'bg-red-50 dark:bg-red-900/20 border-red-500' : 'bg-gray-50 dark:bg-gray-800 border-transparent'}`}
                            >
                                <Text className={`font-bold ${newCategoryType === 'expense' ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>Expense</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setNewCategoryType('income')}
                                className={`flex-1 py-3 items-center rounded-xl border ${newCategoryType === 'income' ? 'bg-green-50 dark:bg-green-900/20 border-green-500' : 'bg-gray-50 dark:bg-gray-800 border-transparent'}`}
                            >
                                <Text className={`font-bold ${newCategoryType === 'income' ? 'text-green-500' : 'text-gray-500 dark:text-gray-400'}`}>Income</Text>
                            </Pressable>
                        </View>

                        <Label>Group {isPremium ? "(optional)" : "(Pro)"}</Label>
                        {isPremium ? (
                            <>
                                <TextInput
                                    className="text-base font-semibold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 px-4 py-3 rounded-2xl mb-3"
                                    value={newCategoryGroup}
                                    onChangeText={setNewCategoryGroup}
                                    placeholder="e.g. Home, Kids, Work"
                                    placeholderTextColor="#9ca3af"
                                    maxLength={20}
                                />
                                {groups.length > 0 && (
                                    <View className="flex-row flex-wrap gap-2 mb-2">
                                        {groups.map((group) => {
                                            const chosen = newCategoryGroup.trim() === group;
                                            return (
                                                <Pressable
                                                    key={group}
                                                    onPress={() => setNewCategoryGroup(chosen ? "" : group)}
                                                    className={`px-3 py-1.5 rounded-full border ${chosen ? 'bg-primary border-primary' : 'border-gray-200 dark:border-gray-700'}`}
                                                >
                                                    <Text className={`text-xs font-bold ${chosen ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}>{group}</Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                )}
                            </>
                        ) : (
                            <Text className="text-xs text-gray-400 mb-3">Turn on Pro in Settings to put categories into groups.</Text>
                        )}

                        <View className="mt-3">
                            <Label>Color</Label>
                            <View className="flex-row flex-wrap gap-2 mb-5">
                                {[...new Set([...CATEGORY_COLORS, newCategoryColor])].map((color) => (
                                    <Pressable
                                        key={color}
                                        onPress={() => setNewCategoryColor(color)}
                                        accessibilityRole="radio"
                                        accessibilityState={{ checked: newCategoryColor === color }}
                                        accessibilityLabel={`Color ${color}`}
                                        style={{ backgroundColor: color }}
                                        className="w-9 h-9 rounded-full items-center justify-center"
                                    >
                                        {newCategoryColor === color && <Ionicons name="checkmark" size={18} color="white" />}
                                    </Pressable>
                                ))}
                            </View>
                        </View>

                        <Label>Icon</Label>
                        <View className="flex-row flex-wrap bg-gray-50 dark:bg-gray-800 rounded-2xl p-2 mb-5">
                            {[...new Set([newCategoryIcon, ...CATEGORY_ICONS])].map((icon) => (
                                <Pressable
                                    key={icon}
                                    onPress={() => setNewCategoryIcon(icon)}
                                    accessibilityLabel={`Icon ${icon}`}
                                    className={`w-11 h-11 items-center justify-center rounded-xl ${newCategoryIcon === icon ? 'bg-primary' : ''}`}
                                >
                                    <Ionicons name={icon as any} size={20} color={newCategoryIcon === icon ? 'white' : (isDark ? '#9ca3af' : '#4b5563')} />
                                </Pressable>
                            ))}
                        </View>
                    </ScrollView>

                    <View className="gap-3 pt-3">
                        <Pressable
                            onPress={handleSaveCategory}
                            className={`p-4 rounded-xl items-center ${ready ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-700'}`}
                            disabled={!ready}
                        >
                            <Text className={`font-bold ${ready ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}>{editingCategory ? "Update Category" : "Create Category"}</Text>
                        </Pressable>

                        {editingCategory && (
                            <Pressable
                                onPress={handleDeleteFromModal}
                                className="p-4 rounded-xl items-center bg-red-50 dark:bg-red-900/20"
                            >
                                <Text className="font-bold text-red-600 dark:text-red-400">Delete Category</Text>
                            </Pressable>
                        )}
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
};
