import React, { createContext, useContext, useState } from 'react';

const ProContext = createContext();
export const usePro = () => useContext(ProContext);

export const ProProvider = ({ children }) => {
  const [isPro, setIsPro] = useState(() => localStorage.getItem('te_pro') === 'true');

  const upgradeToPro = () => {
    localStorage.setItem('te_pro', 'true');
    setIsPro(true);
  };

  const downgradeToFree = () => {
    localStorage.removeItem('te_pro');
    setIsPro(false);
  };

  return (
    <ProContext.Provider value={{ isPro, upgradeToPro, downgradeToFree }}>
      {children}
    </ProContext.Provider>
  );
};
