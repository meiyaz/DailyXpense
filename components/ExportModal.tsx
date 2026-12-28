import { View, Text, Pressable, Modal, Linking, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createElement, useState } from "react";
import { useExpenses } from "../store/ExpenseContext";
import { useSettings } from "../store/SettingsContext";
import DateTimePicker from "@react-native-community/datetimepicker";
import { buildCsv, buildReportHtml, buildWhatsAppText, buildXlsx, exportFileName, filterByPeriod, localDay, periodLabel } from "../lib/exportData";
import { saveFile, savePdf } from "../lib/saveFile";
import { CustomAlert } from "./ui/CustomAlert";

interface ExportModalProps {
    visible: boolean;
    onClose: () => void;
    allowedFormats?: ('whatsapp' | 'pdf' | 'csv' | 'xlsx')[];
}

export default function ExportModal({ visible, onClose, allowedFormats }: ExportModalProps) {
    const { expenses } = useExpenses();
    const { currency, isPremium } = useSettings();

    const [exportFilter, setExportFilter] = useState<'all' | 'date' | 'month' | 'year'>('date');
    const [exportFormat, setExportFormat] = useState<'pdf' | 'whatsapp' | 'csv' | 'xlsx'>('whatsapp');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const allFormats = [
        { id: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp' },
        { id: 'pdf', label: 'PDF Report', icon: 'document' },
        { id: 'csv', label: 'CSV File', icon: 'list' },
        { id: 'xlsx', label: 'Excel (XLSX)', icon: 'grid' }
    ];

    const visibleFormats = allowedFormats
        ? allFormats.filter(f => allowedFormats.includes(f.id as any))
        : allFormats;

    // Custom Alert State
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

    const needsPro = (label: string) => showCustomAlert(
        "DailyXpense PRO",
        `${label} export is a PRO feature. Upgrade to unlock it.`,
        "diamond",
        [{ text: "OK", style: "cancel" }]
    );

    const handleExport = async () => {
        if (exportFormat !== 'whatsapp' && !isPremium) {
            needsPro(exportFormat.toUpperCase());
            return;
        }

        const filtered = filterByPeriod(expenses, exportFilter, selectedDate);
        if (filtered.length === 0) {
            showCustomAlert("No Data", "There are no expenses to export for the selected period.", "alert-circle");
            return;
        }

        const title = periodLabel(exportFilter, selectedDate);
        setIsExporting(true);
        try {
            if (exportFormat === 'whatsapp') {
                const text = encodeURIComponent(buildWhatsAppText(filtered, title));
                const url = Platform.OS === 'web' ? `https://wa.me/?text=${text}` : `whatsapp://send?text=${text}`;
                if (Platform.OS !== 'web' && !(await Linking.canOpenURL(url))) {
                    showCustomAlert("WhatsApp Missing", "Please install WhatsApp to use this feature.", "logo-whatsapp");
                    return;
                }
                await Linking.openURL(url);
                return;
            }

            if (exportFormat === 'pdf') {
                await savePdf(buildReportHtml(filtered, title, currency));
            } else {
                const content = exportFormat === 'csv' ? buildCsv(filtered) : buildXlsx(filtered);
                await saveFile(exportFileName(exportFilter, selectedDate, exportFormat), content, exportFormat);
            }
            onClose();
        } catch (error) {
            showCustomAlert("Export Error", "The file could not be created. Please try again.", "warning");
            console.error(error);
        } finally {
            setIsExporting(false);
        }
    };

    const onDateChange = (_: any, selected?: Date) => {
        setShowDatePicker(false);
        if (selected) setSelectedDate(selected);
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <Pressable className="flex-1 bg-black/50 justify-end" onPress={onClose}>
                <Pressable className="bg-white dark:bg-gray-900 rounded-t-3xl p-5 pb-10" onPress={(e) => e.stopPropagation()}>
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-xl font-bold text-gray-800 dark:text-white">Export Data</Text>
                        <Pressable onPress={onClose} className="p-1 bg-gray-100 dark:bg-gray-800 rounded-full">
                            <Ionicons name="close" size={20} color="#6b7280" />
                        </Pressable>
                    </View>

                    <Text className="text-xs font-bold text-gray-400 mb-2 uppercase">Filter By</Text>
                    <View className="flex-row gap-2 mb-6">
                        {(['date', 'month', 'year', 'all'] as const).map((type) => (
                            <Pressable
                                key={type}
                                onPress={() => setExportFilter(type)}
                                className={`px-4 py-2 rounded-lg border ${exportFilter === type ? 'bg-blue-600 border-blue-600' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                            >
                                <Text className={`font-bold capitalize ${exportFilter === type ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}>{type}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <Text className="text-xs font-bold text-gray-400 mb-2 uppercase">Format</Text>
                    <View className="flex-row flex-wrap gap-2 mb-6">
                        {visibleFormats.map((fmt) => {
                            const isPro = fmt.id !== 'whatsapp';
                            return (
                                <Pressable
                                    key={fmt.id}
                                    onPress={() => setExportFormat(fmt.id as any)}
                                    className={`w-[48%] flex-row items-center justify-center px-2 py-4 rounded-xl border-2 relative ${isPro && !isPremium
                                        ? (exportFormat === fmt.id ? 'bg-blue-600 border-yellow-400' : 'bg-white dark:bg-gray-800 border-yellow-400')
                                        : (exportFormat === fmt.id ? 'bg-blue-600 border-blue-600' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700')
                                        }`}
                                >
                                    {isPro && !isPremium && (
                                        <View className="absolute -top-2.5 -right-1.5 bg-yellow-400 border border-yellow-500 px-2 py-0.5 rounded-full shadow-sm z-10">
                                            <Text className="text-[8px] font-black text-yellow-900 tracking-tighter uppercase">PRO</Text>
                                        </View>
                                    )}
                                    <Ionicons name={fmt.icon as any} size={18} color={exportFormat === fmt.id ? 'white' : '#4b5563'} style={{ marginRight: 8 }} />
                                    <Text className={`font-bold text-sm ${exportFormat === fmt.id ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                                        {fmt.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {exportFilter !== 'all' && (
                        <View className="mb-6">
                            <Text className="text-xs font-bold text-gray-400 mb-2 uppercase">Select {exportFilter}</Text>
                            {Platform.OS === 'web' ? createElement('input', {
                                type: 'date',
                                'aria-label': `Select ${exportFilter}`,
                                value: localDay(selectedDate),
                                max: localDay(new Date()),
                                onChange: (e: any) => e.target.value && setSelectedDate(new Date(`${e.target.value}T00:00:00`)),
                                style: { padding: 16, borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 16 },
                            }) : (
                                <Pressable
                                    onPress={() => setShowDatePicker(true)}
                                    className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl flex-row justify-between items-center"
                                >
                                    <Text className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                        {exportFilter === 'date' && selectedDate.toLocaleDateString()}
                                        {exportFilter === 'month' && selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                        {exportFilter === 'year' && selectedDate.getFullYear().toString()}
                                    </Text>
                                    <Ionicons name="calendar-outline" size={20} color="#6b7280" />
                                </Pressable>
                            )}
                        </View>
                    )}

                    {showDatePicker && (
                        <DateTimePicker
                            value={selectedDate}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                            maximumDate={new Date()}
                        />
                    )}

                    <Pressable
                        onPress={handleExport}
                        disabled={isExporting}
                        className={`bg-blue-600 p-4 rounded-xl items-center ${isExporting ? 'opacity-60' : ''}`}
                    >
                        <Text className="text-white font-bold text-lg">
                            {isExporting ? 'Preparing...' : exportFormat === 'whatsapp' ? 'Share on WhatsApp' : `Export to ${exportFormat.toUpperCase()}`}
                        </Text>
                    </Pressable>
                </Pressable>
            </Pressable>

            {/* Custom Alert Component */}
            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                icon={alertConfig.icon}
                buttons={alertConfig.buttons}
                onClose={closeAlert}
            />
        </Modal>
    );
}
