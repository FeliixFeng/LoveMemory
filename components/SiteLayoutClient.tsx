'use client';

import { createContext, useContext, useEffect, useState, useRef, useCallback, type ReactNode } from 'react';
import { NavBar } from './NavBar';
import { BottomTabBar } from './BottomTabBar';
import { PinModal } from './modals/PinModal';
import { ErrorBoundary } from './ErrorBoundary';
import { AppDataProvider, useAppData } from '../hooks/useAppData';
import { useEventCRUD } from '../hooks/useEventCRUD';
import { usePhotoUpload } from '../hooks/usePhotoUpload';
import { SideOrnaments } from './SideOrnaments';
import { QuickAddSheet } from './QuickAddSheet';
import { InAppCameraModal } from './InAppCameraModal';
import { EventModal } from './EventModal';
import { Toast } from './Toast';
import { formatSiteTitle } from '../lib/site-title';

type AuthCtx = {
  token: string;
  tokenRef: React.RefObject<string>;
  showPin: boolean;
  setShowPin: (v: boolean) => void;
  pendingOp: React.MutableRefObject<(() => void | Promise<void>) | null>;
  withAuth: (action: () => void | Promise<void>) => void;
  onPinVerified: (token: string) => void;
  floatingButton: ReactNode;
  setFloatingButton: (node: ReactNode) => void;
  openQuickAdd: () => void;
};

const AuthContext = createContext<AuthCtx>({
  token: '',
  tokenRef: { current: '' },
  showPin: false,
  setShowPin: () => {},
  pendingOp: { current: null },
  withAuth: (a) => { void a(); },
  onPinVerified: () => {},
  floatingButton: null,
  setFloatingButton: () => {},
  openQuickAdd: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function SiteLayoutClient({ children, initialData }: { children: ReactNode; initialData?: import('../lib/types').AppData }) {
  const [floatingButton, setFloatingButton] = useState<ReactNode>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [token, setToken] = useState(() => {
    if (typeof window === 'undefined') return '';
    try { return localStorage.getItem('lm_token') || ''; } catch { return ''; }
  });
  const [showPin, setShowPin] = useState(false);
  const tokenRef = useRef(token);
  const pendingOp = useRef<(() => void | Promise<void>) | null>(null);

  const onPinVerified = useCallback((newToken: string) => {
    setToken(newToken);
    tokenRef.current = newToken;
    try { localStorage.setItem('lm_token', newToken); } catch {}
    setShowPin(false);
    const op = pendingOp.current;
    pendingOp.current = null;
    if (op) void op();
  }, []);

  const withAuth = useCallback((action: () => void | Promise<void>) => {
    if (!tokenRef.current) {
      pendingOp.current = () => { void action(); };
      setShowPin(true);
      return;
    }
    void action();
  }, []);

  const openQuickAdd = useCallback(() => {
    setQuickAddOpen(true);
  }, []);

  return (
    <AuthContext.Provider value={{ token, tokenRef, showPin, setShowPin, pendingOp, withAuth, onPinVerified, floatingButton, setFloatingButton, openQuickAdd }}>
      <AppDataProvider initialData={initialData}>
        <LayoutInner
          isAuthenticated={!!token}
          quickAddOpen={quickAddOpen}
          setQuickAddOpen={setQuickAddOpen}
          onPin={() => {
            if (token) {
              setToken('');
              tokenRef.current = '';
              try { localStorage.removeItem('lm_token'); } catch {}
            } else {
              setShowPin(true);
            }
          }}
          withAuth={withAuth}
          onAuthRequired={(op) => {
            pendingOp.current = op;
            setShowPin(true);
          }}
          openQuickAdd={openQuickAdd}
        >
          {children}
        </LayoutInner>
      </AppDataProvider>
      {floatingButton}
      {showPin && (
        <PinModal
          onVerify={onPinVerified}
          onClose={() => { setShowPin(false); pendingOp.current = null; }}
        />
      )}
    </AuthContext.Provider>
  );
}

function LayoutInner({
  children,
  isAuthenticated,
  quickAddOpen,
  setQuickAddOpen,
  onPin,
  withAuth,
  onAuthRequired,
  openQuickAdd
}: {
  children: ReactNode;
  isAuthenticated: boolean;
  quickAddOpen: boolean;
  setQuickAddOpen: (v: boolean) => void;
  onPin: () => void;
  withAuth: (action: () => void | Promise<void>) => void;
  onAuthRequired: (op: () => void | Promise<void>) => void;
  openQuickAdd: () => void;
}) {
  const { data, setData, mutate, toast, setToast, saveSettings } = useAppData();

  useEffect(() => {
    document.title = formatSiteTitle(data.coupleNames);
  }, [data.coupleNames]);
  const photos = usePhotoUpload(data, setData, saveSettings, setToast, onAuthRequired);
  const events = useEventCRUD(data, setData, mutate, setToast, onAuthRequired);
  const [initialFiles, setInitialFiles] = useState<File[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingLabel, setSavingLabel] = useState('');

  function openCreateWithFiles(files: File[]) {
    setQuickAddOpen(false);
    setCameraOpen(false);
    setInitialFiles(files);
    events.openEventCreate();
  }

  return (
    <>
      <NavBar
        isAuthenticated={isAuthenticated}
        onPin={onPin}
        onAdd={openQuickAdd}
        coupleNames={data.coupleNames}
      />
      <ErrorBoundary>
        {children}
      </ErrorBoundary>
      <SideOrnaments />
      <BottomTabBar onAdd={openQuickAdd} />

      {quickAddOpen && (
        <QuickAddSheet
          isAuthenticated={isAuthenticated}
          onRequireAuth={() => {
            onAuthRequired(() => setQuickAddOpen(true));
          }}
          onOpenCamera={() => {
            setQuickAddOpen(false);
            setCameraOpen(true);
          }}
          onPickFiles={(files) => openCreateWithFiles(files)}
          onWriteOnly={() => {
            setQuickAddOpen(false);
            withAuth(() => openCreateWithFiles([]));
          }}
          onClose={() => setQuickAddOpen(false)}
        />
      )}

      {cameraOpen && (
        <InAppCameraModal
          onCapture={(file) => openCreateWithFiles([file])}
          onFallbackAlbum={() => {
            setCameraOpen(false);
            setQuickAddOpen(true);
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {events.eventModal && (
        <EventModal
          editEvent={null}
          draft={events.eventDraft}
          setDraft={events.setEventDraft}
          homeCity={data.homeCity}
          initialPendingFiles={initialFiles}
          saving={saving}
          savingLabel={savingLabel}
          onSave={async (pendingFiles) => {
            if (saving) return;
            const hasPending = pendingFiles.length > 0;
            setSaving(true);
            setSavingLabel(hasPending ? '正在创建回忆…' : '保存中…');
            try {
              const saved = await events.saveEvent({ keepOpen: hasPending });
              if (!saved || !hasPending) {
                if (saved) setInitialFiles([]);
                return;
              }
              setSavingLabel(`正在上传照片 (1/${pendingFiles.length})…`);
              const { uploaded, failedCount, authError } = await photos.uploadFilesToEvent(
                pendingFiles,
                String(saved.id),
                (idx, total, pct) => setSavingLabel(`上传中 ${idx}/${total} (${pct}%)`)
              );
              events.setEventModal(false);
              events.setEditEvent(null);
              setInitialFiles([]);
              if (authError) {
                setToast('事件已创建，请重新验证后在详情中补传照片');
              } else if (failedCount > 0) {
                setToast(`已创建并上传 ${uploaded.length} 张，${failedCount} 张失败，可在详情中补传`);
              } else {
                setToast(`已创建并上传 ${uploaded.length} 张照片`);
              }
            } finally {
              setSaving(false);
              setSavingLabel('');
            }
          }}
          onDelete={() => {}}
          onClose={() => {
            if (!saving) {
              events.setEventModal(false);
              setInitialFiles([]);
            }
          }}
        />
      )}
      <Toast message={toast} />
    </>
  );
}
