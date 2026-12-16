import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Paginator from '../components/Paginator.jsx';
import RatePill from '../components/RatePill.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePagination } from '../utils/usePagination.js';
import { fullName } from '../utils/format.js';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  gender: 'M',
  formationId: '',
  matricule: '',
  company: '',
  email: '',
  phone: '',
};

function TraineeModal({ open, trainee, formations, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (trainee) {
      setForm({
        firstName: trainee.firstName || '',
        lastName: trainee.lastName || '',
        gender: trainee.gender || 'M',
        formationId: trainee.formationId ? String(trainee.formationId) : '',
        matricule: trainee.matricule || '',
        company: trainee.company || '',
        email: trainee.email || '',
        phone: trainee.phone || '',
      });
    } else {
      setForm({ ...EMPTY_FORM, formationId: formations[0] ? String(formations[0].id) : '' });
    }
  }, [open, trainee, formations]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Le prénom et le nom sont obligatoires.');
      return;
    }
    if (!form.formationId) {
      setError('Veuillez sélectionner une formation.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender,
        formationId: Number(form.formationId),
        matricule: form.matricule.trim() || undefined,
        company: form.company.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
      };
      const saved = trainee
        ? await api.put(`/trainees/${trainee.id}`, payload)
        : await api.post('/trainees', payload);
      onSaved(saved, !trainee);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={trainee ? 'Modifier le participant' : 'Nouveau participant'}
      subtitle={
        trainee
          ? `${trainee.matricule} · ${trainee.formationTitle}`
          : 'Inscrivez un participant à une formation existante.'
      }
      onClose={saving ? undefined : onClose}
      size="lg"
      icon={BookOpenCheck}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          {formations.length === 0 && (
            <div className="info-banner">
              <Info size={17} />
              <span>
                Aucune formation n’est disponible. Créez d’abord une formation depuis la page
                « Formations ».
              </span>
            </div>
          )}
          <div className="form-grid">
            <Field label="Prénom" required>
              <input
                className="input"
                value={form.firstName}
                onChange={set('firstName')}
                placeholder="Ex. Mialy"
                maxLength={80}
                autoFocus
              />
            </Field>
            <Field label="Nom" required>
              <input
                className="input"
                value={form.lastName}
                onChange={set('lastName')}
                placeholder="Ex. Rakotondrafara"
                maxLength={80}
              />
            </Field>
            <Field label="Sexe">
              <select className="input" value={form.gender} onChange={set('gender')}>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </Field>
            <Field label="Matricule" hint="Laissez vide pour générer automatiquement (PAR-…).">
              <input
                className="input"
                value={form.matricule}
                onChange={set('matricule')}
                placeholder="Auto"
                maxLength={40}
              />
            </Field>
            <Field label="Formation" required className="field-full">
              <select className="input" value={form.formationId} onChange={set('formationId')}>
                <option value="">Sélectionner une formation</option>
                {formations.map((formation) => (
                  <option key={formation.id} value={formation.id}>
                    {formation.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Entreprise / Organisme" className="field-full">
              <input
                className="input"
                value={form.company}
                onChange={set('company')}
                placeholder="Ex. Telma"
                maxLength={140}
              />
            </Field>
            <Field label="Adresse e-mail">
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="prenom.nom@exemple.mg"
                maxLength={160}
              />
            </Field>
            <Field label="Téléphone">
              <input
                className="input"
                value={form.phone}
                onChange={set('phone')}
                placeholder="034 00 000 00"
                maxLength={40}
              />
            </Field>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Annuler
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || formations.length === 0}
          >
            {saving && <Loader2 size={17} className="spin" />}
            {trainee ? 'Enregistrer les modifications' : 'Ajouter le participant'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Trainees() {
  const { isAdmin } = useAuth();
  const { meta, refreshMeta } = useMeta();
  const toast = useToast();
  const [trainees, setTrainees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formationFilter, setFormationFilter] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/trainees');
      setTrainees(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return trainees.filter((person) => {
      if (formationFilter && String(person.formationId) !== String(formationFilter)) return false;
      if (!query) return true;
      return `${person.firstName} ${person.lastName} ${person.matricule} ${person.formationTitle} ${person.company || ''} ${person.email || ''} ${person.phone || ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [trainees, search, formationFilter]);

  const { page, setPage, pageCount, paged, total } = usePagination(filtered, 8);
  const hasFilters = Boolean(search.trim() || formationFilter);

  const handleSaved = async (saved, created) => {
    toast.success(
      created
        ? `${fullName(saved)} a été inscrit(e) à la formation.`
        : `Les informations de ${fullName(saved)} ont été mises à jour.`
    );
    setModal({ open: false, editing: null });
    await Promise.all([load({ silent: true }), refreshMeta()]);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/trainees/${deleting.id}`);
      toast.success(`${fullName(deleting)} a été supprimé(e) des participants.`);
      setDeleting(null);
      await Promise.all([load({ silent: true }), refreshMeta()]);
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setFormationFilter('');
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gestion"
        title="Participants aux formations"
        description="Gérez les participants inscrits aux formations et leur entreprise ou organisme d’origine."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModal({ open: true, editing: null })}
            >
              <Plus size={18} />
              Nouveau participant
            </button>
          ) : null
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          <Info size={17} />
          <span>
            Mode consultation : seuls les administrateurs peuvent modifier les participants. Vous
            pouvez saisir leurs présences depuis l’onglet « Présences ».
          </span>
        </div>
      )}

      <div className="card toolbar">
        <div className="input-icon toolbar-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Rechercher un participant, une formation, une entreprise…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Rechercher un participant"
          />
        </div>
        <select
          className="input filter-select"
          value={formationFilter}
          onChange={(event) => setFormationFilter(event.target.value)}
          aria-label="Filtrer par formation"
        >
          <option value="">Toutes les formations</option>
          {meta.formations.map((formation) => (
            <option key={formation.id} value={formation.id}>
              {formation.title}
            </option>
          ))}
        </select>
        <span className="toolbar-count">
          {filtered.length} participant{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="card table-card">
        {loading ? (
          <TableSkeleton rows={6} columns={isAdmin ? 7 : 6} />
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger les participants"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={() => load()}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={hasFilters ? Search : BookOpenCheck}
            title={hasFilters ? 'Aucun résultat' : 'Aucun participant inscrit'}
            description={
              hasFilters
                ? 'Aucun participant ne correspond à votre recherche ou à la formation sélectionnée.'
                : 'Inscrivez votre premier participant à une formation pour suivre ses présences.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  <RotateCcw size={16} />
                  Réinitialiser les filtres
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setModal({ open: true, editing: null })}
                >
                  <Plus size={17} />
                  Ajouter un participant
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table participants-table">
                <colgroup>
                  <col className="col-participant" />
                  <col className="col-matricule" />
                  <col className="col-formation" />
                  <col className="col-company" />
                  <col className="col-phone" />
                  <col className="col-rate" />
                  {isAdmin && <col className="col-actions" />}
                </colgroup>
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Matricule</th>
                    <th>Formation</th>
                    <th>Entreprise / Organisme</th>
                    <th>Téléphone</th>
                    <th>Présence 30&nbsp;j</th>
                    {isAdmin && <th className="th-actions">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((person) => (
                    <tr key={person.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar person={person} />
                          <div>
                            <div className="person-name">{fullName(person)}</div>
                            <div className="person-sub">{person.email || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mono">{person.matricule}</span>
                      </td>
                      <td>
                        <span className="group-pill group-pill-long">{person.formationTitle}</span>
                      </td>
                      <td>{person.company || <span className="muted">—</span>}</td>
                      <td>{person.phone || <span className="muted">—</span>}</td>
                      <td>
                        <RatePill rate={person.attendanceRate} />
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => setModal({ open: true, editing: person })}
                              title="Modifier"
                              aria-label={`Modifier ${fullName(person)}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => setDeleting(person)}
                              title="Supprimer"
                              aria-label={`Supprimer ${fullName(person)}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paginator
              page={page}
              pageCount={pageCount}
              onChange={setPage}
              total={total}
              perPage={8}
              label="participants"
            />
          </>
        )}
      </div>

      <TraineeModal
        open={modal.open}
        trainee={modal.editing}
        formations={meta.formations}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer le participant"
        message={
          deleting
            ? `Supprimer définitivement ${fullName(deleting)} (${deleting.matricule}) ? Toutes ses présences enregistrées seront également supprimées. Cette action est irréversible.`
            : ''
        }
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </div>
  );
}
