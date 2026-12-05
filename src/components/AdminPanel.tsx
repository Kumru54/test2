import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Copy,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { FirestoreTableDoc, MatchConfig, PlayerId } from '../types/scoreboard';
import { createShowcaseState, normalizeTableId } from '../utils/billiardsEngine';
import {
  deleteTableFromFirestore,
  listAdminTables,
  saveTableConfigToFirestore,
} from '../utils/tableSync';

interface AdminPanelProps {
  initialTableId: string;
  onExitToScoreboard: (tableId: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  initialTableId,
  onExitToScoreboard,
}) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tables, setTables] = useState<FirestoreTableDoc[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string>(
    normalizeTableId(initialTableId)
  );
  const [newTableInput, setNewTableInput] = useState('');
  const [draft, setDraft] = useState<MatchConfig | null>(null);
  const [customTarget, setCustomTarget] = useState('40');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const refreshTables = useCallback(
    async (currentUser: User, targetId?: string) => {
      try {
        let list = await listAdminTables(currentUser);
        const activeId = targetId || selectedTableId;
        let found = list.find((t) => t.tableId === activeId);

        if (!found) {
          // Initialize the default or requested table in Firestore
          const defaults = createShowcaseState(activeId).config;
          const created = await saveTableConfigToFirestore(
            activeId,
            defaults,
            currentUser,
            false
          );
          list = [...list, created].sort((a, b) =>
            a.tableId.localeCompare(b.tableId)
          );
          found = created;
        }

        setTables(list);
        setDraft({
          player1Name: found.player1Name,
          player2Name: found.player2Name,
          clubPrefix: found.clubPrefix,
          clubNumber: found.clubNumber,
          clubSuffix: found.clubSuffix,
          targetScore: found.targetScore,
          equalizingInning: found.equalizingInning,
          starter: found.starter,
          shotClockEnabled: found.shotClockEnabled,
          shotClockSeconds: found.shotClockSeconds,
          decimalSeparator: found.decimalSeparator,
        });
        setCustomTarget(found.targetScore ? String(found.targetScore) : '40');
      } catch {
        setFeedback({
          type: 'err',
          text: 'Masalar yüklenemedi. Yetkili hesapla giriş yaptığınızdan emin olun.',
        });
      }
    },
    [selectedTableId]
  );

  useEffect(() => {
    if (authReady && user) {
      void refreshTables(user);
    }
  }, [authReady, user, refreshTables]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google ile giriş yapılamadı.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setTables([]);
    setDraft(null);
  };

  const handleSelectTable = (tableId: string) => {
    setSelectedTableId(tableId);
    setFeedback(null);
    setConfirmReset(false);
    const found = tables.find((t) => t.tableId === tableId);
    if (found) {
      setDraft({
        player1Name: found.player1Name,
        player2Name: found.player2Name,
        clubPrefix: found.clubPrefix,
        clubNumber: found.clubNumber,
        clubSuffix: found.clubSuffix,
        targetScore: found.targetScore,
        equalizingInning: found.equalizingInning,
        starter: found.starter,
        shotClockEnabled: found.shotClockEnabled,
        shotClockSeconds: found.shotClockSeconds,
        decimalSeparator: found.decimalSeparator,
      });
      setCustomTarget(found.targetScore ? String(found.targetScore) : '40');
    } else if (user) {
      void refreshTables(user, tableId);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleaned = newTableInput.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{1,24}$/.test(cleaned)) {
      setFeedback({
        type: 'err',
        text: 'Masa kodu sadece harf, rakam, - ve _ içerebilir.',
      });
      return;
    }
    setNewTableInput('');
    setSaving(true);
    try {
      const defaults = createShowcaseState(cleaned).config;
      defaults.player1Name = 'OYUNCU 1';
      defaults.player2Name = 'OYUNCU 2';
      const created = await saveTableConfigToFirestore(cleaned, defaults, user, false);
      setTables((prev) =>
        [...prev.filter((t) => t.tableId !== created.tableId), created].sort((a, b) =>
          a.tableId.localeCompare(b.tableId)
        )
      );
      setSelectedTableId(cleaned);
      setDraft(defaults);
      setFeedback({
        type: 'ok',
        text: `${cleaned} masası oluşturuldu. TV Stick ayarlarında Masa Kodu olarak "${cleaned}" girin.`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Masa oluşturulamadı.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !draft) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await saveTableConfigToFirestore(
        selectedTableId,
        draft,
        user,
        false
      );
      setTables((prev) =>
        prev.map((t) => (t.tableId === updated.tableId ? updated : t))
      );
      setFeedback({
        type: 'ok',
        text: `${selectedTableId} TV Stick ekranına yeni isim ve ayarlar canlı olarak gönderildi.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Kaydedilemedi. Yetkinizi ve bağlantınızı kontrol edin.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetTableMatch = async () => {
    if (!user || !draft) return;
    setSaving(true);
    setFeedback(null);
    try {
      const resetDraft: MatchConfig = {
        ...draft,
        player1Name: 'OYUNCU 1',
        player2Name: 'OYUNCU 2',
      };
      const updated = await saveTableConfigToFirestore(
        selectedTableId,
        resetDraft,
        user,
        true
      );
      setTables((prev) =>
        prev.map((t) => (t.tableId === updated.tableId ? updated : t))
      );
      setDraft(resetDraft);
      setConfirmReset(false);
      setFeedback({
        type: 'ok',
        text: `${selectedTableId} masasında 0-0 yeni maç başlatıldı (OYUNCU 1 / OYUNCU 2).`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Sıfırlama başarısız.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    if (tableId === 'MASA-1') return;
    setSaving(true);
    try {
      await deleteTableFromFirestore(tableId);
      const nextList = tables.filter((t) => t.tableId !== tableId);
      setTables(nextList);
      if (selectedTableId === tableId && nextList[0]) {
        handleSelectTable(nextList[0].tableId);
      }
      setFeedback({ type: 'ok', text: `${tableId} silindi.` });
    } catch {
      setFeedback({ type: 'err', text: 'Masa silinemedi.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyTableCode = () => {
    navigator.clipboard?.writeText(selectedTableId).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen w-full scoreboard-canvas text-white flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-[#031946]/95 border-b border-white/15 px-4 sm:px-8 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <h1 className="font-display font-extrabold text-lg sm:text-xl tracking-wide leading-tight">
                Uzaktan Masa Yönetim Paneli
              </h1>
              <p className="text-xs text-blue-200">
                Android 11 TV Stick APK ekranlarındaki isim ve ayarları bulut üzerinden yönetin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-blue-100 transition-colors"
                title={user.email || ''}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{user.email}</span>
                <span className="sm:hidden">Çıkış</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onExitToScoreboard(selectedTableId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Skor Tablosuna Dön</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8">
        {!authReady ? (
          <div className="text-center text-blue-200 py-12 text-sm">
            Bağlantı kontrol ediliyor...
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto mt-8 rounded-2xl bg-[#072663] border border-white/25 shadow-2xl p-7 text-center space-y-5">
            <div className="mx-auto w-12 h-12 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
              <LogIn className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl">Yönetici Girişi</h2>
              <p className="text-xs text-blue-200 mt-1.5 leading-relaxed">
                TV Stick cihazlarınızdaki masa isimlerini ve ayarlarını uzaktan değiştirmek için Google hesabınızla oturum açın.
              </p>
            </div>

            {authError && (
              <p className="text-xs font-medium text-rose-300">{authError}</p>
            )}

            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleSignIn}
              className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50"
            >
              {authLoading ? 'Giriş Yapılıyor...' : 'Google ile Giriş Yap'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
            {/* Left Sidebar: TV Stick Tables */}
            <aside className="rounded-2xl bg-[#072663] border border-white/20 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-sm tracking-wide text-blue-100">
                  TV Stick Masaları
                </h2>
                <span className="text-xs text-blue-200/80 font-tabular">
                  {tables.length} Masa
                </span>
              </div>

              <div className="space-y-2">
                {tables.map((t) => {
                  const isSelected = t.tableId === selectedTableId;
                  return (
                    <div
                      key={t.tableId}
                      className={`flex items-center gap-1 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-[#0c3787] border-amber-300 text-white'
                          : 'bg-[#041842]/80 border-white/10 text-blue-100 hover:bg-[#082c6e]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectTable(t.tableId)}
                        className="flex-1 text-left px-3.5 py-3 min-w-0"
                      >
                        <div className="font-display font-bold text-sm truncate">
                          {t.tableId}
                        </div>
                        <div className="text-[11px] text-blue-200/80 truncate mt-0.5">
                          {t.player1Name} · {t.player2Name}
                        </div>
                      </button>
                      {t.tableId !== 'MASA-1' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTable(t.tableId)}
                          title="Masayı sil"
                          className="p-2 mr-1.5 rounded-lg text-white/45 hover:text-rose-300 hover:bg-white/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddTable}
                className="pt-2 border-t border-white/15 space-y-2"
              >
                <label className="block text-xs text-blue-200">
                  Yeni TV Stick Masası Ekle
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={newTableInput}
                    onChange={(e) => setNewTableInput(e.target.value.toUpperCase())}
                    placeholder="MASA-2"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold uppercase text-white focus:outline-none focus:border-white"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
                    title="Masa ekle"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </aside>

            {/* Right Editor Form */}
            {draft && (
              <form
                onSubmit={handleSaveConfig}
                className="rounded-2xl bg-[#072663] border border-white/20 overflow-hidden shadow-xl"
              >
                <div className="px-6 py-4 bg-[#051d4d] border-b border-white/15 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg">
                      {selectedTableId} — İsim ve Masa Ayarları
                    </h2>
                    <p className="text-xs text-blue-200">
                      TV Stick APK ayarlarında Masa Kodu olarak{' '}
                      <span className="font-bold text-cyan-300">{selectedTableId}</span>{' '}
                      seçili cihazlar anında güncellenir.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyTableCode}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCode ? 'Kod Kopyalandı' : 'Masa Kodunu Kopyala'}</span>
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  {/* Player Names */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-blue-100">
                        Oyuncu İsimleri
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  player1Name: prev.player2Name,
                                  player2Name: prev.player1Name,
                                }
                              : prev
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>Yer Değiştir</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-blue-200 mb-1.5">
                          1. Oyuncu (Beyaz Top)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={24}
                          value={draft.player1Name}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, player1Name: e.target.value.toUpperCase() }
                                : prev
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#041842] border border-white/25 text-white font-bold uppercase tracking-wide focus:outline-none focus:border-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-amber-200 mb-1.5">
                          2. Oyuncu (Sarı Top)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={24}
                          value={draft.player2Name}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, player2Name: e.target.value.toUpperCase() }
                                : prev
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#041842] border border-amber-400/40 text-amber-300 font-bold uppercase tracking-wide focus:outline-none focus:border-amber-300"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Target & Rules */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-white/10">
                    <div>
                      <label className="block text-sm font-semibold text-blue-100 mb-2">
                        Hedef Sayı
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[30, 40, 50].map((pts) => (
                          <button
                            key={pts}
                            type="button"
                            onClick={() => {
                              setCustomTarget(String(pts));
                              setDraft((prev) =>
                                prev ? { ...prev, targetScore: pts } : prev
                              );
                            }}
                            className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                              draft.targetScore === pts
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[#041842] text-white/85 border border-white/20 hover:bg-white/10'
                            }`}
                          >
                            {pts}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? { ...prev, targetScore: null } : prev
                            )
                          }
                          className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                            draft.targetScore === null
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-[#041842] text-white/85 border border-white/20 hover:bg-white/10'
                          }`}
                        >
                          Limitsiz
                        </button>
                      </div>
                      {draft.targetScore !== null && (
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="text-xs text-blue-200">Özel:</span>
                          <input
                            type="number"
                            min={5}
                            max={200}
                            value={customTarget}
                            onChange={(e) => {
                              setCustomTarget(e.target.value);
                              const num = parseInt(e.target.value, 10);
                              if (!Number.isNaN(num) && num >= 5 && num <= 200) {
                                setDraft((prev) =>
                                  prev ? { ...prev, targetScore: num } : prev
                                );
                              }
                            }}
                            className="w-20 px-2.5 py-1.5 rounded-lg bg-[#041842] border border-white/20 text-sm font-tabular text-white focus:outline-none"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-blue-100 mb-2">
                        Salon Başlığı ve Kurallar
                      </label>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <input
                          type="text"
                          maxLength={12}
                          value={draft.clubPrefix}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, clubPrefix: e.target.value.toUpperCase() }
                                : prev
                            )
                          }
                          className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none"
                          placeholder="STUDIO"
                        />
                        <input
                          type="text"
                          maxLength={6}
                          value={draft.clubNumber}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, clubNumber: e.target.value.toUpperCase() }
                                : prev
                            )
                          }
                          className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none"
                          placeholder="54"
                        />
                        <input
                          type="text"
                          maxLength={14}
                          value={draft.clubSuffix}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev
                                ? { ...prev, clubSuffix: e.target.value.toUpperCase() }
                                : prev
                            )
                          }
                          className="px-2.5 py-2 rounded-lg bg-[#041842] border border-white/20 text-xs font-bold text-white uppercase focus:outline-none"
                          placeholder="BİLARDO"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.equalizingInning}
                            onChange={(e) =>
                              setDraft((prev) =>
                                prev
                                  ? { ...prev, equalizingInning: e.target.checked }
                                  : prev
                              )
                            }
                            className="w-4 h-4 rounded accent-amber-400"
                          />
                          <span>Eşitleme ıstakası</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.shotClockEnabled}
                            onChange={(e) =>
                              setDraft((prev) =>
                                prev
                                  ? { ...prev, shotClockEnabled: e.target.checked }
                                  : prev
                              )
                            }
                            className="w-4 h-4 rounded accent-cyan-400"
                          />
                          <span>Atış süresi ({draft.shotClockSeconds}s)</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Starter & Decimal */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-white/10">
                    <div>
                      <span className="block text-xs text-blue-200 mb-2">
                        Başlayan Oyuncu (Sıfırlama İçin)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {([1, 2] as PlayerId[]).map((pid) => (
                          <button
                            key={pid}
                            type="button"
                            onClick={() =>
                              setDraft((prev) =>
                                prev ? { ...prev, starter: pid } : prev
                              )
                            }
                            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                              draft.starter === pid
                                ? pid === 1
                                  ? 'bg-white text-slate-950'
                                  : 'bg-amber-400 text-slate-950'
                                : 'bg-[#041842] text-white/80 border border-white/20'
                            }`}
                          >
                            {pid === 1 ? 'Beyaz Top (1)' : 'Sarı Top (2)'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs text-blue-200 mb-2">
                        Ortalama Ayracı
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? { ...prev, decimalSeparator: ',' } : prev
                            )
                          }
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
                            draft.decimalSeparator === ','
                              ? 'bg-white/25 text-white'
                              : 'bg-[#041842] text-white/70 border border-white/15'
                          }`}
                        >
                          0,577 (Virgül)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? { ...prev, decimalSeparator: '.' } : prev
                            )
                          }
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
                            draft.decimalSeparator === '.'
                              ? 'bg-white/25 text-white'
                              : 'bg-[#041842] text-white/70 border border-white/15'
                          }`}
                        >
                          0.577 (Nokta)
                        </button>
                      </div>
                    </div>
                  </div>

                  {feedback && (
                    <div
                      className={`px-4 py-3 rounded-xl text-sm font-medium border ${
                        feedback.type === 'ok'
                          ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-200'
                          : 'bg-rose-950/60 border-rose-400/40 text-rose-200'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="px-6 py-4 bg-[#051d4d] border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-blue-100 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Masayı 0-0 Sıfırla</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleResetTableMatch}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white transition-colors"
                      >
                        Onayla: Skoru Sıfırla (OYUNCU 1 / 2)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 text-white"
                      >
                        Vazgeç
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {saving
                        ? 'Gönderiliyor...'
                        : 'TV Stick Masasına Gönder (Canlı Güncelle)'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
