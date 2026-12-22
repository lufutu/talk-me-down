import {
  AirplaneLandingIcon,
  ArrowsLeftRightIcon,
  BalloonIcon,
  CloudFogIcon,
  CloudLightningIcon,
  CoffeeIcon,
  CrownSimpleIcon,
  DropIcon,
  EyeIcon,
  FishSimpleIcon,
  GiftIcon,
  LightningIcon,
  MoonStarsIcon,
  PathIcon,
  RainbowIcon,
  ScrollIcon,
  SmileyXEyesIcon,
  SnowflakeIcon,
  SockIcon,
  SparkleIcon,
  SunIcon,
  TornadoIcon,
  WindIcon,
  WrenchIcon,
  type Icon,
} from "@phosphor-icons/react";
import type { Mode, Weather } from "../game/modes.ts";
import type { Reason } from "../game/points.ts";
import type { Twist } from "../game/situations.ts";

/** A picture that stands for a word. The colors are for a dark blue background. */
export type Sign = { icon: Icon; color: string };

export const SKY_SIGNS: Record<Weather, Sign> = {
  clear: { icon: SunIcon, color: "#ffd23f" },
  storm: { icon: CloudLightningIcon, color: "#c3b5f5" },
  fog: { icon: CloudFogIcon, color: "#d5dfe0" },
  wind: { icon: WindIcon, color: "#9fd4ee" },
  snow: { icon: SnowflakeIcon, color: "#e4f6ff" },
  night: { icon: MoonStarsIcon, color: "#ffe9a0" },
  fish: { icon: FishSimpleIcon, color: "#ff9dc4" },
  rainbow: { icon: RainbowIcon, color: "#8fe0a0" },
};
export const TWIST_SIGNS: Record<Twist, Sign> = {
  coffee: { icon: CoffeeIcon, color: "#f0b27a" },
  socks: { icon: SockIcon, color: "#8fe0a0" },
  light: { icon: EyeIcon, color: "#9fd4ee" },
  vip: { icon: CrownSimpleIcon, color: "#ffd23f" },
  butter: { icon: DropIcon, color: "#ffe27a" },
  hiccups: { icon: SmileyXEyesIcon, color: "#ff9dc4" },
  heavy: { icon: ScrollIcon, color: "#e7b0a0" },
};
export const MODE_SIGNS: Record<Mode, Icon> = {
  normal: AirplaneLandingIcon,
  broken: WrenchIcon,
  opposite: ArrowsLeftRightIcon,
  helium: BalloonIcon,
  chaos: TornadoIcon,
};
export const REASON_SIGNS: Record<Reason, { icon: Icon; word: string }> = {
  line: { icon: PathIcon, word: "Line" },
  finds: { icon: GiftIcon, word: "Catches" },
  trouble: { icon: LightningIcon, word: "Trouble" },
  repairs: { icon: WrenchIcon, word: "Repairs" },
  style: { icon: SparkleIcon, word: "Style" },
  landing: { icon: AirplaneLandingIcon, word: "Landing" },
};
