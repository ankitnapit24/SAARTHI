import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomeView } from '@/modules/home/HomeView';
import { SeeView } from '@/modules/see/SeeView';
import { ExpressView } from '@/modules/express/ExpressView';
import { SpeakView } from '@/modules/speak/SpeakView';
import { SettingsView } from '@/modules/settings/SettingsView';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<HomeView />} />
          <Route path="see" element={<SeeView />} />
          <Route path="express" element={<ExpressView />} />
          <Route path="speak" element={<SpeakView />} />
          <Route path="settings" element={<SettingsView />} />
          {/* Catch-all redirect to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};
