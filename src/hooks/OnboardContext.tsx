"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type OnboardData = {
  name?: string;
  age?: string;
  goal?: string;
  checkin?: string;
  mode?: string;
};

const OnboardContext = createContext<OnboardData>({});

export function useOnboard() {
  return useContext(OnboardContext);
}

export function OnboardProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OnboardData>({});

  useEffect(() => {
    const stored = localStorage.getItem("cb.onboard");
    if (stored) setData(JSON.parse(stored));
  }, []);

  return (
    <OnboardContext.Provider value={data}>
      {children}
    </OnboardContext.Provider>
  );
}