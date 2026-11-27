import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, ShieldCheck, Database, RefreshCw, Sun, Moon, Volume2, Smartphone } from 'lucide-react';
import { useA11yStore } from '@/store/useA11yStore';
import { APIClient, HealthStatusData } from '@/core/api/client';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const SettingsView: React.FC = () => {
  const {
    highContrast,
    toggleHighContrast,
    soundAlerts,
    toggleSoundAlerts,
    hapticFeedback,
    toggleHapticFeedback,
    announce,
  } = useA11yStore();

  const [healthData, setHealthData] = useState<HealthStatusData | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [lastCheckTime, setLastCheckTime] = useState<string>('');

  const fetchHealth = async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await APIClient.getHealth();
      if (res.success && res.data) {
        setHealthData(res.data);
        setLastCheckTime(new Date().toLocaleTimeString());
        announce('Backend health status checked: healthy', 'polite');
      } else {
        setHealthError(res.error?.message || 'Failed to retrieve backend health');
        announce('Backend connection failed', 'assertive');
      }
    } catch (err) {
      setHealthError('Network error connecting to backend API');
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-4">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-yellow-400" aria-hidden="true" />
          <span>Settings & Diagnostics</span>
        </h1>
        <p className="text-neutral-400 mt-1">
          Configure accessibility preferences, view privacy disclosures, and verify system backend health.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accessibility Preferences */}
        <Card title="Accessibility Preferences">
          <div className="space-y-4">
            {/* High Contrast */}
            <div className="flex items-center justify-between p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
              <div>
                <p className="font-bold text-white flex items-center gap-2">
                  {highContrast ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-neutral-400" />}
                  <span>High-Contrast Theme</span>
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  Enforces black/yellow maximum contrast and prominent focus outlines.
                </p>
              </div>
              <Button
                variant={highContrast ? 'primary' : 'secondary'}
                size="sm"
                onClick={toggleHighContrast}
                aria-pressed={highContrast}
              >
                {highContrast ? 'Enabled' : 'Disabled'}
              </Button>
            </div>

            {/* Sound Alerts */}
            <div className="flex items-center justify-between p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
              <div>
                <p className="font-bold text-white flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-blue-400" />
                  <span>Audible Cues</span>
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  Plays audio chimes and voice announcements during navigation.
                </p>
              </div>
              <Button
                variant={soundAlerts ? 'primary' : 'secondary'}
                size="sm"
                onClick={toggleSoundAlerts}
                aria-pressed={soundAlerts}
              >
                {soundAlerts ? 'Enabled' : 'Disabled'}
              </Button>
            </div>

            {/* Haptic Feedback */}
            <div className="flex items-center justify-between p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
              <div>
                <p className="font-bold text-white flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-emerald-400" />
                  <span>Haptic Vibration</span>
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  Vibrates supported devices upon hazard and critical alerts.
                </p>
              </div>
              <Button
                variant={hapticFeedback ? 'primary' : 'secondary'}
                size="sm"
                onClick={toggleHapticFeedback}
                aria-pressed={hapticFeedback}
              >
                {hapticFeedback ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Backend System Diagnostics */}
        <Card
          title="Backend Integration Status"
          headerAction={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchHealth}
              isLoading={healthLoading}
              className="flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-400">Connection State:</span>
              <StatusBadge
                status={healthData ? 'online' : healthError ? 'offline' : 'warning'}
                label={healthData ? 'FastAPI Connected' : healthError ? 'Disconnected' : 'Checking...'}
              />
            </div>

            {healthData && (
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-2 text-sm font-mono">
                <div className="flex justify-between">
                  <span className="text-neutral-400">API Version:</span>
                  <span className="text-yellow-400 font-bold">{healthData.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Environment:</span>
                  <span className="text-white">{healthData.environment}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-400">Database Engine:</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Database className="w-3.5 h-3.5" />
                    <span>{healthData.database.engine}</span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Database Health:</span>
                  <span className="text-emerald-400">{healthData.database.status}</span>
                </div>
                <div className="pt-2 border-t border-neutral-800 text-xs text-neutral-500">
                  Last checked: {lastCheckTime || 'Just now'}
                </div>
              </div>
            )}

            {healthError && (
              <div className="p-4 bg-red-950/60 border border-red-500 rounded-xl text-red-200 text-sm">
                <p className="font-bold">Backend Connection Failed</p>
                <p className="text-xs text-neutral-300 mt-1">{healthError}</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Privacy Policy & Architectural Disclosures */}
      <Card title="Privacy & Data Protection Principles">
        <div className="space-y-4 text-sm text-neutral-300 leading-relaxed">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Zero Persistent Media Storage</p>
              <p>
                SAARTHI does not record, upload, or store user camera frames or audio recordings on remote servers. All frame sampling and audio analysis execute in real-time RAM buffers and are immediately released.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Explicit Permission Gates</p>
              <p>
                Hardware access (camera and microphone) is only activated upon direct, physical user interaction. When you stop a feature or leave a screen, all media tracks are strictly closed and hardware lights will turn off.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-yellow-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Safety Disclaimer</p>
              <p>
                SAARTHI is an assistive technology application designed to augment user perception. It does not replace a white cane, guide dog, human sighted guide, or professional medical assistance. Never rely exclusively on single-camera systems for critical collision avoidance.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
