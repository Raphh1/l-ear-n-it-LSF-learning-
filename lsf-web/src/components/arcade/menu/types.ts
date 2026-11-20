import type { ArcadeColor } from '../palette';

export interface MenuPreviewData {
  kicker: string;
  title: string;
  letter: string;
  stats: { label: string; value: string }[];
  action: string;
  chips?: string[];
}

export interface MenuItem {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  color: ArcadeColor;
  preview: MenuPreviewData;
}
