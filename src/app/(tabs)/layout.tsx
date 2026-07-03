'use client';

import React from 'react';
import { TabBar } from '@/components/ui/TabBar';
import { AddSheet } from '@/components/add/AddSheet';

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="min-h-dvh">{children}</main>
      <TabBar />
      <AddSheet />
    </>
  );
}
