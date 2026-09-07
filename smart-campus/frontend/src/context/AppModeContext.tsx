import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppMode = 'fast' | 'live' | 'offline';

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isFastMode: boolean;
  isLiveMode: boolean;
  isOfflineMode: boolean;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

export const AppModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<AppMode>(() => {
    const saved = localStorage.getItem('smart_campus_app_mode');
    return (saved as AppMode) || 'fast';
  });

  const setMode = (newMode: AppMode) => {
    setModeState(newMode);
    localStorage.setItem('smart_campus_app_mode', newMode);
  };

  return (
    <AppModeContext.Provider
      value={{
        mode,
        setMode,
        isFastMode: mode === 'fast',
        isLiveMode: mode === 'live',
        isOfflineMode: mode === 'offline',
      }}
    >
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = () => {
  const context = useContext(AppModeContext);
  if (!context) {
    throw new Error('useAppMode must be used within an AppModeProvider');
  }
  return context;
};
