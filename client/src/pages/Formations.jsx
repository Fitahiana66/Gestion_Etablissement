import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarRange,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { FORMATION_STATUS, formatDateRange } from '../utils/format.js';

const EMPTY_FORM = {
  title: '',
  trainer: '',
  status: 'en_cours',
  startDate: '',
  endDate: '',
  description: '',
};

function FormationModal({ open, formation, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (formation) {
      setForm({
        title: formation.title || '',
        trainer: formation.trainer || '',
        status: formation.status || 'en_cours',
        startDate: formation.startDate ? String(formation.startDate).slice(0, 10) : '',
        endDate: formation.endDate ? String(formation.endDate).slice(0, 10) : '',
        description: formation.description || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, formation]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError('L’intitulé de la formation est obligatoire.');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError('La date de fin doit être postérieure à la date de début.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        trainer: form.trainer.trim() || null,
        status: form.status,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        description: form.description.trim() || null,
      };
      const saved = formation
        ? await api.put(`/formations/${formation.id}`, payload)
        : await api.post('/formations', payload);
      onSaved(saved, !formation);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={formation ? 'Modifier la formation' : 'Nouvelle formation'}
      subtitle={
        formation
          ? `${formation.traineeCount} participant${formation.traineeCount > 1 ? 's' : ''} inscrit${formation.traineeCount > 1 ? 's' : ''}`
          : 'Créez une formation pour y inscrire des participants et suivre leurs présences.'
      }
      onClose={saving ? undefined : onClose}
      size="lg"
      icon={BookOpen}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          <div className="form-grid">
            <Field label="Intitulé de la formation" required className="field-full">
              <input
                className="input"
                value={form.title}
                onChange={set('title')}
                placeholder="Ex. Développement Web Full-Stack"
                maxLength={160}
                autoFocus
              />
            </Field>
            <Field label="Formateur / Responsable">
              <input
                className="input"
                value={form.trainer}
                onChange={set('trainer')}
                placeholder="Ex. M. Tojo Ranaivo"
                maxLength={120}
              />
            </Field>
            <Field label="Statut">
              <select className="input" value={form.status} onChange={set('status')}>
                <option value="en_cours">En cours</option>
                <option value="a_venir">À venir</option>
                <option value="terminee">Terminée</option>
              </select>
            </Field>
            <Field label="Date de début">
              <input
                className="input"
                type="date"
                value={form.startDate}
                onChange={set('startDate')}
              />
            </Field>
            <Field label="Date de fin">
              <input
                className="input"
                type="date"
                value={form.endDate}
                onChange={set('endDate')}
                min={form.startDate || undefined}
              />
            </Field>
            <Field label="Description" className="field-full">
              <textarea
                className="input textarea"
                value={form.description}
                onChange={set('description')}
                placeholder="Objectifs, contenu ou remarques sur la formation…"
                maxLength={2000}
                rows={3}
              />
            </Field>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Loader2 size={17} className="spin" />}
            {formation ? 'Enregistrer les modifications' : 'Créer la formation'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Formations() {
  const { isAdmin } = useAuth();
  const { refreshMeta } = useMeta();
  const toast = useToast();
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/formations');
      setFormations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = async (saved, created) => {
    toast.success(
      created ? `La formation « ${saved.title} » a été créée.` : `La formation « ${saved.title} » a été mise à jour.`
    );
    setModal({ open: false, editing: null });
    await Promise.all([load({ silent: true }), refreshMeta()]);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/formations/${deleting.id}`);
      toast.success(`La formation « ${deleting.title} » a été supprimée.`);
      setDeleting(null);
      await Promise.all([load({ silent: true }), refreshMeta()]);
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const countByStatus = (status) => formations.filter((f) => f.status === status).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gestion · Référentiel"
        title="Formations"
        description="Pilotez les formations de l’établissement et retrouvez les participants rattachés à chacune."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModal({ open: true, editing: null })}
            >
              <Plus size={18} />
              Nouvelle formation
            </button>
          ) : null
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          <Info size={17} />
          <span>Mode consultation : seuls les administrateurs peuvent modifier les formations.</span>
        </div>
      )}

      {loading ? (
        <div className="entity-grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="entity-card" key={i}>
              <div className="skeleton" style={{ width: 46, height: 46, borderRadius: 14 }} />
              <div className="skeleton" style={{ width: '70%', height: 20 }} />
              <div className="skeleton" style={{ width: '45%', height: 12 }} />
              <div className="skeleton" style={{ width: '100%', height: 38 }} />
              <div className="skeleton" style={{ width: '100%', height: 44, marginTop: 6 }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger les formations"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={() => load()}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        </div>
      ) : formations.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title="Aucune formation pour le moment"
            description="Créez votre première formation pour inscrire des participants et suivre leurs présences."
            action={
              isAdmin ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setModal({ open: true, editing: null })}
                >
                  <Plus size={17} />
                  Créer une formation
                </button>
              ) : null
            }
          />
        </div>
      ) : (
        <>
          <div className="summary-line">
            <span className="soft-pill">
              <BookOpen size={14} />
              {formations.length} formation{formations.length > 1 ? 's' : ''}
            </span>
            <span className="soft-pill">
              <span className="pill-dot dot-teal" />
              {countByStatus('en_cours')} en cours
            </span>
            <span className="soft-pill">
              <span className="pill-dot dot-amber" />
              {countByStatus('a_venir')} à venir
            </span>
            <span className="soft-pill">
              <span className="pill-dot dot-slate" />
              {countByStatus('terminee')} terminée{countByStatus('terminee') > 1 ? 's' : ''}
            </span>
          </div>

          <div className="entity-grid">
            {formations.map((formation) => {
              const status = FORMATION_STATUS[formation.status] || FORMATION_STATUS.en_cours;
              return (
                <article className="entity-card" key={formation.id}>
                  <div className="entity-card-top">
                    <span className="entity-icon">
                      <BookOpen size={22} />
                    </span>
                    <span className={`badge ${status.className}`}>{status.label}</span>
                  </div>
                  <div>
                    <h2 className="entity-title">{formation.title}</h2>
                    <p className="entity-sub">
                      <UserRound size={13} aria-hidden="true" /> {formation.trainer || 'Formateur non défini'}
                    </p>
                  </div>
                  <p className="formation-desc">
                    {formation.description || 'Aucune description renseignée pour cette formation.'}
                  </p>
                  <div className="entity-meta">
                    <span>
                      <CalendarRange size={14} aria-hidden="true" />
                      {formatDateRange(formation.startDate, formation.endDate)}
                    </span>
                    <span>
                      <UsersRound size={14} aria-hidden="true" />
                      {formation.traineeCount} participant{formation.traineeCount > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="entity-card-foot">
                    {isAdmin ? (
                      <div className="card-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setModal({ open: true, editing: formation })}
                          title="Modifier"
                          aria-label={`Modifier ${formation.title}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => setDeleting(formation)}
                          title="Supprimer"
                          aria-label={`Supprimer ${formation.title}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <span className="entity-kicker">Suivi des présences</span>
                    )}
                    <Link to="/presences/formations" className="card-link">
                      Présences
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <FormationModal
        open={modal.open}
        formation={modal.editing}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer la formation"
        message={
          deleting
            ? `Supprimer la formation « ${deleting.title} » ? Cette action est impossible si des participants y sont encore inscrits : supprimez-les ou réaffectez-les d’abord.`
            : ''
        }
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </div>
  );
}
