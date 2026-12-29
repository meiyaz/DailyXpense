import { useAccent } from "../store/useAccent";
import * as LocalAuthentication from 'expo-local-authentication';

import { Platform, Linking } from 'react-native';

import { View, Text, Modal, TextInput, ScrollView, Pressable, TouchableOpacity, FlatList, useColorScheme as useRNColorScheme, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useSettings } from "../store/SettingsContext";
import { SyncService } from "../services/SyncService";
import { registerForPushNotificationsAsync, isNotificationSupported } from "../lib/notifications";
import { useState } from "react";

import { SafeTimePicker } from "../components/SafeTimePicker";
import { ProfileSection } from "../components/settings/ProfileSection";
import { CategoriesSection } from "../components/settings/CategoriesSection";
import { AppSettingsSection } from "../components/settings/AppSettingsSection";
import { SecuritySection } from "../components/settings/SecuritySection";
import { PremiumSection } from "../components/settings/PremiumSection";
import { AccountSection } from "../components/settings/AccountSection";
import { CategoryModal } from "../components/settings/CategoryModal";
import { ACCENTS, type AccentColor } from "../lib/accent";
import { randomColor } from "../lib/categories";
import { useExpenses } from "../store/ExpenseContext";
import { CustomAlert } from "../components/ui/CustomAlert";

const PROFILE_ICONS = [
    "person", "person-circle", "person-add", "people", "briefcase",
    "school", "business", "laptop", "easel", "library",
    "glasses", "shirt", "happy", "star", "heart"
];

const CURRENCIES = [
    { symbol: "₹", name: "INR", locale: "en-IN" },
    { symbol: "$", name: "USD", locale: "en-US" },
    { symbol: "€", name: "EUR", locale: "de-DE" },
    { symbol: "£", name: "GBP", locale: "en-GB" },
    { symbol: "¥", name: "JPY", locale: "ja-JP" }
];

export default function Settings() {
    const accent = useAccent();
    const router = useRouter();
    // const { signOut, user } = useAuth(); // Unused
    const {
        currency, theme, accentColor, categories,
        reminderTime,
        securityPin,
        avatar, name,
        updateSettings,
        addCategory,
        updateCategory,
        deleteCategory,
    } = useSettings();
    const { renameCategory } = useExpenses();
    const systemScheme = useRNColorScheme();
    const isDark = theme === 'system' ? systemScheme === 'dark' : theme === 'dark';

    const [newName, setNewName] = useState(name);
    const styles = createStyles(isDark);
    const [isEditingName, setIsEditingName] = useState(false);
    const [showAvatarPicker, setShowAvatarPicker] = useState(false);
    const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
    const [showThemePicker, setShowThemePicker] = useState(false);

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

    const [showCategoryCreator, setShowCategoryCreator] = useState(false);
    const [editingCategory, setEditingCategory] = useState<any>(null); // Store category being edited
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryIcon, setNewCategoryIcon] = useState("pricetag");
    const [newCategoryType, setNewCategoryType] = useState<'expense' | 'income'>('expense');
    const [newCategoryColor, setNewCategoryColor] = useState(randomColor);
    const [newCategoryGroup, setNewCategoryGroup] = useState("");

    const [showBudgetModal, setShowBudgetModal] = useState(false);
    const [tempBudget, setTempBudget] = useState("");

    const [showTimePicker, setShowTimePicker] = useState(false);
    const [tempPickerDate, setTempPickerDate] = useState(new Date());

    const [showMaxAmountModal, setShowMaxAmountModal] = useState(false);
    const [tempMaxAmount, setTempMaxAmount] = useState("");



    const getDateFromTimeStr = (timeStr: string) => {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const date = new Date();
        date.setHours(hours || 0, minutes || 0, 0, 0);
        return date;
    };

    const [showPinModal, setShowPinModal] = useState(false);
    const [tempPin, setTempPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [pinStep, setPinStep] = useState<'enter' | 'confirm'>('enter');

    const [isSyncing, setIsSyncing] = useState(false);

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            await SyncService.sync({ force: true });
            showCustomAlert("Sync Complete", "Your data has been successfully synced to the cloud.", "cloud-done");
        } catch (e) {
            console.error(e);
            showCustomAlert("Sync Failed", "Please check your internet connection.", "alert-circle");
        } finally {
            setIsSyncing(false);
        }
    };

    const handleToggleNotifications = async (value: boolean) => {
        if (value) {
            if (!isNotificationSupported()) {
                updateSettings({ notificationsEnabled: false });
                showCustomAlert(
                    "Not Supported",
                    "Notifications are currently unavailable in the Android Expo Go app due to platform restrictions. Please use a Development Build.",
                    "construct",
                    [{ text: "OK", style: "default" }]
                );
                return;
            }

            const granted = await registerForPushNotificationsAsync();
            if (granted) {
                updateSettings({ notificationsEnabled: true });
                // Optional: Immediate feedback
                // scheduleNotification("Notifications Enabled", "You're all set!");
            } else {
                updateSettings({ notificationsEnabled: false });
                const alertButtons = [
                    { text: "Cancel", style: "cancel" }
                ] as any[];

                if (Platform.OS !== 'web') {
                    alertButtons.push({ text: "Open Settings", onPress: () => Linking.openSettings() });
                } else {
                    // For web, maybe just a helpful message in the alerts content, but we can't deep-link to browser settings easily.
                    // The alert message already says "enable in system settings".
                }

                showCustomAlert(
                    "Permission Required",
                    Platform.OS === 'web'
                        ? "Notifications are blocked. Please click the lock icon in your address bar to allow them."
                        : "Please enable notifications in your system settings to receive reminders.",
                    "settings",
                    alertButtons
                );
            }
        } else {
            updateSettings({ notificationsEnabled: false });
        }
    };

    const openCategoryCreator = () => {
        setEditingCategory(null);
        setNewCategoryName("");
        setNewCategoryIcon("pricetag");
        setNewCategoryType("expense");
        setNewCategoryColor(randomColor());
        setNewCategoryGroup("");
        setShowCategoryCreator(true);
    };

    const openCategoryEditor = (cat: any) => {
        setEditingCategory(cat);
        setNewCategoryName(cat.name);
        setNewCategoryIcon(cat.icon);
        setNewCategoryType(cat.type || 'expense');
        setNewCategoryColor(cat.color);
        setNewCategoryGroup(cat.group || "");
        setShowCategoryCreator(true);
    };

    const handleSaveCategory = () => {
        const name = newCategoryName.trim();
        if (!name) return;

        // Entries find their category by name, so two categories cannot share one
        const taken = categories.some((c) => c.id !== editingCategory?.id && c.name.toLowerCase() === name.toLowerCase());
        if (taken) {
            showCustomAlert("Name Already Used", `You already have a category called "${name}".`, "alert-circle");
            return;
        }

        const group = newCategoryGroup.trim() || undefined;
        if (editingCategory) {
            updateCategory(editingCategory.id, name, newCategoryColor, newCategoryIcon, newCategoryType, group);
            if (name !== editingCategory.name) renameCategory(editingCategory.name, name);
        } else {
            addCategory(name, newCategoryColor, newCategoryIcon, newCategoryType, group);
        }

        setShowCategoryCreator(false);
        setNewCategoryName("");
        setNewCategoryIcon("pricetag");
        setEditingCategory(null);
    };

    const handleDeleteFromModal = () => {
        if (!editingCategory) return;

        showCustomAlert(
            "Delete Category",
            `Are you sure you want to delete "${editingCategory.name}" ? `,
            "trash",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => {
                        deleteCategory(editingCategory.id);
                        setShowCategoryCreator(false);
                    }
                }
            ]
        );
    };

    const handleSaveName = () => {
        updateSettings({ name: newName });
        setIsEditingName(false);
    };

    const isImage = (str: string) => str && (str.startsWith('data:image') || str.startsWith('file://') || str.startsWith('http'));

    const pickImage = async (useCamera: boolean = false) => {
        try {
            let result;
            if (useCamera) {
                const permission = await ImagePicker.requestCameraPermissionsAsync();
                if (!permission.granted) {
                    showCustomAlert("Permission Required", "Camera access is needed to take a photo.", "camera");
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 1,
                });
            } else {
                result = await ImagePicker.launchImageLibraryAsync({
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 1,
                    mediaTypes: ImagePicker.MediaTypeOptions.Images,
                });
            }

            if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];

                // Optimize image: resize to 300x300 and compress for storage
                const manipResult = await ImageManipulator.manipulateAsync(
                    asset.uri,
                    [{ resize: { width: 300, height: 300 } }],
                    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
                );

                if (manipResult.base64) {
                    const base64Uri = `data:image/jpeg;base64,${manipResult.base64}`;
                    updateSettings({ avatar: base64Uri });
                    setShowAvatarPicker(false);
                }
            }
        } catch (error) {
            console.error("Error picking image:", error);
            showCustomAlert("Error", "Failed to process image. Please try again.", "alert-circle");
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
                <View style={styles.customHeader}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#1e293b'} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Settings</Text>
                    <View style={{ width: 40 }} />
                </View>
            </SafeAreaView>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <View className="p-5">
                    <ProfileSection
                        isEditingName={isEditingName}
                        setIsEditingName={setIsEditingName}
                        newName={newName}
                        setNewName={setNewName}
                        handleSaveName={handleSaveName}
                        setShowAvatarPicker={setShowAvatarPicker}
                    />

                    <CategoriesSection
                        openCategoryEditor={openCategoryEditor}
                        openCategoryCreator={openCategoryCreator}
                    />

                    <AppSettingsSection
                        isDark={isDark}
                        setShowCurrencyPicker={setShowCurrencyPicker}
                        setShowThemePicker={setShowThemePicker}
                        setTempMaxAmount={setTempMaxAmount}
                        setShowMaxAmountModal={setShowMaxAmountModal}
                        isSyncing={isSyncing}
                        handleSync={handleSync}
                        currencies={CURRENCIES}
                    />

                    <SecuritySection
                        handleToggleNotifications={handleToggleNotifications}
                        onTimePickerPress={() => {
                            // Web is now supported via lib/notifications
                            setTempPickerDate(getDateFromTimeStr(reminderTime));
                            setShowTimePicker(true);
                        }}
                        onAppLockPress={() => {
                            setTempPin("");
                            setConfirmPin("");
                            setPinStep('enter');
                            setShowPinModal(true);
                        }}
                        onAppLockSwitch={async (val) => {
                            if (!val) {
                                // Require biometric auth to disable App Lock
                                if (securityPin && Platform.OS !== 'web') {
                                    const result = await LocalAuthentication.authenticateAsync({
                                        promptMessage: 'Authenticate to disable App Lock',
                                    });
                                    if (result.success) {
                                        updateSettings({ appLockEnabled: false, securityPin: null });
                                    }
                                } else {
                                    // Web or no PIN - allow direct disable
                                    updateSettings({ appLockEnabled: false, securityPin: null });
                                }
                            } else {
                                // Enable App Lock
                                if (!securityPin) {
                                    // No PIN set, show setup modal
                                    setTempPin("");
                                    setConfirmPin("");
                                    setPinStep('enter');
                                    setShowPinModal(true);
                                } else {
                                    // PIN already exists, just enable
                                    updateSettings({ appLockEnabled: true });
                                }
                            }
                        }}
                    />

                    <PremiumSection />

                    <AccountSection />

                    <Text className="text-center text-xs text-gray-400 pb-10 mt-auto">Developed with ❤️ by Mei</Text>
                </View>
            </ScrollView>
            <Modal
                animationType="fade"
                transparent={true}
                visible={showAvatarPicker}
                onRequestClose={() => setShowAvatarPicker(false)
                }
            >
                <Pressable className="flex-1 bg-black/60 justify-center items-center" onPress={() => setShowAvatarPicker(false)}>
                    <View className="bg-white dark:bg-gray-900 p-6 rounded-3xl w-[90%] max-w-[400px] shadow-2xl">
                        <Text className="text-lg font-bold text-center mb-4 text-gray-800 dark:text-white">Choose Avatar</Text>
                        <View className="flex-row gap-2 mb-6">
                            <Pressable
                                onPress={() => pickImage(true)}
                                className="flex-1 bg-primary/10 dark:bg-primary/20 p-3 rounded-2xl items-center border border-primary/20 dark:border-primary/20"
                            >
                                <Ionicons name="camera" size={24} color={accent} />
                                <Text className="text-[10px] font-bold text-primary dark:text-primary mt-1 uppercase">Camera</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => pickImage(false)}
                                className="flex-1 bg-primary/10 dark:bg-primary/20 p-3 rounded-2xl items-center border border-primary/20 dark:border-primary/20"
                            >
                                <Ionicons name="images" size={24} color={accent} />
                                <Text className="text-[10px] font-bold text-primary dark:text-primary mt-1 uppercase">Gallery</Text>
                            </Pressable>
                            {isImage(avatar) && (
                                <Pressable
                                    onPress={() => {
                                        updateSettings({ avatar: "👤" });
                                        setShowAvatarPicker(false);
                                    }}
                                    className="flex-1 bg-red-50 dark:bg-red-900/20 p-3 rounded-2xl items-center border border-red-100 dark:border-red-900/10"
                                >
                                    <Ionicons name="trash" size={24} color="#ef4444" />
                                    <Text className="text-[10px] font-bold text-red-600 dark:text-red-400 mt-1 uppercase">Remove</Text>
                                </Pressable>
                            )}
                        </View>

                        <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-4">Or choose an icon</Text>

                        <View className="max-h-[300px]">
                            <FlatList
                                data={PROFILE_ICONS}
                                keyExtractor={(item) => item}
                                numColumns={5}
                                showsVerticalScrollIndicator={false}
                                columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 15 }}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        onPress={() => {
                                            updateSettings({ avatar: item });
                                            setShowAvatarPicker(false);
                                        }}
                                        className={`w-12 h-12 bg-gray-50 dark:bg-gray-800 rounded-2xl items-center justify-center ${avatar === item ? 'bg-primary/15 dark:bg-primary/30 ring-2 ring-primary' : ''} `}
                                    >
                                        <Ionicons name={item as any} size={24} color={avatar === item ? accent : (isDark ? "#9ca3af" : "#4b5563")} />
                                    </TouchableOpacity>
                                )}
                            />
                        </View>
                        <Pressable
                            onPress={() => setShowAvatarPicker(false)}
                            className="mt-4 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl items-center"
                        >
                            <Text className="font-bold text-gray-600 dark:text-gray-400">Cancel</Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Modal >

            <Modal
                animationType="slide"
                transparent={true}
                visible={showCurrencyPicker}
                onRequestClose={() => setShowCurrencyPicker(false)}
            >
                <Pressable className="flex-1 bg-black/50 justify-end" onPress={() => setShowCurrencyPicker(false)}>
                    <View className="bg-white dark:bg-gray-900 rounded-t-3xl p-5 pb-10">
                        <Text className="text-lg font-bold text-center mb-6 text-gray-800 dark:text-white">Select Currency</Text>
                        <View className="flex-row flex-wrap gap-3 justify-center">
                            {CURRENCIES.map((curr) => (
                                <Pressable
                                    key={curr.symbol}
                                    onPress={() => {
                                        updateSettings({ currency: curr.symbol, locale: curr.locale });
                                        setShowCurrencyPicker(false);
                                    }}
                                    className={`w-[45%] flex-row items-center p-4 rounded-xl border ${currency === curr.symbol ? "bg-primary/10 dark:bg-primary/20 border-primary" : "bg-gray-50 dark:bg-gray-800 border-gray-100 dark:border-gray-700"
                                        } `}
                                >
                                    <Text className="text-2xl mr-3 font-bold text-gray-900 dark:text-white">{curr.symbol}</Text>
                                    <Text className="text-sm font-semibold text-gray-600 dark:text-gray-400">{curr.name}</Text>
                                    {currency === curr.symbol && (
                                        <View className="ml-auto">
                                            <Ionicons name="checkmark-circle" size={20} color={accent} />
                                        </View>
                                    )}
                                </Pressable>
                            ))}
                        </View>
                    </View>
                </Pressable>
            </Modal>

            <CategoryModal
                visible={showCategoryCreator}
                onClose={() => setShowCategoryCreator(false)}
                editingCategory={editingCategory}
                newCategoryName={newCategoryName}
                setNewCategoryName={setNewCategoryName}
                newCategoryType={newCategoryType}
                setNewCategoryType={setNewCategoryType}
                newCategoryIcon={newCategoryIcon}
                setNewCategoryIcon={setNewCategoryIcon}
                newCategoryColor={newCategoryColor}
                setNewCategoryColor={setNewCategoryColor}
                newCategoryGroup={newCategoryGroup}
                setNewCategoryGroup={setNewCategoryGroup}
                handleSaveCategory={handleSaveCategory}
                handleDeleteFromModal={handleDeleteFromModal}
                isDark={isDark}
            />

            <Modal
                animationType="fade"
                transparent={true}
                visible={showBudgetModal}
                onRequestClose={() => setShowBudgetModal(false)}
            >
                <Pressable className="flex-1 bg-black/60 justify-center items-center p-4" onPress={() => setShowBudgetModal(false)}>
                    <Pressable className="bg-white dark:bg-gray-900 p-6 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden" onPress={(e) => e.stopPropagation()}>
                        <Text className="text-lg font-bold text-center mb-2 text-gray-800 dark:text-white">Monthly Budget</Text>
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-8">Set your spending goal.</Text>

                        <View className="items-center justify-center mb-8">
                            <View className="flex-row items-baseline">
                                <Text className="text-3xl font-bold text-gray-400 mr-2">{currency}</Text>
                                <TextInput
                                    className="text-5xl font-bold text-gray-900 dark:text-white text-center min-w-[100px]"
                                    value={tempBudget}
                                    onChangeText={(t) => setTempBudget(t.replace(/[^0-9]/g, ''))}
                                    placeholder="0"
                                    placeholderTextColor="#d1d5db"
                                    keyboardType="number-pad"
                                    autoFocus
                                />
                            </View>
                        </View>

                        <View className="flex-row flex-wrap justify-center gap-3 mb-8">
                            {[1000, 5000, 10000, 25000].map((amount) => (
                                <Pressable
                                    key={amount}
                                    onPress={() => {
                                        const current = parseInt(tempBudget || '0', 10);
                                        setTempBudget((current + amount).toString());
                                    }}
                                    className="bg-primary/10 dark:bg-primary/20 px-3 py-2 rounded-full border border-primary/20 dark:border-primary/20 active:bg-primary/20 dark:active:bg-primary/30"
                                >
                                    <Text className="text-primary dark:text-primary font-semibold text-xs">+ {currency}{amount.toLocaleString()}</Text>
                                </Pressable>
                            ))}
                        </View>

                        <View className="flex-row gap-3">
                            <Pressable
                                onPress={() => setShowBudgetModal(false)}
                                className="flex-1 bg-gray-100 dark:bg-gray-800 p-4 rounded-xl items-center active:bg-gray-200 dark:active:bg-gray-700"
                            >
                                <Text className="font-bold text-gray-600 dark:text-gray-300">Cancel</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    const val = parseFloat(tempBudget);
                                    updateSettings({ budget: isNaN(val) ? 0 : val });
                                    setShowBudgetModal(false);
                                }}
                                className="flex-1 bg-primary p-4 rounded-xl items-center active:bg-primary/80 shadow-lg shadow-primary/30 dark:shadow-none"
                            >
                                <Text className="font-bold text-white">Save Budget</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={showThemePicker}
                onRequestClose={() => setShowThemePicker(false)}
            >
                <Pressable className="flex-1 bg-black/60 justify-end" onPress={() => setShowThemePicker(false)}>
                    <View className="bg-white dark:bg-gray-900 rounded-t-3xl p-5 pb-10">
                        <Text className="text-lg font-bold text-center mb-6 text-gray-800 dark:text-white">Choose Theme</Text>
                        <View className="gap-3">
                            {[
                                { id: 'system', label: 'System', icon: 'phone-portrait' },
                                { id: 'light', label: 'Light', icon: 'sunny' },
                                { id: 'dark', label: 'Dark', icon: 'moon' },
                            ].map((t) => (
                                <Pressable
                                    key={t.id}
                                    onPress={() => {
                                        updateSettings({ theme: t.id as any });
                                        setShowThemePicker(false);
                                    }}
                                    className={`flex-row items-center p-4 rounded-xl border ${theme === t.id ? "bg-primary/10 dark:bg-primary/20 border-primary" : "bg-gray-50 dark:bg-gray-800 border-gray-100 dark:border-gray-700"
                                        }`}
                                >
                                    <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${theme === t.id ? "bg-white dark:bg-primary/40" : "bg-white dark:bg-gray-700"
                                        }`}>
                                        <Ionicons name={t.icon as any} size={18} color={theme === t.id ? accent : "#6b7280"} />
                                    </View>
                                    <Text className={`text-base font-semibold ${theme === t.id ? "text-primary dark:text-primary" : "text-gray-700 dark:text-gray-300"
                                        }`}>{t.label}</Text>
                                    {theme === t.id && (
                                        <View className="ml-auto">
                                            <Ionicons name="checkmark-circle" size={20} color={accent} />
                                        </View>
                                    )}
                                </Pressable>
                            ))}

                            <View className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                                <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Accent Color</Text>
                                <View className="flex-row justify-between">
                                    {(Object.keys(ACCENTS) as AccentColor[]).map((id) => {
                                        const color = ACCENTS[id][isDark ? 'dark' : 'light'];
                                        const chosen = accentColor === id;
                                        return (
                                            <Pressable
                                                key={id}
                                                onPress={() => updateSettings({ accentColor: id })}
                                                accessibilityRole="radio"
                                                accessibilityState={{ checked: chosen }}
                                                accessibilityLabel={ACCENTS[id].name}
                                                className="items-center"
                                            >
                                                <View style={{ borderColor: chosen ? color : 'transparent' }} className="border-2 rounded-full p-0.5">
                                                    <View style={{ backgroundColor: color }} className="w-9 h-9 rounded-full items-center justify-center">
                                                        {chosen && <Ionicons name="checkmark" size={18} color="white" />}
                                                    </View>
                                                </View>
                                                <Text className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 mt-1">{ACCENTS[id].name}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            </View>
                        </View>
                    </View>
                </Pressable>
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={showPinModal}
                onRequestClose={() => setShowPinModal(false)}
            >
                <Pressable className="flex-1 bg-black/60 justify-center items-center" onPress={() => setShowPinModal(false)}>
                    <Pressable className="bg-white dark:bg-gray-900 p-6 rounded-3xl w-[80%] shadow-2xl" onPress={(e) => e.stopPropagation()}>
                        <Text className="text-lg font-bold text-center mb-2 text-gray-800 dark:text-white">
                            {pinStep === 'enter' ? (securityPin ? "Change PIN" : "Set New PIN") : "Confirm PIN"}
                        </Text>
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
                            {pinStep === 'enter' ? "Enter a 4-digit PIN to secure your data." : "Re-enter your PIN to confirm."}
                        </Text>

                        <View className="flex-row items-center bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-3 mb-6 justify-center">
                            <TextInput
                                className="text-3xl font-bold text-gray-900 dark:text-white text-center w-full tracking-widest"
                                value={pinStep === 'enter' ? tempPin : confirmPin}
                                onChangeText={pinStep === 'enter' ? setTempPin : setConfirmPin}
                                placeholder="••••"
                                placeholderTextColor="#9ca3af"
                                maxLength={4}
                                keyboardType="numeric"
                                secureTextEntry
                                autoFocus
                                caretHidden={true}
                            />
                        </View>

                        <View className="flex-row gap-3">
                            <Pressable
                                onPress={() => {
                                    setShowPinModal(false);
                                    setTempPin("");
                                    setConfirmPin("");
                                    setPinStep('enter');
                                }}
                                className="flex-1 bg-gray-100 dark:bg-gray-800 p-3 rounded-xl items-center"
                            >
                                <Text className="font-bold text-gray-600 dark:text-gray-300">Cancel</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    if (pinStep === 'enter') {
                                        // First step: validate and move to confirm
                                        if (tempPin.length === 4) {
                                            setPinStep('confirm');
                                            setConfirmPin("");
                                        } else {
                                            showCustomAlert("Invalid PIN", "Please enter a 4-digit PIN.", "close-circle");
                                        }
                                    } else {
                                        // Second step: validate match and save
                                        if (confirmPin.length === 4) {
                                            if (tempPin === confirmPin) {
                                                updateSettings({ securityPin: tempPin, appLockEnabled: true });
                                                setShowPinModal(false);
                                                setTempPin("");
                                                setConfirmPin("");
                                                setPinStep('enter');
                                                showCustomAlert("Success", "App Lock is now enabled with your new PIN.", "lock-closed");
                                            } else {
                                                showCustomAlert("PIN Mismatch", "The PINs you entered don't match. Please try again.", "close-circle");
                                                setPinStep('enter');
                                                setTempPin("");
                                                setConfirmPin("");
                                            }
                                        } else {
                                            showCustomAlert("Invalid PIN", "Please enter a 4-digit PIN.", "close-circle");
                                        }
                                    }
                                }}
                                className="flex-1 bg-primary p-3 rounded-xl items-center"
                            >
                                <Text className="font-bold text-white">{pinStep === 'enter' ? 'Next' : 'Confirm'}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal >

            <Modal
                animationType="fade"
                transparent={true}
                visible={showMaxAmountModal}
                onRequestClose={() => setShowMaxAmountModal(false)}
            >
                <Pressable className="flex-1 bg-black/60 justify-center items-center p-4" onPress={() => setShowMaxAmountModal(false)}>
                    <Pressable className="bg-white dark:bg-gray-900 p-6 rounded-3xl w-full max-w-sm shadow-2xl" onPress={(e) => e.stopPropagation()}>
                        <Text className="text-lg font-bold text-center mb-2 text-gray-800 dark:text-white">Transaction Limit</Text>
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-8">Set the maximum allowed amount for a single entry.</Text>

                        <View className="items-center justify-center mb-8">
                            <View className="flex-row items-baseline">
                                <Text className="text-3xl font-bold text-gray-400 mr-2">{currency}</Text>
                                <Text className="text-5xl font-bold text-gray-900 dark:text-white text-center">
                                    {parseInt(tempMaxAmount || '0').toLocaleString()}
                                </Text>
                            </View>
                        </View>


                        <View className="flex-row flex-wrap justify-center gap-3 mb-8">
                            {[1000, 10000, 50000, 100000, 500000, 1000000].map((limit) => (
                                <Pressable
                                    key={limit}
                                    onPress={() => setTempMaxAmount(limit.toString())}
                                    className={`w-[29%] aspect-square rounded-2xl border-2 items-center justify-center ${tempMaxAmount === limit.toString() ? 'bg-primary border-primary shadow-lg shadow-primary/30' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'} active:scale-95 transition-transform`}
                                >
                                    <View className={`w-8 h-8 rounded-full mb-1 items-center justify-center ${tempMaxAmount === limit.toString() ? 'bg-white/20' : 'bg-gray-50 dark:bg-gray-700'}`}>
                                        <Text className={`text-[10px] font-bold ${tempMaxAmount === limit.toString() ? 'text-white' : 'text-gray-400'}`}>
                                            {limit >= 100000 ? (limit / 100000) + 'L' : (limit / 1000) + 'k'}
                                        </Text>
                                    </View>
                                    <Text className={`font-bold text-[10px] ${tempMaxAmount === limit.toString() ? 'text-white' : 'text-gray-500'}`}>{currency}{limit.toLocaleString()}</Text>
                                </Pressable>
                            ))}
                        </View>


                        <View className="mb-8 px-2">
                            <Text className="text-[10px] font-bold text-gray-400 mb-3 uppercase text-center tracking-widest">Selected Scale</Text>
                            <View className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full w-full overflow-hidden border border-gray-200 dark:border-gray-700">
                                <View
                                    style={{
                                        width: `${Math.min((parseInt(tempMaxAmount || '0') / 1000000) * 100, 100)}%`,
                                        backgroundColor: accent,
                                        height: '100%'
                                    }}
                                />
                            </View>
                            <View className="flex-row justify-between mt-2">
                                <View>
                                    <Text className="text-[8px] font-bold text-gray-400 uppercase">Minimum</Text>
                                    <Text className="text-[10px] font-bold text-gray-600 dark:text-gray-300">₹100</Text>
                                </View>
                                <View className="items-end">
                                    <Text className="text-[8px] font-bold text-gray-400 uppercase">Maximum</Text>
                                    <Text className="text-[10px] font-bold text-gray-600 dark:text-gray-300">10 Lakhs+</Text>
                                </View>
                            </View>
                        </View>

                        <View className="flex-row gap-3">
                            <Pressable
                                onPress={() => setShowMaxAmountModal(false)}
                                className="flex-1 bg-gray-100 dark:bg-gray-800 p-4 rounded-xl items-center"
                            >
                                <Text className="font-bold text-gray-600 dark:text-gray-300">Cancel</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    const val = parseInt(tempMaxAmount || '0', 10);
                                    if (val < 100) {
                                        showCustomAlert("Limit Too Low", "Minimum limit must be at least 100.", "alert-circle");
                                        return;
                                    }
                                    updateSettings({ maxAmount: val });
                                    setShowMaxAmountModal(false);
                                }}
                                className="flex-1 bg-primary p-4 rounded-xl items-center"
                            >
                                <Text className="font-bold text-white">Save Limit</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <SafeTimePicker
                visible={showTimePicker}
                date={tempPickerDate}
                theme={isDark ? 'dark' : 'light'}
                onClose={() => setShowTimePicker(false)}
                onChange={(event: any, date?: Date) => {
                    if (Platform.OS === 'android') {
                        setShowTimePicker(false);
                        if (event.type === 'set' && date) {
                            const h = date.getHours().toString().padStart(2, '0');
                            const m = date.getMinutes().toString().padStart(2, '0');
                            updateSettings({ reminderTime: `${h}:${m}` });
                        }
                    } else {
                        if (date) setTempPickerDate(date);
                    }
                }}
                onSaveIos={(date: Date) => {
                    const h = date.getHours().toString().padStart(2, '0');
                    const m = date.getMinutes().toString().padStart(2, '0');
                    updateSettings({ reminderTime: `${h}:${m}` });
                    setShowTimePicker(false);
                }}
            />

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
}

const createStyles = (isDark: boolean) => StyleSheet.create({
    container: { flex: 1, backgroundColor: isDark ? '#000' : '#f8fafc' },
    headerSafeArea: { backgroundColor: isDark ? '#000' : '#f8fafc' },
    customHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 8,
        paddingTop: 10,
    },
    backBtn: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '900',
        color: isDark ? '#fff' : '#1e293b',
        letterSpacing: -0.5,
    },
});
