import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpenCheck,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck,
  GraduationCap,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Avatar from '../components/Avatar.jsx';
import AttendanceStatusControl from '../components/AttendanceStatusControl.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  formatDate,
  formatLongDate,
  formatRate,
  fullName,
  shiftISODate,
  todayISO,
} from '../utils/format.js';

const CONFIGS = {
  student: {
    eyebrow: 'Présences',
    title: 'Présences des élèves',
    description:
      'Pointez chaque élève pour la journée sélectionnée, puis enregistrez pour mettre à jour le suivi.',
    icon: GraduationCap,
    groupLabel: 'Classe',
    allLabel: 'Toutes les classes',
    manageTo: '/eleves',
    manageLabel: 'Gérer les élèves',
    emptyTitle: 'Aucun élève à afficher',
    emptyDescription: 'Ajoutez des élèves ou choisissez une autre classe pour commencer le pointage.',
    resetLabel: 'Voir toutes les classes',
    countLabel: 'élève',
  },
  staff: {
    eyebrow: 'Présences',
    title: 'Présences du personnel & des enseignants',
    description:
      'Effectuez le pointage quotidien des enseignants et du personnel administratif de l’établissement.',
    icon: UserCheck,
    groupLabel: 'Département',
    allLabel: 'Tous les départements',
    manageTo: '/personnel',
    manageLabel: 'Gérer le personnel',
    emptyTitle: 'Aucun membre du personnel à afficher',
    emptyDescription: 'Ajoutez des membres du personnel ou choisissez un autre département.',
    resetLabel: 'Voir tous les départements',
    countLabel: 'personne',
  },
  trainee: {
    eyebrow: 'Présences',
    title: 'Présences des participants en formation',
    description:
      'Suivez la présence des participants aux formations, groupe par groupe, jour après jour.',
    icon: BookOpenCheck,
    groupLabel: 'Formation',
    allLabel: 'Toutes les formations',
    manageTo: '/participants',
    manageLabel: 'Gérer les participants',
    emptyTitle: 'Aucun participant à afficher',
    emptyDescription: 'Ajoutez des participants ou choisissez une autre formation pour commencer.',
    resetLabel: 'Voir toutes les formations',
    countLabel: 'participant',
  },
};

const STATUS_TILES = [
  { key: 'present', label: 'Présents', icon: CheckCheck, tone: 'present' },
  { key: 'late', label: 'Retards', icon: Clock, tone: 'late' },
  { key: 'absent', label: 'Absents', icon: X, tone: 'absent' },
  { key: 'excused', label: 'Excusés', icon: FileCheck, tone: 'excused' },
];

function RosterSkeleton() {
  return (
    <div className="roster-skeleton" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div className="roster-skeleton-row" key={row}>
          <div className="skeleton" style={{ width: 36, height: 36, borderRadius: '50%' }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ width: '42%', height: 13, marginBottom: 7 }} />
            <div className="skeleton" style={{ width: '24%', height: 11 }} />
          </div>
          <div className="skeleton" style={{ width: 92, height: 28, borderRadius: 99 }} />
          <div className="skeleton" style={{ width: 270, height: 40, borderRadius: 12 }} />
          <div className="skeleton" style={{ width: 130, height: 36, borderRadius: 10 }} />
        </div>
      ))}
    </div>
  );
}

export default function AttendancePage({ entityType }) {
  const config = CONFIGS[entityType];
  const Icon = config.icon;
  const { meta } = useMeta();
  const toast = useToast();

  const today = todayISO();
  const [date, setDate] = useState(today);
  const [group, setGroup] = useState('');
  const [search, setSearch] = useState('');
  const [onlyUnmarked, setOnlyUnmarked] = useState(false);
  const [roster, setRoster] = useState(null);
  const [draft, setDraft] = useState({});
  const [baseline, setBaseline] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const groupOptions = useMemo(() => {
    if (entityType === 'student') {
      return meta.classes.map((c) => ({ value: String(c.id), label: c.name }));
    }
    if (entityType === 'staff') {
      return meta.departments.map((d) => ({ value: d, label: d }));
    }
    return meta.formations.map((f) => ({ value: String(f.id), label: f.title }));
  }, [meta, entityType]);

  const loadRoster = useCallback(async () => {
    setLoading(true);
    setError('');
    setRoster(null);
    setDraft({});
    setBaseline({});
    try {
      const params = new URLSearchParams({ entityType, date });
      if (group) params.set('group', group);
      const data = await api.get(`/attendance/roster?${params.toString()}`);
      const initial = {};
      data.records.forEach((record) => {
        initial[record.entityId] = { status: record.status || null, note: record.note || '' };
      });
      setRoster(data);
      setDraft(initial);
      setBaseline(initial);
      setOnlyUnmarked(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [entityType, date, group]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const dirtyIds = useMemo(() => {
    const ids = [];
    if (roster) {
      roster.records.forEach((record) => {
        const current = draft[record.entityId];
        const original = baseline[record.entityId];
        if (!current) return;
        if (
          current.status &&
          (current.status !== original?.status ||
            (current.note || '') !== (original?.note || ''))
        ) {
          ids.push(record.entityId);
        }
      });
    }
    return ids;
  }, [roster, draft, baseline]);

  const dirtySet = useMemo(() => new Set(dirtyIds), [dirtyIds]);
  const dirtyCount = dirtyIds.length;

  const summary = useMemo(() => {
    const totals = { present: 0, late: 0, absent: 0, excused: 0, marked: 0, unmarked: 0, total: 0 };
    if (roster) {
      roster.records.forEach((record) => {
        totals.total += 1;
        const status = draft[record.entityId]?.status;
        if (status && ['present', 'late', 'absent', 'excused'].includes(status)) {
          totals[status] += 1;
          totals.marked += 1;
        }
      });
      totals.unmarked = totals.total - totals.marked;
      totals.rate = totals.marked
        ? Math.round(((totals.present + totals.late) / totals.marked) * 1000) / 10
        : 0;
    }
    return totals;
  }, [roster, draft]);

  const rows = useMemo(() => {
    if (!roster) return [];
    const query = search.trim().toLowerCase();
    return roster.records.filter((record) => {
      const status = draft[record.entityId]?.status || null;
      if (onlyUnmarked && status) return false;
      if (!query) return true;
      const haystack = `${record.firstName} ${record.lastName} ${record.matricule} ${record.groupName || ''} ${record.roleTitle || ''}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [roster, draft, search, onlyUnmarked]);

  const confirmDiscard = () => {
    if (dirtyCount === 0) return true;
    return window.confirm(
      `Vous avez ${dirtyCount} modification${dirtyCount > 1 ? 's' : ''} non enregistrée${dirtyCount > 1 ? 's' : ''}.\nContinuer sans enregistrer ?`
    );
  };

  const changeDate = (nextDate) => {
    if (!nextDate || nextDate === date) return;
    if (nextDate > today) return;
    if (!confirmDiscard()) return;
    setDate(nextDate);
  };

  const changeGroup = (nextGroup) => {
    if (nextGroup === group) return;
    if (!confirmDiscard()) return;
    setGroup(nextGroup);
  };

  const updateStatus = (entityId, status) => {
    setDraft((previous) => ({
      ...previous,
      [entityId]: { status, note: previous[entityId]?.note || '' },
    }));
  };

  const updateNote = (entityId, note) => {
    setDraft((previous) => ({
      ...previous,
      [entityId]: { ...(previous[entityId] || { status: null }), note },
    }));
  };

  const markAllPresent = () => {
    if (!roster || roster.records.length === 0 || saving) return;
    const next = { ...draft };
    roster.records.forEach((record) => {
      next[record.entityId] = { status: 'present', note: previousNote(draft, record.entityId) };
    });
    setDraft(next);
    toast.info(
      `Tous les ${config.countLabel}s du groupe sont marqués présents. Enregistrez pour confirmer.`
    );
  };

  const resetDraft = () => {
    setDraft(baseline);
    toast.info('Modifications annulées.');
  };

  const handleSave = async () => {
    if (!roster || dirtyCount === 0 || saving) return;
    const records = roster.records
      .filter((record) => dirtySet.has(record.entityId))
      .map((record) => ({
        entityId: record.entityId,
        status: draft[record.entityId].status,
        note: (draft[record.entityId].note || '').trim() || null,
      }));
    setSaving(true);
    try {
      const result = await api.post('/attendance/bulk', { entityType, date, records });
      setBaseline(draft);
      toast.success(
        `${result.saved} présence${result.saved > 1 ? 's' : ''} enregistrée${result.saved > 1 ? 's' : ''} pour le ${formatDate(date)}.`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const hasRoster = roster && roster.records.length > 0;

  return (
    <div className="page">
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        actions={
          <div className="date-nav" aria-label="Choix de la journée">
            <button
              type="button"
              className="icon-btn"
              onClick={() => changeDate(shiftISODate(date, -1))}
              aria-label="Jour précédent"
              title="Jour précédent"
            >
              <ChevronLeft size={18} />
            </button>
            <label className="date-field">
              <CalendarDays size={15} aria-hidden="true" />
              <input
                type="date"
                value={date}
                max={today}
                onChange={(event) => changeDate(event.target.value)}
                aria-label="Date du pointage"
              />
            </label>
            <button
              type="button"
              className="icon-btn"
              onClick={() => changeDate(shiftISODate(date, 1))}
              disabled={date >= today}
              aria-label="Jour suivant"
              title="Jour suivant"
            >
              <ChevronRight size={18} />
            </button>
            {date !== today && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => changeDate(today)}>
                Aujourd’hui
              </button>
            )}
          </div>
        }
      />

      <div className="card att-toolbar">
        <div className="input-icon att-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Rechercher un nom, un matricule…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Rechercher dans la liste"
          />
        </div>

        <select
          className="input filter-select att-group-select"
          value={group}
          onChange={(event) => changeGroup(event.target.value)}
          aria-label={config.groupLabel}
        >
          <option value="">{config.allLabel}</option>
          {groupOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`chip-toggle ${onlyUnmarked ? 'is-active' : ''}`}
          onClick={() => setOnlyUnmarked((value) => !value)}
          aria-pressed={onlyUnmarked}
          disabled={!hasRoster}
        >
          Non marqués
          <span className="chip-count">{summary.unmarked}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary att-mark-all"
          onClick={markAllPresent}
          disabled={!hasRoster || saving || loading}
        >
          <CheckCheck size={17} />
          Tout marquer présent
        </button>
      </div>

      <div className="att-day-line">
        <CalendarDays size={15} aria-hidden="true" />
        <span>
          Pointage du <strong>{formatLongDate(date)}</strong>
        </span>
        {date === today && <span className="badge badge-teal">Aujourd’hui</span>}
      </div>

      <section className="att-summary" aria-label="Résumé du pointage">
        {STATUS_TILES.map((tile) => {
          const TileIcon = tile.icon;
          return (
            <div className="att-metric" key={tile.key}>
              <span className={`att-metric-icon metric-${tile.tone}`}>
                <TileIcon size={17} />
              </span>
              <div>
                <div className="att-metric-value">{loading ? '—' : summary[tile.key]}</div>
                <div className="att-metric-label">{tile.label}</div>
              </div>
            </div>
          );
        })}
        <div className="att-metric att-metric-unmarked">
          <span className="att-metric-icon metric-unmarked">
            <Users size={17} />
          </span>
          <div>
            <div className="att-metric-value">{loading ? '—' : summary.unmarked}</div>
            <div className="att-metric-label">Non marqués</div>
          </div>
        </div>
        <div className="att-rate-card">
          <strong>{loading ? '—' : summary.marked ? formatRate(summary.rate) : '—'}</strong>
          <span>Taux de présence</span>
        </div>
      </section>

      <div className="card table-card">
        {loading ? (
          <RosterSkeleton />
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger la liste"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={loadRoster}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        ) : !hasRoster ? (
          <EmptyState
            icon={Icon}
            title={config.emptyTitle}
            description={config.emptyDescription}
            action={
              <div className="empty-actions">
                {group && (
                  <button type="button" className="btn btn-secondary" onClick={() => changeGroup('')}>
                    {config.resetLabel}
                  </button>
                )}
                <Link to={config.manageTo} className="btn btn-primary">
                  {config.manageLabel}
                </Link>
              </div>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Aucun résultat"
            description="Aucune personne ne correspond à votre recherche ou au filtre « Non marqués »."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setOnlyUnmarked(false);
                }}
              >
                <RotateCcw size={16} />
                Réinitialiser les filtres
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table attendance-table">
                <thead>
                  <tr>
                    <th>Personne</th>
                    <th>{config.groupLabel}</th>
                    <th>Statut de présence</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((record) => {
                    const current = draft[record.entityId] || { status: null, note: '' };
                    const original = baseline[record.entityId] || { status: null, note: '' };
                    const changed =
                      current.status &&
                      (current.status !== original.status ||
                        (current.note || '') !== (original.note || ''));
                    return (
                      <tr key={record.entityId} className={changed ? 'row-dirty' : ''}>
                        <td>
                          <div className="person-cell">
                            <Avatar person={record} size="md" />
                            <div>
                              <div className="person-name">
                                {fullName(record)}
                                {changed && <span className="dirty-dot" title="Modification non enregistrée" />}
                              </div>
                              <div className="person-sub">
                                <span className="mono">{record.matricule}</span>
                                {record.roleTitle && <span> · {record.roleTitle}</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="group-pill">{record.groupName || '—'}</span>
                        </td>
                        <td>
                          <AttendanceStatusControl
                            value={current.status}
                            onChange={(status) => updateStatus(record.entityId, status)}
                            disabled={saving}
                            name={fullName(record)}
                          />
                        </td>
                        <td>
                          <input
                            className="input note-input"
                            type="text"
                            value={current.note || ''}
                            onChange={(event) => updateNote(record.entityId, event.target.value)}
                            placeholder={current.status ? 'Ajouter une note…' : 'Choisir un statut d’abord'}
                            maxLength={255}
                            disabled={!current.status || saving}
                            aria-label={`Note pour ${fullName(record)}`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span className="pagination-info">
                <strong>{rows.length}</strong> {config.countLabel}
                {rows.length > 1 ? 's' : ''} affiché{rows.length > 1 ? 's' : ''} sur{' '}
                <strong>{roster.records.length}</strong>
                {onlyUnmarked ? ' · filtre « Non marqués » actif' : ''}
              </span>
              <span className="att-foot-hint">Les modifications sont enregistrées en base MySQL.</span>
            </div>
          </>
        )}
      </div>

      {dirtyCount > 0 && (
        <div className="save-bar" role="status">
          <div className="save-bar-info">
            <span className="save-pulse" aria-hidden="true" />
            <span>
              {dirtyCount} modification{dirtyCount > 1 ? 's' : ''} non enregistrée
              {dirtyCount > 1 ? 's' : ''}
            </span>
          </div>
          <div className="save-bar-actions">
            <button
              type="button"
              className="btn btn-cancel"
              onClick={resetDraft}
              disabled={saving}
            >
              Annuler
            </button>
            <button type="button" className="btn btn-save" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={17} className="spin" /> : <Save size={17} />}
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function previousNote(draft, entityId) {
  return draft[entityId]?.note || '';
}
