import { useAccent } from "../../store/useAccent";
import { View, Text, Pressable, Switch } from 'react-native';
import { Ionicons } from "@expo/vector-icons";
import { useSettings } from "../../store/SettingsContext";
import { useState } from 'react';
import ExportModal from '../ExportModal';

export const PremiumSection = () => {
    const settings = useSettings();
    const accent = useAccent();
    const isPremium = settings?.isPremium ?? false;
    const updateSettings = settings?.updateSettings ?? (() => { });
    const [showExportModal, setShowExportModal] = useState(false);

    // There is no payment yet, so Pro is a free switch and nobody is charged
    const turnOn = () => updateSettings({ isPremium: true, automaticCloudSync: true });
    const turnOff = () => updateSettings({ isPremium: false, automaticCloudSync: false });

    return (
        <View className="mb-6">
            <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Premium Experience</Text>
                <View className="bg-amber-100 dark:bg-amber-900/30 px-1.5 py-0.5 rounded">
                    <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                </View>
            </View>

            {/* Main Pro Call to Action */}
            {!isPremium ? (
                <Pressable
                    onPress={turnOn}
                    className="bg-amber-500 rounded-2xl p-5 mb-4 shadow-lg shadow-amber-500/30 active:scale-[0.98]"
                >
                    <View className="flex-row justify-between items-center">
                        <View className="flex-1 mr-4">
                            <Text className="text-white font-black text-xl mb-1">Turn on Pro</Text>
                            <Text className="text-white/80 text-xs font-semibold">Free for now, no card needed. Charts, exports, receipt scanning, category groups and automatic sync.</Text>
                        </View>
                        <View className="w-12 h-12 bg-white/20 rounded-full items-center justify-center">
                            <Ionicons name="sparkles" size={24} color="white" />
                        </View>
                    </View>
                </Pressable>
            ) : (
                <View className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/20 rounded-2xl p-4 mb-4 flex-row items-center">
                    <View className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-200 dark:border-amber-900/20">
                        <Ionicons name="star" size={20} color="#f59e0b" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Pro is on</Text>
                        <Text className="text-xs text-gray-500 dark:text-gray-400">Free for now. You have not been charged.</Text>
                    </View>
                    <Pressable onPress={turnOff} className="px-3 py-2">
                        <Text className="text-xs font-bold text-gray-500 dark:text-gray-400">Turn off</Text>
                    </Pressable>
                </View>
            )}

            <View className="bg-white dark:bg-gray-900 rounded-xl overflow-hidden border border-amber-100 dark:border-amber-900/20">
                {/* AI Smart Insights */}
                <View className="flex-row items-center justify-between p-3 border-b border-amber-50 dark:border-amber-900/10">
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-amber-50 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-100 dark:border-amber-900/20">
                            <Ionicons name="analytics-outline" size={14} color="#f59e0b" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Spend Review Pro</Text>
                            <Text className="text-[10px] text-gray-400">Advanced spending analysis & trends</Text>
                        </View>
                    </View>
                    <View className="flex-row items-center">
                        {isPremium ? (
                            <Text className="text-[10px] font-bold text-green-600 dark:text-green-400 mr-1">
                                Enabled
                            </Text>
                        ) : (
                            <View className="bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                                <Ionicons name="lock-closed" size={8} color="#d97706" />
                                <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Category Groups */}
                <View className="flex-row items-center justify-between p-3 border-b border-amber-50 dark:border-amber-900/10">
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-amber-50 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-100 dark:border-amber-900/20">
                            <Ionicons name="grid-outline" size={14} color="#f59e0b" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Category Groups</Text>
                            <Text className="text-[10px] text-gray-400">See spending by Home, Kids, Work or any group</Text>
                        </View>
                    </View>
                    {isPremium ? (
                        <Text className="text-[10px] font-bold text-green-600 dark:text-green-400 mr-1">Enabled</Text>
                    ) : (
                        <View className="bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                            <Ionicons name="lock-closed" size={8} color="#d97706" />
                            <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                        </View>
                    )}
                </View>

                {/* Automatic Cloud Sync */}
                <View className="flex-row items-center justify-between p-3 border-b border-amber-50 dark:border-amber-900/10">
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-amber-50 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-100 dark:border-amber-900/20">
                            <Ionicons name="cloud-done-outline" size={14} color="#f59e0b" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Automatic Cloud Sync</Text>
                            <Text className="text-[10px] text-gray-400">Real-time sync & secure backups</Text>
                        </View>
                    </View>
                    {isPremium ? (
                        <View className="flex-row items-center">
                            <Switch
                                value={settings?.automaticCloudSync ?? true}
                                onValueChange={(val) => updateSettings({ automaticCloudSync: val })}
                                trackColor={{ false: '#d1d5db', true: '#f59e0b' }}
                                thumbColor={'white'}
                                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                            />
                        </View>
                    ) : (
                        <View className="bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                            <Ionicons name="lock-closed" size={8} color="#d97706" />
                            <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                        </View>
                    )}
                </View>

                {/* Data Export (CSV) */}
                <Pressable
                    onPress={() => setShowExportModal(true)}
                    disabled={!isPremium}
                    className={`flex-row items-center justify-between p-3 border-b border-amber-50 dark:border-amber-900/10 ${!isPremium ? 'opacity-60' : 'active:bg-gray-50 dark:active:bg-gray-800'}`}
                >
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-amber-50 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-100 dark:border-amber-900/20">
                            <Ionicons name="document-text-outline" size={14} color="#f59e0b" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Export Data (CSV)</Text>
                            <Text className="text-[10px] text-gray-400">Download your financial reports</Text>
                        </View>
                    </View>
                    {isPremium ? (
                        <Ionicons name="download-outline" size={16} color={accent} />
                    ) : (
                        <View className="bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                            <Ionicons name="lock-closed" size={8} color="#d97706" />
                            <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                        </View>
                    )}
                </Pressable>

                {/* Receipt Scanning */}
                <View className="flex-row items-center justify-between p-3">
                    <View className="flex-row items-center">
                        <View className="w-7 h-7 bg-amber-50 dark:bg-amber-900/30 rounded-full items-center justify-center mr-3 border border-amber-100 dark:border-amber-900/20">
                            <Ionicons name="camera-outline" size={14} color="#f59e0b" />
                        </View>
                        <View>
                            <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">Receipt Scanning</Text>
                            <Text className="text-[10px] text-gray-400">Fills in the shop, date and total from a photo</Text>
                        </View>
                    </View>
                    {isPremium ? (
                        <Text className="text-[10px] font-bold text-green-600 dark:text-green-400 mr-1">Enabled</Text>
                    ) : (
                        <View className="bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded flex-row items-center gap-1">
                            <Ionicons name="lock-closed" size={8} color="#d97706" />
                            <Text className="text-[8px] font-bold text-amber-600 dark:text-amber-400">PRO</Text>
                        </View>
                    )}
                </View>
            </View>

            <ExportModal
                visible={showExportModal}
                onClose={() => setShowExportModal(false)}
            />
        </View>
    );
};
