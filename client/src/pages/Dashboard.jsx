import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UsersRound,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TrendChart from '../components/TrendChart.jsx';
import DonutChart from '../components/DonutChart.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  ENTITY_META,
  FORMATION_STATUS,
  STATUS_META,
  formatLongDate,
  formatRate,
  formatTime,
  rateTone,
} from '../utils/format.js';

const STATUS_ORDER = ['present', 'late', 'absent', 'excused'];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

function DashboardSkeleton() {
  return (
    <div className="page">
      <div className="dash-hero">
        <div>
          <div className="skeleton" style={{ width: 120, height: 14, marginBottom: 14 }} />
          <div className="skeleton" style={{ width: 330, height: 32, marginBottom: 10 }} />
          <div className="skeleton" style={{ width: 280, height: 15 }} />
        </div>
      </div>
      <div className="stats-grid">
        {[0, 1, 2, 3].map((i) => (
          <div className="stat-card" key={i}>
            <div className="stat-top">
              <div className="skeleton" style={{ width: 46, height: 46, borderRadius: 14 }} />
              <div className="skeleton" style={{ width: 82, height: 24, borderRadius: 99 }} />
            </div>
            <div className="skeleton" style={{ width: 80, height: 32, marginBottom: 10 }} />
            <div className="skeleton" style={{ width: 140, height: 14, marginBottom: 7 }} />
            <div className="skeleton" style={{ width: 170, height: 12 }} />
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="skeleton" style={{ width: 230, height: 18, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: 280, height: 12 }} />
            </div>
          </div>
          <div className="card-body">
            <div className="skeleton" style={{ width: '100%', height: 236 }} />
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="skeleton" style={{ width: 170, height: 18, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: 140, height: 12 }} />
            </div>
          </div>
          <div className="card-body">
            <div className="skeleton" style={{ width: 178, height: 178, borderRadius: '50%', margin: '0 auto 22px' }} />
            <div className="skeleton" style={{ width: '100%', height: 120 }} />
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-head">
          <div className="skeleton" style={{ width: 200, height: 18 }} />
        </div>
        <div className="card-body">
          <div className="skeleton" style={{ width: '100%', height: 220 }} />
        </div>
      </div>
    </div>
  );
}

function RateChip({ rate }) {
  const tone = rateTone(rate);
  const Icon = tone === 'high' ? TrendingUp : tone === 'low' ? TrendingDown : Minus;
  return (
    <span className={`trend-chip trend-${tone === 'high' ? 'up' : tone === 'low' ? 'down' : 'flat'}`}>
      <Icon size={13} strokeWidth={2.6} />
      {formatRate(rate)} aujourd’hui
    </span>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const result = await api.get('/dashboard/summary');
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const averageRate = useMemo(() => {
    if (!data?.trend?.length) return 0;
    const active = data.trend.filter((day) => day.marked > 0);
    if (!active.length) return 0;
    return active.reduce((sum, day) => sum + day.rate, 0) / active.length;
  }, [data]);

  if (loading && !data) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <div className="page">
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger le tableau de bord"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={() => load()}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { totals, today, previous, trend, classes, formations, recent } = data;
  const overall = today.overall;
  const firstName = user?.fullName?.split(' ')[0] || '';

  const delta = previous.marked > 0 ? overall.rate - previous.rate : null;
  const deltaRounded = delta === null ? null : Math.round(delta * 10) / 10;
  const DeltaIcon = deltaRounded === null || deltaRounded === 0 ? Minus : deltaRounded > 0 ? TrendingUp : TrendingDown;
  const deltaClass =
    deltaRounded === null || deltaRounded === 0 ? 'trend-flat' : deltaRounded > 0 ? 'trend-up' : 'trend-down';
  const deltaText =
    deltaRounded === null
      ? 'Pas de référence'
      : `${deltaRounded > 0 ? '+' : ''}${String(deltaRounded).replace('.', ',')} pts vs jour préc.`;

  const donutSegments = STATUS_ORDER.map((status) => ({
    key: status,
    label: STATUS_META[status].label,
    value: overall[status],
    color: STATUS_META[status].color,
  }));

  const byEntity = [
    {
      key: 'student',
      icon: GraduationCap,
      tone: 'teal',
      value: totals.students,
      label: 'Élèves inscrits',
      sub: `${today.byEntity.student.present + today.byEntity.student.late} présents · ${today.byEntity.student.unmarked} non marqués`,
      rate: today.byEntity.student.rate,
    },
    {
      key: 'staff',
      icon: UsersRound,
      tone: 'blue',
      value: totals.staff,
      label: 'Personnel & enseignants',
      sub: `${today.byEntity.staff.present + today.byEntity.staff.late} présents · ${today.byEntity.staff.unmarked} non marqués`,
      rate: today.byEntity.staff.rate,
    },
    {
      key: 'trainee',
      icon: BookOpenCheck,
      tone: 'violet',
      value: totals.trainees,
      label: 'Participants formation',
      sub: `${today.byEntity.trainee.present + today.byEntity.trainee.late} présents · ${today.byEntity.trainee.unmarked} non marqués`,
      rate: today.byEntity.trainee.rate,
    },
  ];

  return (
    <div className="page">
      <header className="dash-hero">
        <div>
          <span className="eyebrow">Tableau de bord</span>
          <h1>
            {greeting()}, {firstName} <span aria-hidden="true">👋</span>
          </h1>
          <p>
            Voici l’aperçu des présences du <strong>{formatLongDate(data.date)}</strong>.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => load({ silent: true })}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
            Actualiser
          </button>
          <Link to="/presences/eleves" className="btn btn-primary">
            <ClipboardCheck size={17} />
            Saisir les présences
          </Link>
        </div>
      </header>

      <section className="stats-grid" aria-label="Indicateurs clés">
        {byEntity.map((item) => {
          const Icon = item.icon;
          return (
            <article className="stat-card" key={item.key}>
              <div className="stat-top">
                <span className={`stat-icon tone-${item.tone}`}>
                  <Icon size={22} />
                </span>
                <RateChip rate={item.rate} />
              </div>
              <div className="stat-value">{item.value}</div>
              <div className="stat-label">{item.label}</div>
              <div className="stat-sub">{item.sub}</div>
            </article>
          );
        })}

        <article className="stat-card stat-highlight">
          <div className="stat-top">
            <span className="stat-icon tone-emerald">
              <CheckCircle2 size={22} />
            </span>
            <span className={`trend-chip ${deltaClass}`}>
              <DeltaIcon size={13} strokeWidth={2.6} />
              {deltaText}
            </span>
          </div>
          <div className="stat-value">{formatRate(overall.rate)}</div>
          <div className="stat-label">Taux de présence global</div>
          <div className="stat-sub">
            {overall.marked} pointage{overall.marked > 1 ? 's' : ''} sur {overall.total} personne
            {overall.total > 1 ? 's' : ''}
          </div>
        </article>
      </section>

      <section className="dash-grid">
        <article className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Évolution sur 7 jours ouvrés</h2>
              <p className="card-sub">Taux de présence global, toutes entités confondues</p>
            </div>
            <span className="soft-pill">Moyenne {formatRate(averageRate)}</span>
          </div>
          <div className="card-body">
            <TrendChart data={trend} />
            <p className="chart-note">
              <span className="chart-note-dot" />
              Taux calculé sur les personnes pointées (présents et retards inclus).
            </p>
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Répartition du jour</h2>
              <p className="card-sub">Statuts enregistrés aujourd’hui</p>
            </div>
          </div>
          <div className="card-body">
            <div className="donut-layout">
              <DonutChart
                segments={donutSegments}
                total={overall.marked}
                centerValue={overall.marked ? formatRate(overall.rate) : '—'}
                centerLabel="taux du jour"
              />
              <div className="legend">
                {STATUS_ORDER.map((status) => {
                  const meta = STATUS_META[status];
                  const value = overall[status];
                  const share = overall.marked ? Math.round((value / overall.marked) * 100) : 0;
                  return (
                    <div className="legend-row" key={status}>
                      <span className="legend-dot" style={{ background: meta.color }} />
                      <span className="legend-label">{meta.label}</span>
                      <span className="legend-value">{value}</span>
                      <span className="legend-share">{share} %</span>
                    </div>
                  );
                })}
                <div className="legend-divider" />
                <div className="legend-row legend-row-muted">
                  <span className="legend-dot" style={{ background: '#94A3B8' }} />
                  <span className="legend-label">Non marqués</span>
                  <span className="legend-value">{overall.unmarked}</span>
                  <span className="legend-share">
                    {overall.total ? Math.round((overall.unmarked / overall.total) * 100) : 0} %
                  </span>
                </div>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="dash-grid">
        <article className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Présences par classe aujourd’hui</h2>
              <p className="card-sub">
                {classes.length} classe{classes.length > 1 ? 's' : ''} · suivi des élèves
              </p>
            </div>
            <Link to="/classes" className="card-link">
              Gérer les classes
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {classes.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="Aucune classe enregistrée"
                description="Créez des classes pour organiser vos élèves et suivre leurs présences."
              />
            ) : (
              <div className="class-grid">
                {classes.map((item) => {
                  const tone = rateTone(item.marked ? item.rate : null);
                  const width = item.marked ? Math.max(item.rate, 3) : 0;
                  return (
                    <div className="class-item" key={item.id}>
                      <div className="class-item-top">
                        <div className="class-item-name">
                          <strong>{item.name}</strong>
                          <span>{item.total} élève{item.total > 1 ? 's' : ''}</span>
                        </div>
                        <div className="class-item-rate">
                          <span className="class-item-count">
                            {item.attended}/{item.marked} présent{item.attended > 1 ? 's' : ''}
                          </span>
                          <strong>{item.marked ? formatRate(item.rate) : '—'}</strong>
                        </div>
                      </div>
                      <div className="progress" aria-hidden="true">
                        <span className={`progress-fill ${tone}`} style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Formations</h2>
              <p className="card-sub">Suivi des participants</p>
            </div>
            <Link to="/formations" className="card-link">
              Gérer
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body card-body-tight">
            {formations.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Aucune formation"
                description="Ajoutez une formation pour suivre les présences de ses participants."
              />
            ) : (
              <div className="formation-mini-list">
                {formations.slice(0, 5).map((formation) => {
                  const status = FORMATION_STATUS[formation.status] || FORMATION_STATUS.en_cours;
                  return (
                    <Link to="/presences/formations" className="formation-mini" key={formation.id}>
                      <span className="formation-mini-icon">
                        <BookOpen size={17} />
                      </span>
                      <span className="formation-mini-text">
                        <strong>{formation.title}</strong>
                        <span>
                          {formation.total} participant{formation.total > 1 ? 's' : ''}
                          {formation.marked > 0
                            ? ` · ${formation.attended}/${formation.marked} présent${formation.attended > 1 ? 's' : ''}`
                            : ''}
                        </span>
                      </span>
                      <span className={`badge ${status.className}`}>{status.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Activité récente</h2>
            <p className="card-sub">Derniers pointages enregistrés aujourd’hui</p>
          </div>
          <Link to="/presences/eleves" className="card-link">
            Voir les présences
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="card-body card-body-tight">
          {recent.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Aucun pointage pour le moment"
              description="Les présences enregistrées aujourd’hui apparaîtront ici."
              action={
                <Link to="/presences/eleves" className="btn btn-primary btn-sm">
                  Saisir les présences
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table compact recent-table">
                <thead>
                  <tr>
                    <th>Personne</th>
                    <th>Entité</th>
                    <th>Groupe</th>
                    <th>Statut</th>
                    <th>Heure</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((row) => (
                    <tr key={`${row.entityType}-${row.id}`}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={row.entityName} size="sm" />
                          <div>
                            <div className="person-name">{row.entityName}</div>
                            <div className="person-sub mono">{row.matricule}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`entity-tag tag-${row.entityType}`}>
                          {ENTITY_META[row.entityType]?.badge || row.entityType}
                        </span>
                      </td>
                      <td>{row.groupName || '—'}</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="mono">{formatTime(row.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <footer className="dash-foot">
        <span>
          <CalendarDays size={15} />
          Année scolaire {data.academicYear || '—'}
        </span>
        <span>
          <UserCheck size={15} />
          Connecté en tant que {user?.role === 'admin' ? 'administrateur' : 'utilisateur'}
        </span>
      </footer>
    </div>
  );
}
