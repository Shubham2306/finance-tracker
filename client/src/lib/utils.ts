import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getProgressColorG2R = (percentage: number) => {
  // 0 → 50 : green (120deg) to yellow (60deg)
  // 50 → 100 : yellow (60deg) to red (0deg)

  percentage = Math.min(100, Math.max(0, percentage));

  const hue =
    percentage <= 50
      ? 120 - (percentage / 50) * 60
      : 60 - ((percentage - 50) / 50) * 60;

  return `hsl(${hue}, 80%, 50%)`;
};

export const getProgressColorR2G = (percentage: number) => {
  // 0 → 50 : red (0deg) to yellow (60deg)
  // 50 → 100 : yellow (60deg) to green (120deg)

  const hue =
    percentage <= 50
      ? (percentage / 50) * 60
      : 60 + ((percentage - 50) / 50) * 60;

  return `hsl(${hue}, 80%, 50%)`;
};
