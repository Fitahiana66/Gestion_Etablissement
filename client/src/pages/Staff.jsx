import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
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
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Paginator from '../components/Paginator.jsx';
import RatePill from '../components/RatePill.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePagination } from '../utils/usePagination.js';
import { fullName, todayISO } from '../utils/format.js';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  gender: 'M',
  roleTitle: '',
  department: '',
  matricule: '',
  email: '',
  phone: '',
  hireDate: '',
};

function StaffModal({ open, member, roles, departments, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (member) {
      setForm({
        firstName: member.firstName || '',
        lastName: member.lastName || '',
        gender: member.gender || 'M',
        roleTitle: member.roleTitle || '',
        department: member.department || '',
        matricule: member.matricule || '',
        email: member.email || '',
        phone: member.phone || '',
        hireDate: member.hireDate ? String(member.hireDate).slice(0, 10) : '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, member]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Le prénom et le nom sont obligatoires.');
      return;
    }
    if (!form.roleTitle.trim()) {
      setError('La fonction est obligatoire.');
      return;
    }
    if (!form.department.trim()) {
      setError('Le département est obligatoire.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender,
        roleTitle: form.roleTitle.trim(),
        department: form.department.trim(),
        matricule: form.matricule.trim() || undefined,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        hireDate: form.hireDate || null,
      };
      const saved = member
        ? await api.put(`/staff/${member.id}`, payload)
        : await api.post('/staff', payload);
      onSaved(saved, !member);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={member ? 'Modifier le membre du personnel' : 'Nouveau membre du personnel'}
      subtitle={
        member
          ? `${member.matricule} · ${member.roleTitle}`
          : 'Ajoutez un enseignant ou un membre de l’équipe administrative.'
      }
      onClose={saving ? undefined : onClose}
      size="lg"
      icon={UsersRound}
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
            <Field label="Prénom" required>
              <input
                className="input"
                value={form.firstName}
                onChange={set('firstName')}
                placeholder="Ex. Hanitra"
                maxLength={80}
                autoFocus
              />
            </Field>
            <Field label="Nom" required>
              <input
                className="input"
                value={form.lastName}
                onChange={set('lastName')}
                placeholder="Ex. Rasoanaivo"
                maxLength={80}
              />
            </Field>
            <Field label="Sexe">
              <select className="input" value={form.gender} onChange={set('gender')}>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </Field>
            <Field label="Matricule" hint="Laissez vide pour générer automatiquement (PRS-…).">
              <input
                className="input"
                value={form.matricule}
                onChange={set('matricule')}
                placeholder="Auto"
                maxLength={40}
              />
            </Field>
            <Field label="Fonction" required>
              <input
                className="input"
                list="staff-roles-list"
                value={form.roleTitle}
                onChange={set('roleTitle')}
                placeholder="Ex. Enseignante"
                maxLength={100}
              />
              <datalist id="staff-roles-list">
                {roles.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </Field>
            <Field label="Département" required>
              <input
                className="input"
                list="staff-departments-list"
                value={form.department}
                onChange={set('department')}
                placeholder="Ex. Pédagogie"
                maxLength={100}
              />
              <datalist id="staff-departments-list">
                {departments.map((department) => (
                  <option key={department} value={department} />
                ))}
              </datalist>
            </Field>
            <Field label="Adresse e-mail">
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="prenom.nom@emit.mg"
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
            <Field label="Date d’embauche" className="field-full">
              <input
                className="input"
                type="date"
                value={form.hireDate}
                onChange={set('hireDate')}
                max={todayISO()}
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
            {member ? 'Enregistrer les modifications' : 'Ajouter le membre'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Staff() {
  const { isAdmin } = useAuth();
  const { meta, refreshMeta } = useMeta();
  const toast = useToast();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/staff');
      setStaff(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const departmentOptions = useMemo(() => {
    const set = new Set([...meta.departments, ...staff.map((item) => item.department).filter(Boolean)]);
    return [...set].sort((a, b) => a.localeCompare(b, 'fr'));
  }, [meta.departments, staff]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((member) => {
      if (departmentFilter && member.department !== departmentFilter) return false;
      if (!query) return true;
      return `${member.firstName} ${member.lastName} ${member.matricule} ${member.roleTitle} ${member.department} ${member.email || ''} ${member.phone || ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [staff, search, departmentFilter]);

  const { page, setPage, pageCount, paged, total } = usePagination(filtered, 8);
  const hasFilters = Boolean(search.trim() || departmentFilter);

  const handleSaved = async (saved, created) => {
    toast.success(
      created
        ? `${fullName(saved)} a été ajouté(e) à l’équipe.`
        : `Les informations de ${fullName(saved)} ont été mises à jour.`
    );
    setModal({ open: false, editing: null });
    await Promise.all([load({ silent: true }), refreshMeta()]);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/staff/${deleting.id}`);
      toast.success(`${fullName(deleting)} a été supprimé(e) du personnel.`);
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
    setDepartmentFilter('');
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gestion"
        title="Personnel & enseignants"
        description="Gérez les enseignants et le personnel administratif : fonction, département et coordonnées."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModal({ open: true, editing: null })}
            >
              <Plus size={18} />
              Nouveau membre
            </button>
          ) : null
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          <Info size={17} />
          <span>
            Mode consultation : seuls les administrateurs peuvent modifier le personnel. Vous pouvez
            saisir les présences depuis l’onglet « Présences ».
          </span>
        </div>
      )}

      <div className="card toolbar">
        <div className="input-icon toolbar-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Rechercher un nom, une fonction, un département…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Rechercher un membre du personnel"
          />
        </div>
        <select
          className="input filter-select"
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
          aria-label="Filtrer par département"
        >
          <option value="">Tous les départements</option>
          {departmentOptions.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>
        <span className="toolbar-count">
          {filtered.length} personne{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="card table-card">
        {loading ? (
          <TableSkeleton rows={6} columns={isAdmin ? 7 : 6} />
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger le personnel"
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
            icon={hasFilters ? Search : UserRound}
            title={hasFilters ? 'Aucun résultat' : 'Aucun membre du personnel'}
            description={
              hasFilters
                ? 'Aucune personne ne correspond à votre recherche ou au département sélectionné.'
                : 'Ajoutez les enseignants et le personnel de l’établissement pour suivre leurs présences.'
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
                  Ajouter un membre
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Membre</th>
                    <th>Matricule</th>
                    <th>Fonction</th>
                    <th>Département</th>
                    <th>Téléphone</th>
                    <th>Présence 30 j</th>
                    {isAdmin && <th className="th-actions">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar person={member} />
                          <div>
                            <div className="person-name">{fullName(member)}</div>
                            <div className="person-sub">{member.email || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mono">{member.matricule}</span>
                      </td>
                      <td>
                        <span className="cell-main">{member.roleTitle}</span>
                      </td>
                      <td>
                        <span className="group-pill">{member.department}</span>
                      </td>
                      <td>{member.phone || <span className="muted">—</span>}</td>
                      <td>
                        <RatePill rate={member.attendanceRate} />
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => setModal({ open: true, editing: member })}
                              title="Modifier"
                              aria-label={`Modifier ${fullName(member)}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => setDeleting(member)}
                              title="Supprimer"
                              aria-label={`Supprimer ${fullName(member)}`}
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
              label="personnes"
            />
          </>
        )}
      </div>

      <StaffModal
        open={modal.open}
        member={modal.editing}
        roles={meta.staffRoles}
        departments={departmentOptions}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer le membre"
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
