import { useFonts } from "expo-font";
import { createContext, useContext, type ReactNode } from "react";
import type { TextStyle } from "react-native";

const fonts = {
  VeciBricolage700: require("../../../../../../assets/brand/fonts/bricolage-grotesque/BricolageGrotesque_700Bold.ttf"),
  VeciBricolage800: require("../../../../../../assets/brand/fonts/bricolage-grotesque/BricolageGrotesque_800ExtraBold.ttf"),
  VeciManrope400: require("../../../../../../assets/brand/fonts/manrope/Manrope_400Regular.ttf"),
  VeciManrope500: require("../../../../../../assets/brand/fonts/manrope/Manrope_500Medium.ttf"),
  VeciManrope600: require("../../../../../../assets/brand/fonts/manrope/Manrope_600SemiBold.ttf"),
  VeciManrope700: require("../../../../../../assets/brand/fonts/manrope/Manrope_700Bold.ttf"),
} as const;

export const typographyAliases = Object.keys(fonts) as (keyof typeof fonts)[];
const aliasPrefixes = {
  "Bricolage Grotesque": "VeciBricolage",
  Manrope: "VeciManrope",
} as const;

type TypographyStatus = "pending" | "ready" | "error";
export const TypographyStatusContext = createContext<TypographyStatus>("pending");

export function TypographyProvider({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(fonts);
  return (
    <TypographyStatusContext.Provider value={error ? "error" : loaded ? "ready" : "pending"}>
      {children}
    </TypographyStatusContext.Provider>
  );
}

export function useTypographyStatus() {
  return useContext(TypographyStatusContext);
}

export function fontStyle(
  family: keyof typeof aliasPrefixes,
  weight: number,
  status: TypographyStatus,
): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const alias = `${aliasPrefixes[family]}${weight}`;
  if (status === "ready" && Object.prototype.hasOwnProperty.call(fonts, alias)) {
    return { fontFamily: alias };
  }
  return { fontWeight: String(weight) as TextStyle["fontWeight"] };
}
