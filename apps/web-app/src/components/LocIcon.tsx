import React from 'react';
import {
  Archive,
  Armchair,
  Backpack,
  Bath,
  BedDouble,
  BookOpen,
  Box,
  Briefcase,
  Car,
  DoorOpen,
  Flower2,
  FolderClosed,
  Home,
  KeyRound,
  Lamp,
  Monitor,
  Package,
  Pill,
  Plug,
  Shirt,
  ShoppingBasket,
  Snowflake,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';

export interface IconChoice {
  key: string;
  label: string;
  Icon: React.FC<{ size?: number; strokeWidth?: number }>;
}

export const ICON_CHOICES: IconChoice[] = [
  { key: '🏠', label: '家', Icon: Home },
  { key: '🛋️', label: '客厅', Icon: Armchair },
  { key: '🛏️', label: '卧室', Icon: BedDouble },
  { key: '🍳', label: '厨房', Icon: UtensilsCrossed },
  { key: '🧊', label: '冰箱', Icon: Snowflake },
  { key: '🚿', label: '卫浴', Icon: Bath },
  { key: '📚', label: '书房', Icon: BookOpen },
  { key: '🖥️', label: '桌面', Icon: Monitor },
  { key: '🚪', label: '玄关', Icon: DoorOpen },
  { key: '🗄️', label: '柜子', Icon: Archive },
  { key: '📦', label: '收纳箱', Icon: Box },
  { key: '🧺', label: '零食篮', Icon: ShoppingBasket },
  { key: '🧰', label: '工具箱', Icon: Wrench },
  { key: '💊', label: '药箱', Icon: Pill },
  { key: '🔌', label: '数码', Icon: Plug },
  { key: '👕', label: '衣柜', Icon: Shirt },
  { key: '🎒', label: '背包', Icon: Backpack },
  { key: '🪴', label: '阳台', Icon: Flower2 },
  { key: '🏢', label: '办公', Icon: Briefcase },
  { key: '🚗', label: '车载', Icon: Car },
  { key: '🔑', label: '钥匙', Icon: KeyRound },
  { key: '🧴', label: '洗护', Icon: Lamp },
  { key: '🍽️', label: '餐具', Icon: FolderClosed },
  { key: '👟', label: '鞋柜', Icon: Package },
];

const ICON_MAP = new Map<string, React.FC<{ size?: number; strokeWidth?: number }>>(
  ICON_CHOICES.map((c) => [c.key, c.Icon])
);

export const LocIcon: React.FC<{
  icon?: string;
  size?: number;
  strokeWidth?: number;
}> = ({ icon, size = 18, strokeWidth = 1.85 }) => {
  const Comp = (icon && ICON_MAP.get(icon)) || Box;
  return <Comp size={size} strokeWidth={strokeWidth} />;
};
