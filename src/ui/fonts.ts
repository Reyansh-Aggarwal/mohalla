import {
  BricolageGrotesque_500Medium,
  BricolageGrotesque_700Bold,
} from "@expo-google-fonts/bricolage-grotesque";
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from "@expo-google-fonts/instrument-sans";
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
} from "@expo-google-fonts/ibm-plex-mono";

/**
 * Font family map passed to expo-font's useFonts. Keys are the family names we
 * reference everywhere (tokens.ts fonts + global.css @theme --font-*). We
 * register one named family per weight we actually use, so a role in the Text
 * component maps to an exact face instead of relying on synthetic bolding.
 *
 * Display face (Bricolage Grotesque) is used with restraint: only Bold (700)
 * for headlines/big numbers and Medium (500) for softer display moments.
 */
export const fontMap = {
  // Display — Bricolage Grotesque
  BricolageGrotesque: BricolageGrotesque_700Bold,
  BricolageGrotesque_Medium: BricolageGrotesque_500Medium,

  // Body — Instrument Sans
  InstrumentSans: InstrumentSans_400Regular,
  InstrumentSans_Medium: InstrumentSans_500Medium,
  InstrumentSans_Semibold: InstrumentSans_600SemiBold,
  InstrumentSans_Bold: InstrumentSans_700Bold,

  // Utility — IBM Plex Mono
  IBMPlexMono: IBMPlexMono_400Regular,
  IBMPlexMono_Medium: IBMPlexMono_500Medium,
} as const;
