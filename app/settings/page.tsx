import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Sliders } from "lucide-react";
import { DisplaySettingsCard } from "@/components/settings/display-settings";
import { ThemeSettingsCard } from "@/components/settings/theme-settings";

export default function SettingsPage() {
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#EA580C] p-5 text-white shadow-md">
        <h1 className="text-xl font-bold tracking-tight md:text-2xl flex items-center gap-2">
          <Settings size={22} className="text-white" />
          System Settings
        </h1>
        <p className="text-xs text-orange-100">
          Configure application preferences, theme appearance, display scaling, and full screen mode
        </p>
      </div>

      {/* Theme Appearance (Light, Dark, System) */}
      <ThemeSettingsCard />

      {/* Screen & Zoom Display Settings */}
      <DisplaySettingsCard />

      <Card className="border-[#FFEDD5] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-base text-[#9A3412] flex items-center gap-2">
            <Sliders size={18} className="text-[#FF7A00]" />
            General Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-gray-600">
          <div className="rounded-lg border border-gray-100 p-4 bg-gray-50/50 space-y-2">
            <p className="font-semibold text-gray-900">EveryKadai POS & Retail Terminal Configuration</p>
            <p className="text-gray-500 font-medium">Every Shop. One Smart Platform.</p>
            <p>Currency: Indian Rupee (₹)</p>
            <p>Storage Mode: Local Browser Storage (localStorage)</p>
            <p>Version: 1.0.0</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
