import { useDashboardData } from '@/hooks/useDashboardData';
import type { Beispieleingabe } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BeispieleingabeDialog } from '@/components/dialogs/BeispieleingabeDialog';
import { StatCard } from '@/components/StatCard';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconSearch, IconPencil, IconTrash,
  IconUser, IconMail, IconPhone, IconCalendar, IconTag,
  IconUsers, IconCategory, IconNotes,
} from '@tabler/icons-react';

const APPGROUP_ID = '6a01fd871134b8854ab699ae';
const REPAIR_ENDPOINT = '/claude/build/repair';

const KATEGORIE_OPTIONS = LOOKUP_OPTIONS['beispieleingabe']?.['kategorie'] ?? [];

export default function DashboardOverview() {
  const { beispieleingabe, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [activeKategorie, setActiveKategorie] = useState<string>('alle');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Beispieleingabe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Beispieleingabe | null>(null);

  const filtered = useMemo(() => {
    let result = beispieleingabe;
    if (activeKategorie !== 'alle') {
      result = result.filter(r => r.fields.kategorie?.key === activeKategorie);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(r => {
        const { vorname, nachname, email, telefon } = r.fields;
        return (
          vorname?.toLowerCase().includes(q) ||
          nachname?.toLowerCase().includes(q) ||
          email?.toLowerCase().includes(q) ||
          telefon?.toLowerCase().includes(q)
        );
      });
    }
    return result;
  }, [beispieleingabe, activeKategorie, search]);

  const stats = useMemo(() => {
    const total = beispieleingabe.length;
    const byKat: Record<string, number> = {};
    for (const r of beispieleingabe) {
      const key = r.fields.kategorie?.key ?? 'ohne';
      byKat[key] = (byKat[key] ?? 0) + 1;
    }
    return { total, byKat };
  }, [beispieleingabe]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteBeispieleingabeEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Personen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{stats.total} Einträge gesamt</p>
        </div>
        <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} className="shrink-0 w-full sm:w-auto">
          <IconPlus size={16} className="mr-2 shrink-0" />
          Person hinzufügen
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(stats.total)}
          description="Alle Einträge"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        {KATEGORIE_OPTIONS.slice(0, 3).map(opt => (
          <StatCard
            key={opt.key}
            title={opt.label}
            value={String(stats.byKat[opt.key] ?? 0)}
            description="Einträge"
            icon={<IconCategory size={18} className="text-muted-foreground" />}
          />
        ))}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 min-w-0">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Nach Name, E-Mail oder Telefon suchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setActiveKategorie('alle')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeKategorie === 'alle'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Alle
          </button>
          {KATEGORIE_OPTIONS.map(opt => (
            <button
              key={opt.key}
              onClick={() => setActiveKategorie(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeKategorie === opt.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contact Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 rounded-2xl border-2 border-dashed border-border">
          <IconUser size={48} className="text-muted-foreground" stroke={1.5} />
          <div className="text-center">
            <p className="font-semibold text-foreground">Keine Einträge gefunden</p>
            <p className="text-sm text-muted-foreground mt-1">
              {search || activeKategorie !== 'alle'
                ? 'Versuche andere Filter oder Suchbegriffe.'
                : 'Lege jetzt den ersten Eintrag an.'}
            </p>
          </div>
          {!search && activeKategorie === 'alle' && (
            <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} size="sm">
              <IconPlus size={14} className="mr-1.5" />
              Person hinzufügen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(record => (
            <PersonCard
              key={record.record_id}
              record={record}
              onEdit={() => { setEditRecord(record); setDialogOpen(true); }}
              onDelete={() => setDeleteTarget(record)}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <BeispieleingabeDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateBeispieleingabeEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createBeispieleingabeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Beispieleingabe']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Beispieleingabe']}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`Soll „${deleteTarget?.fields.vorname ?? ''} ${deleteTarget?.fields.nachname ?? ''}".trim() wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function PersonCard({
  record,
  onEdit,
  onDelete,
}: {
  record: Beispieleingabe;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { vorname, nachname, email, telefon, geburtsdatum, kategorie, anmerkungen } = record.fields;
  const fullName = [vorname, nachname].filter(Boolean).join(' ') || '—';
  const initials = [vorname?.[0], nachname?.[0]].filter(Boolean).join('').toUpperCase() || '?';

  return (
    <div className="rounded-2xl bg-card border border-border shadow-sm overflow-hidden flex flex-col">
      {/* Card Header */}
      <div className="flex items-start gap-3 p-4 pb-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <span className="text-sm font-bold text-primary">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground truncate">{fullName}</p>
          {kategorie && (
            <Badge variant="secondary" className="mt-0.5 text-xs">
              <IconTag size={10} className="mr-1 shrink-0" />
              {kategorie.label}
            </Badge>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Bearbeiten"
          >
            <IconPencil size={15} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            title="Löschen"
          >
            <IconTrash size={15} />
          </button>
        </div>
      </div>

      {/* Contact Details */}
      <div className="px-4 pb-3 space-y-1.5 flex-1">
        {email && (
          <div className="flex items-center gap-2 text-sm min-w-0">
            <IconMail size={14} className="text-muted-foreground shrink-0" />
            <a href={`mailto:${email}`} className="text-primary truncate hover:underline">{email}</a>
          </div>
        )}
        {telefon && (
          <div className="flex items-center gap-2 text-sm min-w-0">
            <IconPhone size={14} className="text-muted-foreground shrink-0" />
            <a href={`tel:${telefon}`} className="text-foreground truncate hover:underline">{telefon}</a>
          </div>
        )}
        {geburtsdatum && (
          <div className="flex items-center gap-2 text-sm min-w-0">
            <IconCalendar size={14} className="text-muted-foreground shrink-0" />
            <span className="text-muted-foreground truncate">{formatDate(geburtsdatum)}</span>
          </div>
        )}
        {anmerkungen && (
          <div className="flex items-start gap-2 text-sm min-w-0">
            <IconNotes size={14} className="text-muted-foreground shrink-0 mt-0.5" />
            <span className="text-muted-foreground line-clamp-2">{anmerkungen}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Repariere...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktiere den Support.</p>}
    </div>
  );
}
