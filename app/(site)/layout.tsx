import type { Metadata } from 'next';
import { SiteLayoutClient } from '../../components/SiteLayoutClient';
import { readAppData } from '../lib/app-data.ts';
import { DEFAULT_SITE_TITLE, formatSiteTitle } from '../../lib/site-title';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const data = await readAppData();
    return { title: formatSiteTitle(data.coupleNames) };
  } catch {
    return { title: DEFAULT_SITE_TITLE };
  }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await readAppData();
  return (
    <SiteLayoutClient initialData={data}>
      {children}
    </SiteLayoutClient>
  );
}
