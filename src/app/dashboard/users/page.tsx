'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Topbar } from '@/components/layout/Topbar';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAppScope } from '@/context/ScopeContext';
import { useAppMode } from '@/context/ModeContext';
import { useToast } from '@/context/ToastContext';
import { CompanyScope, RBACMember } from '@/types';
import { ALL_AVAILABLE_PERMISSIONS } from '@/lib/mocks/rbacUsers';
import { MemberService } from '@/lib/modules/members/member.service';
import { CompanyService } from '@/lib/modules/companies/company.service';
import { DocumentService } from '@/lib/modules/documents/document.service';
import { RBACActionMenu } from '@/components/shared/RBACActionMenu';
import {
  DataTableRow,
  DataTableActionMenu,
  RowAction,
  useDataTableInteractions,
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableExport,
  FilterConfig,
} from '@/components/shared/data-table';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Select, SearchableSelect } from '@/components/ui/Select';
import {
  SearchIcon,
  XIcon,
  PlusIcon,
  ArrowUpDownIcon,
  MoreHorizontalIcon,
  BuildingIcon,
  UsersIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
} from '@/components/ui/icons';

type ActiveUsersTab = 'members' | 'companies';

const ROLE_OPTIONS = [
  { value: 'custom_member', label: 'Anggota Operasional (Custom)', badge: 'Staff' },
  { value: 'document_reviewer', label: 'Document Specialist (HITL)', badge: 'HITL' },
  { value: 'finance_supervisor', label: 'Finance & Tax Supervisor', badge: 'Approval' },
  { value: 'auditor', label: 'Compliance Auditor', badge: 'Audit' },
  { value: 'super_admin', label: 'Super Admin Perusahaan', badge: 'Admin' },
  { value: 'developer', label: 'Developer (All Companies)', badge: 'Global' },
];

function UsersManagementInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'companies' ? 'companies' : 'members';

  const {
    activeCompanyId,
    activeCompany,
    setActiveCompanyId,
    allowedCompanies,
    canChangeCompany,
    allowedDepartments,
    canChangeDepartment,
    activeDepartment,
    refreshCompanies,
  } = useAppScope();
  const { isDemo } = useAppMode();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<ActiveUsersTab>(initialTab);
  const [users, setUsers] = useState<RBACMember[]>([]);
  const [companyList, setCompanyList] = useState<CompanyScope[]>([]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'companies' || paramTab === 'members') {
      const timer = setTimeout(() => setActiveTab(paramTab), 0);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUsers(MemberService.getMembers(activeCompanyId));
      setCompanyList(allowedCompanies);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeCompanyId, allowedCompanies]);

  // Members Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('Semua');
  const [selectedRole, setSelectedRole] = useState('Semua');
  const [selectedStatus, setSelectedStatus] = useState('Semua');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // Modal Permission Search & Category Filter state
  const [modalPermSearch, setModalPermSearch] = useState('');
  const [modalPermCategory, setModalPermCategory] = useState('Semua');

  // Sorting & Pagination state
  const [sortColumn, setSortColumn] = useState<'name' | 'department' | 'roleTitle' | 'status' | null>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Member Modal states
  const [viewUser, setViewUser] = useState<RBACMember | null>(null);
  const [editUser, setEditUser] = useState<RBACMember | null>(null);
  const [deleteUser, setDeleteUser] = useState<RBACMember | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Inline Quick Create Company inside Member Modal
  const [showInlineCreateCompany, setShowInlineCreateCompany] = useState(false);
  const [inlineCompName, setInlineCompName] = useState('');
  const [inlineCompCode, setInlineCompCode] = useState('');
  const [inlineCompTaxId, setInlineCompTaxId] = useState('');

  // Company CRUD Tab states
  const [companySearchQuery, setCompanySearchQuery] = useState('');
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyScope | null>(null);
  const [deleteCompanyTarget, setDeleteCompanyTarget] = useState<CompanyScope | null>(null);
  const [companyFormData, setCompanyFormData] = useState({
    name: '',
    code: '',
    taxId: '',
    address: '',
  });
  const [companyFormErrors, setCompanyFormErrors] = useState<{ [key: string]: string }>({});

  const {
    activeMenu,
    closeMenu,
    openDropdownMenu,
    handleButtonMouseEnter,
    handleButtonMouseLeave,
    cancelScheduledClose,
    scheduleCloseMenu,
    openContextMenu,
  } = useDataTableInteractions<RBACMember>();

  const [viewCompany, setViewCompany] = useState<CompanyScope | null>(null);
  const {
    activeMenu: companyMenu,
    closeMenu: closeCompanyMenu,
    openDropdownMenu: openCompanyDropdownMenu,
    handleButtonMouseEnter: handleCompanyButtonMouseEnter,
    handleButtonMouseLeave: handleCompanyButtonMouseLeave,
    cancelScheduledClose: cancelCompanyScheduledClose,
    scheduleCloseMenu: scheduleCompanyCloseMenu,
    openContextMenu: openCompanyContextMenu,
  } = useDataTableInteractions<CompanyScope>();

  // Member Form state (with companyId & role attached directly to user)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    companyId: '',
    department: '',
    role: 'custom_member',
    roleTitle: '',
    status: 'Aktif' as 'Aktif' | 'Nonaktif',
    permissions: [] as string[],
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [hoveredPermId, setHoveredPermId] = useState<string | null>(null);

  useEffect(() => {
    if (!viewUser) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewUser(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewUser]);

  const companyMap = useMemo(() => {
    const map = new Map<string, CompanyScope>();
    companyList.forEach((c) => map.set(c.id, c));
    return map;
  }, [companyList]);

  const uniqueDepartments = useMemo(() => {
    const depts = new Set<string>();
    users.forEach((u) => depts.add(u.department));
    return Array.from(depts);
  }, [users]);

  const uniqueRoles = useMemo(() => {
    const roles = new Set<string>();
    users.forEach((u) => roles.add(u.roleTitle));
    return Array.from(roles);
  }, [users]);

  const permMap = useMemo(() => {
    const map = new Map<string, string>();
    ALL_AVAILABLE_PERMISSIONS.forEach((p) => map.set(p.key, p.label));
    return map;
  }, []);

  const permissionCategories = useMemo(() => {
    const cats = new Set<string>();
    ALL_AVAILABLE_PERMISSIONS.forEach((p) => cats.add(p.category));
    return ['Semua', ...Array.from(cats)];
  }, []);

  const filteredModalPermissions = useMemo(() => {
    const q = modalPermSearch.trim().toLowerCase();
    return ALL_AVAILABLE_PERMISSIONS.filter((p) => {
      if (modalPermCategory !== 'Semua' && p.category !== modalPermCategory) return false;
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [modalPermSearch, modalPermCategory]);

  const modalCompanyDepartments = useMemo(() => {
    const targetCompId =
      formData.companyId || (activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId);
    return CompanyService.getDepartments(targetCompId);
  }, [formData.companyId, activeCompanyId, allowedCompanies]);

  // Filter & Search Logic (Members)
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // 0. Strict Scope Isolation: 'all' permitted only for developer
      if (activeCompanyId !== 'all' && user.companyId !== activeCompanyId) return false;
      if (activeDepartment && activeDepartment.id !== 'all') {
        if (user.department.toLowerCase() !== activeDepartment.name.toLowerCase()) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const comp = companyMap.get(user.companyId || '');
        const matchesName = user.name.toLowerCase().includes(q);
        const matchesEmail = user.email.toLowerCase().includes(q);
        const matchesDept = user.department.toLowerCase().includes(q);
        const matchesRole = user.roleTitle.toLowerCase().includes(q) || user.role.toLowerCase().includes(q);
        const matchesComp =
          Boolean(comp?.name.toLowerCase().includes(q)) || Boolean(comp?.code.toLowerCase().includes(q));
        if (!matchesName && !matchesEmail && !matchesDept && !matchesRole && !matchesComp) {
          return false;
        }
      }

      if (selectedDept !== 'Semua' && user.department !== selectedDept) {
        return false;
      }

      if (selectedRole !== 'Semua' && user.roleTitle !== selectedRole) {
        return false;
      }

      if (selectedStatus !== 'Semua' && user.status !== selectedStatus) {
        return false;
      }

      if (selectedPermissions.length > 0) {
        const hasPermissions = selectedPermissions.every((permKey) => user.permissions.includes(permKey));
        if (!hasPermissions) return false;
      }

      return true;
    });
  }, [
    users,
    searchQuery,
    selectedDept,
    selectedRole,
    selectedStatus,
    selectedPermissions,
    activeCompanyId,
    activeDepartment,
    companyMap,
  ]);

  const sortedUsers = useMemo(() => {
    if (!sortColumn) return filteredUsers;
    const sorted = [...filteredUsers].sort((a, b) => {
      const valA = (a[sortColumn] || '').toString().toLowerCase();
      const valB = (b[sortColumn] || '').toString().toLowerCase();
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredUsers, sortColumn, sortDirection]);

  const totalItems = sortedUsers.length;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedUsers.slice(start, start + pageSize);
  }, [sortedUsers, currentPage, pageSize]);

  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 0);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedDept, selectedRole, selectedStatus, selectedPermissions, activeCompanyId, activeDepartment, pageSize]);

  const handleSort = (column: 'name' | 'department' | 'roleTitle' | 'status') => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDept('Semua');
    setSelectedRole('Semua');
    setSelectedStatus('Semua');
    setSelectedPermissions([]);
    if (canChangeCompany) setActiveCompanyId('all');
    setCurrentPage(1);
    toast.info('Filter berhasil direset ke pengaturan awal.', { title: 'Filter Direset' });
  };

  const isFilterActive =
    Boolean(searchQuery.trim()) ||
    selectedDept !== 'Semua' ||
    selectedRole !== 'Semua' ||
    selectedStatus !== 'Semua' ||
    selectedPermissions.length > 0 ||
    (canChangeCompany && activeCompanyId !== 'all');

  // ==================== MEMBER CRUD HANDLERS ====================
  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.name.trim()) errors.name = 'Nama lengkap wajib diisi';
    if (!formData.email.trim()) {
      errors.email = 'Alamat email wajib diisi';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Format email tidak valid (contoh: nama@perusahaan.co.id)';
    }
    if (!formData.companyId) errors.companyId = 'Perusahaan wajib dipilih';
    if (!formData.department.trim()) errors.department = 'Departemen wajib dipilih / diisi';
    if (!formData.roleTitle.trim()) errors.roleTitle = 'Peran sistem wajib diisi';
    if (formData.permissions.length === 0) errors.permissions = 'Pilih minimal 1 hak akses';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const openAddModal = () => {
    const defaultCompId =
      activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId;
    const defaultDepts = CompanyService.getDepartments(defaultCompId);
    setFormData({
      name: '',
      email: '',
      companyId: defaultCompId,
      department: defaultDepts[0]?.name || uniqueDepartments[0] || 'Enterprise IT & Security',
      role: 'custom_member',
      roleTitle: uniqueRoles[0] || 'Finance & Tax Supervisor',
      status: 'Aktif',
      permissions: ['view_dashboard'],
    });
    setFormErrors({});
    setShowInlineCreateCompany(false);
    setInlineCompName('');
    setInlineCompCode('');
    setInlineCompTaxId('');
    setModalPermSearch('');
    setModalPermCategory('Semua');
    setIsAddOpen(true);
  };

  const openEditModal = (user: RBACMember) => {
    setEditUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      companyId:
        user.companyId ||
        (activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId),
      department: user.department,
      role: user.role || 'custom_member',
      roleTitle: user.roleTitle,
      status: user.status,
      permissions: [...user.permissions],
    });
    setFormErrors({});
    setShowInlineCreateCompany(false);
    setModalPermSearch('');
    setModalPermCategory('Semua');
  };

  const handleQuickCreateCompanyForUser = () => {
    const res = CompanyService.createCompany({
      name: inlineCompName,
      code: inlineCompCode,
      taxId: inlineCompTaxId,
    });
    if (!res.success || !res.company) {
      toast.error(res.error || 'Gagal menambahkan perusahaan baru.', {
        title: 'Validasi Company Gagal',
      });
      return;
    }

    refreshCompanies();
    const newDepts = CompanyService.getDepartments(res.company.id);
    setFormData((prev) => ({
      ...prev,
      companyId: res.company!.id,
      department: newDepts[0]?.name || prev.department,
    }));
    setInlineCompName('');
    setInlineCompCode('');
    setInlineCompTaxId('');
    setShowInlineCreateCompany(false);
    toast.success(`Perusahaan "${res.company.name}" dibuat dan langsung ditugaskan ke user.`, {
      title: 'Company Baru Dibuat',
    });
  };

  const handleRolePresetChange = (nextRole: string) => {
    if (nextRole === 'developer') {
      setFormData((prev) => ({
        ...prev,
        role: 'developer',
        roleTitle: 'Platform Multi-Company Developer',
        permissions: Array.from(
          new Set([
            ...prev.permissions,
            'all',
            'admin',
            'manage_companies',
            'manage_users',
            'system_config',
            'view_all_documents',
          ])
        ),
      }));
      return;
    }
    const presetLabel = ROLE_OPTIONS.find((r) => r.value === nextRole)?.label;
    setFormData((prev) => ({
      ...prev,
      role: nextRole,
      roleTitle: prev.roleTitle || presetLabel || prev.roleTitle,
    }));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Harap lengkapi seluruh kolom wajib dengan format yang benar.', {
        title: 'Validasi Anggota Gagal',
      });
      return;
    }

    const assignedCompanyId = canChangeCompany
      ? formData.companyId
      : activeCompanyId === 'all'
      ? allowedCompanies[0]?.id || 'comp-01'
      : activeCompanyId;

    const res = MemberService.createMember({
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      department: formData.department.trim(),
      companyId: assignedCompanyId,
      role: formData.role || 'custom_member',
      roleTitle: formData.roleTitle.trim(),
      status: formData.status,
      permissions: formData.permissions,
    });

    if (!res.success) {
      toast.error(res.error || 'Gagal menambahkan anggota.', { title: 'Gagal Menambahkan Anggota' });
      return;
    }

    setUsers(MemberService.getMembers(activeCompanyId));
    setIsAddOpen(false);
    const assignedCompObj = CompanyService.getCompanyById(assignedCompanyId);
    toast.success(
      `Anggota "${formData.name.trim()}" berhasil ditambahkan ke ${assignedCompObj?.code || assignedCompanyId}!`,
      { title: 'Anggota Ditambahkan' }
    );
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    if (!validateForm()) {
      toast.error('Harap periksa kembali kolom wajib yang belum valid.', {
        title: 'Validasi Perubahan Gagal',
      });
      return;
    }

    const res = MemberService.updateMember(
      editUser.id,
      {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        companyId: canChangeCompany ? formData.companyId : editUser.companyId,
        department: formData.department.trim(),
        role: formData.role || editUser.role,
        roleTitle: formData.roleTitle.trim(),
        status: formData.status,
        permissions: formData.permissions,
      },
      undefined,
      activeCompanyId
    );

    if (!res.success) {
      toast.error(res.error || 'Gagal memperbarui data.', { title: 'Pembaruan Gagal' });
      return;
    }

    setUsers(MemberService.getMembers(activeCompanyId));
    setEditUser(null);
    toast.success(`Data anggota "${formData.name.trim()}" berhasil diperbarui!`, {
      title: 'Perubahan Disimpan',
    });
  };

  const handleDeleteConfirm = () => {
    if (!deleteUser) return;
    const res = MemberService.deleteMember(deleteUser.id, undefined, activeCompanyId);
    if (!res.success) {
      toast.error(res.error || 'Gagal menghapus anggota.', { title: 'Penghapusan Gagal' });
      return;
    }
    setUsers(MemberService.getMembers(activeCompanyId));
    toast.success(`Anggota "${deleteUser.name}" berhasil dihapus dari sistem!`, {
      title: 'Anggota Dihapus',
    });
    setDeleteUser(null);
  };

  const handleToggleStatus = (targetUser: RBACMember) => {
    const res = MemberService.toggleStatus(targetUser.id, undefined, activeCompanyId);
    if (!res.success) {
      toast.error(res.error || 'Gagal mengubah status.', { title: 'Perubahan Status Gagal' });
      return;
    }
    setUsers(MemberService.getMembers(activeCompanyId));
    const nextStatus = targetUser.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    toast.success(`Status "${targetUser.name}" berhasil diubah menjadi ${nextStatus}!`, {
      title: 'Status Diperbarui',
    });
  };

  // ==================== COMPANY CRUD HANDLERS (TAB 2) ====================
  const canCreateOrDeleteCompany = canChangeCompany || isDemo;

  const companyMetrics = useMemo(() => {
    const memberCounts = new Map<string, number>();
    const docCounts = new Map<string, number>();
    const _syncCount = companyList.length + users.length;
    const scopedMembers = MemberService.getMembers(canChangeCompany ? 'all' : activeCompanyId);
    const scopedDocs = DocumentService.getDocuments(canChangeCompany ? 'all' : activeCompanyId);

    if (_syncCount >= 0) {
      scopedMembers.forEach((m) => {
        const cId = m.companyId || 'comp-01';
        memberCounts.set(cId, (memberCounts.get(cId) || 0) + 1);
      });
      scopedDocs.forEach((d) => {
        const cId = d.companyId || 'comp-01';
        docCounts.set(cId, (docCounts.get(cId) || 0) + 1);
      });
    }
    return { memberCounts, docCounts };
  }, [canChangeCompany, activeCompanyId, companyList.length, users.length]);

  const filteredCompanies = useMemo(() => {
    const q = companySearchQuery.trim().toLowerCase();
    if (!q) return companyList;
    return companyList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.taxId.toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [companyList, companySearchQuery]);

  const openAddCompanyModal = () => {
    setEditingCompany(null);
    setCompanyFormData({ name: '', code: '', taxId: '', address: '' });
    setCompanyFormErrors({});
    setIsCompanyModalOpen(true);
  };

  const openEditCompanyModal = (company: CompanyScope) => {
    setEditingCompany(company);
    setCompanyFormData({
      name: company.name,
      code: company.code,
      taxId: company.taxId,
      address: company.address || '',
    });
    setCompanyFormErrors({});
    setIsCompanyModalOpen(true);
  };

  const validateCompanyForm = () => {
    const errors: { [key: string]: string } = {};
    if (!companyFormData.name.trim() || companyFormData.name.trim().length < 3) {
      errors.name = 'Nama perusahaan minimal 3 karakter';
    }
    if (!companyFormData.code.trim() || companyFormData.code.trim().length < 2) {
      errors.code = 'Kode tenant minimal 2 karakter (cth: NTC-HQ)';
    }
    if (!companyFormData.taxId.trim() || companyFormData.taxId.trim().length < 10) {
      errors.taxId = 'NPWP perusahaan minimal 10 karakter';
    }
    setCompanyFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCompanyFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCompanyForm()) {
      toast.error('Harap lengkapi data perusahaan dengan benar.', {
        title: 'Validasi Company Gagal',
      });
      return;
    }

    if (editingCompany) {
      const res = CompanyService.updateCompany(editingCompany.id, {
        name: companyFormData.name.trim(),
        code: companyFormData.code.trim().toUpperCase(),
        taxId: companyFormData.taxId.trim(),
        address: companyFormData.address.trim(),
      });
      if (!res.success) {
        toast.error(res.error || 'Gagal memperbarui perusahaan.', { title: 'Pembaruan Gagal' });
        return;
      }
      refreshCompanies();
      toast.success(`Perusahaan "${companyFormData.name.trim()}" berhasil diperbarui!`, {
        title: 'Company Diperbarui',
      });
    } else {
      const res = CompanyService.createCompany({
        name: companyFormData.name.trim(),
        code: companyFormData.code.trim(),
        taxId: companyFormData.taxId.trim(),
        address: companyFormData.address.trim(),
      });
      if (!res.success || !res.company) {
        toast.error(res.error || 'Gagal menambahkan perusahaan.', { title: 'Tambah Company Gagal' });
        return;
      }
      refreshCompanies();
      toast.success(`Perusahaan "${res.company.name}" (${res.company.code}) berhasil ditambahkan!`, {
        title: 'Company Ditambahkan',
      });
    }

    setIsCompanyModalOpen(false);
    setEditingCompany(null);
  };

  const handleDeleteCompanyConfirm = () => {
    if (!deleteCompanyTarget) return;
    const res = CompanyService.deleteCompany(deleteCompanyTarget.id);
    if (!res.success) {
      toast.error(res.error || 'Gagal menghapus perusahaan.', { title: 'Penghapusan Gagal' });
      return;
    }

    if (activeCompanyId === deleteCompanyTarget.id && canChangeCompany) {
      setActiveCompanyId('all');
    }
    refreshCompanies();
    setUsers(MemberService.getMembers(canChangeCompany ? 'all' : activeCompanyId));
    toast.success(`Perusahaan "${deleteCompanyTarget.name}" dan data terisolasinya berhasil dihapus.`, {
      title: 'Company Dihapus',
    });
    setDeleteCompanyTarget(null);
  };

  // Export CSV / Excel (Members)
  const handleExportCSV = () => {
    const dataToExport = sortedUsers;
    if (dataToExport.length === 0) {
      toast.error('Tidak ada data anggota untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }
    const headers = ['ID', 'Nama Lengkap', 'Email', 'Perusahaan', 'Departemen', 'Peran Sistem', 'Status', 'Hak Akses', 'Tanggal Dibuat'];
    const rows = dataToExport.map((u) => [
      `"${u.id}"`,
      `"${u.name.replace(/"/g, '""')}"`,
      `"${u.email}"`,
      `"${(companyMap.get(u.companyId || '')?.name || u.companyId || '').replace(/"/g, '""')}"`,
      `"${u.department.replace(/"/g, '""')}"`,
      `"${u.roleTitle.replace(/"/g, '""')}"`,
      `"${u.status}"`,
      `"${u.permissions.join(', ')}"`,
      `"${u.createdAt}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dokumenai_rbac_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${dataToExport.length} data anggota ke berkas CSV!`, {
      title: 'Ekspor CSV Selesai',
    });
  };

  const handleExportExcel = () => {
    const dataToExport = sortedUsers;
    if (dataToExport.length === 0) {
      toast.error('Tidak ada data anggota untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }
    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/></head>
      <body>
        <table border="1">
          <thead>
            <tr style="background-color: #4F46E5; color: #FFFFFF; font-weight: bold;">
              <th>ID</th>
              <th>Nama Lengkap</th>
              <th>Email</th>
              <th>Perusahaan</th>
              <th>Departemen</th>
              <th>Peran Sistem</th>
              <th>Status</th>
              <th>Hak Akses</th>
              <th>Tanggal Dibuat</th>
            </tr>
          </thead>
          <tbody>
            ${dataToExport
              .map(
                (u) => `
              <tr>
                <td>${u.id}</td>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${companyMap.get(u.companyId || '')?.name || u.companyId || ''}</td>
                <td>${u.department}</td>
                <td>${u.roleTitle}</td>
                <td>${u.status}</td>
                <td>${u.permissions.join(', ')}</td>
                <td>${u.createdAt}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dokumenai_rbac_users_${new Date().toISOString().slice(0, 10)}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${dataToExport.length} data anggota ke berkas Excel (.xls)!`, {
      title: 'Ekspor Excel Selesai',
    });
  };

  const filterConfigs: FilterConfig[] = [
    ...(canChangeCompany
      ? [
          {
            id: 'companyScope',
            label: 'Perusahaan (Scope)',
            type: 'select' as const,
            placeholder: 'Semua Perusahaan',
            options: [
              { label: 'Semua Perusahaan', value: 'all' },
              ...allowedCompanies.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.id })),
            ],
            selectedValue: activeCompanyId,
            onChange: (val: string | string[]) => setActiveCompanyId(val as string),
            searchable: true,
          },
        ]
      : []),
    {
      id: 'department',
      label: 'Departemen',
      type: 'select' as const,
      placeholder: 'Semua Departemen',
      options: [
        { label: 'Semua Departemen', value: 'Semua' },
        ...(canChangeDepartment
          ? allowedDepartments.map((d) => ({ label: d.name, value: d.name }))
          : uniqueDepartments.map((d) => ({ label: d, value: d }))),
      ],
      selectedValue: selectedDept,
      onChange: (val: string | string[]) => setSelectedDept(val as string),
      searchable: true,
    },
    {
      id: 'role',
      label: 'Role Sistem',
      type: 'select',
      placeholder: 'Semua',
      options: [
        { label: 'Semua Role', value: 'Semua' },
        ...uniqueRoles.map((r) => ({ label: r, value: r })),
      ],
      selectedValue: selectedRole,
      onChange: (val) => setSelectedRole(val),
      searchable: true,
    },
    {
      id: 'status',
      label: 'Status',
      type: 'select',
      placeholder: 'Semua',
      options: [
        { label: 'Semua', value: 'Semua' },
        { label: 'Aktif', value: 'Aktif' },
        { label: 'Nonaktif', value: 'Nonaktif' },
      ],
      selectedValue: selectedStatus,
      onChange: (val) => setSelectedStatus(val),
      searchable: true,
    },
    {
      id: 'permissions',
      label: 'Hak Akses',
      type: 'multi-select',
      placeholder: 'Semua Hak Akses',
      options: ALL_AVAILABLE_PERMISSIONS.map((p) => ({
        label: p.label,
        value: p.key,
        category: p.category,
      })),
      selectedValue: selectedPermissions,
      onChange: (vals) => setSelectedPermissions(vals),
      searchable: true,
    },
  ];

  return (
    <div className="flex-1 flex flex-col font-sans">
      <Topbar
        title="Pengguna, Peran & Manajemen Perusahaan"
        subtitle="Kelola anggota tim RBAC, penetapan scope perusahaan, dan CRUD perusahaan tenant"
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6 min-w-0">
        <PageHeader
          title="Tim, Hak Akses & Manajemen Perusahaan"
          subtitle="Kelola anggota tim, penugasan company per user, peran Developer lintas company, serta CRUD Perusahaan."
          badge={{
            label:
              activeTab === 'members'
                ? `${users.length} Akun Terdaftar`
                : `${companyList.length} Perusahaan Aktif`,
            variant: 'indigo',
          }}
          actions={
            activeTab === 'members' ? (
              <div className="flex items-center gap-3">
                <DataTableExport
                  options={{
                    onExportCSV: handleExportCSV,
                    onExportExcel: handleExportExcel,
                    disabled: sortedUsers.length === 0,
                  }}
                />
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Tambah Anggota Baru</span>
                </button>
              </div>
            ) : (
              canCreateOrDeleteCompany && (
                <button
                  type="button"
                  onClick={openAddCompanyModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Tambah Perusahaan Baru</span>
                </button>
              )
            )
          }
        />

        {/* Dual Navigation Tabs: Page 1 (Anggota & Hak Akses) & Page 2 (Manajemen Perusahaan / CRUD Company) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-1" role="tablist" aria-label="Sub-halaman Tim dan Perusahaan">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'members'}
              onClick={() => setActiveTab('members')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'members'
                  ? 'border-[#4F46E5] text-[#4F46E5]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <UsersIcon className="w-4 h-4" />
              <span>Anggota &amp; Hak Akses</span>
              <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-700 font-bold">
                {users.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'companies'}
              onClick={() => setActiveTab('companies')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'companies'
                  ? 'border-[#4F46E5] text-[#4F46E5]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <BuildingIcon className="w-4 h-4" />
              <span>Manajemen Perusahaan (Company)</span>
              <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-indigo-50 text-[#4F46E5] font-bold">
                {companyList.length}
              </span>
            </button>
          </div>

          {canChangeCompany && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-1 rounded-full bg-purple-50 border border-purple-200 text-[11px] font-bold text-purple-700">
              <span>Mode Developer: Akses Multi-Company &amp; CRUD Penuh Aktif</span>
            </span>
          )}
        </div>

        {activeTab === 'members' ? (
          <>
            <DataTableToolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Cari nama, email, company, departemen, atau role..."
              filters={filterConfigs}
              totalFiltered={filteredUsers.length}
              totalUnfiltered={users.length}
              entityName="anggota"
              isFilterActive={isFilterActive}
              onResetFilters={handleResetFilters}
            />

            <div className="rounded-xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#FAFAFF] text-[11px] font-bold text-[#64748B] uppercase tracking-wider select-none">
                      <th
                        className="py-3 px-5 cursor-pointer hover:bg-slate-100/60 transition-colors"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>Nama Anggota</span>
                          <ArrowUpDownIcon
                            className={`w-3.5 h-3.5 ${sortColumn === 'name' ? 'text-[#4F46E5]' : 'text-slate-400'}`}
                          />
                        </div>
                      </th>
                      <th className="py-3 px-5">Perusahaan (Company)</th>
                      <th
                        className="py-3 px-5 cursor-pointer hover:bg-slate-100/60 transition-colors"
                        onClick={() => handleSort('department')}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>Departemen</span>
                          <ArrowUpDownIcon
                            className={`w-3.5 h-3.5 ${sortColumn === 'department' ? 'text-[#4F46E5]' : 'text-slate-400'}`}
                          />
                        </div>
                      </th>
                      <th
                        className="py-3 px-5 cursor-pointer hover:bg-slate-100/60 transition-colors"
                        onClick={() => handleSort('roleTitle')}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>Peran Sistem</span>
                          <ArrowUpDownIcon
                            className={`w-3.5 h-3.5 ${sortColumn === 'roleTitle' ? 'text-[#4F46E5]' : 'text-slate-400'}`}
                          />
                        </div>
                      </th>
                      <th className="py-3 px-5">Hak Akses Kunci</th>
                      <th
                        className="py-3 px-5 cursor-pointer hover:bg-slate-100/60 transition-colors"
                        onClick={() => handleSort('status')}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>Status</span>
                          <ArrowUpDownIcon
                            className={`w-3.5 h-3.5 ${sortColumn === 'status' ? 'text-[#4F46E5]' : 'text-slate-400'}`}
                          />
                        </div>
                      </th>
                      <th className="py-3 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E2E8F0] text-xs text-[#334155]">
                    {paginatedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <DataTableEmptyState
                            title="Tidak ada anggota yang cocok"
                            description="Coba sesuaikan kata kunci pencarian atau reset filter untuk menampilkan kembali data anggota tim."
                            isFilterActive={isFilterActive}
                            onResetFilters={handleResetFilters}
                          />
                        </td>
                      </tr>
                    ) : (
                      paginatedUsers.map((user) => {
                        const memberComp = companyMap.get(user.companyId || '');
                        const isDevMember = user.role === 'developer';
                        return (
                          <DataTableRow
                            key={user.id}
                            row={user}
                            onRowDoubleClick={(u) => setViewUser(u)}
                            onRowContextMenu={(u, e) => openContextMenu(u, e, 'Aksi Anggota')}
                          >
                            <td className="py-3.5 px-5">
                              <div className="font-bold text-[#0F172A]">{user.name}</div>
                              <div className="text-[11px] text-[#64748B]">{user.email}</div>
                            </td>

                            <td className="py-3.5 px-5">
                              {isDevMember ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded">
                                  ALL COMPANIES (DEV)
                                </span>
                              ) : (
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] font-extrabold text-[#4F46E5] bg-[#EEF2FF] px-1.5 py-0.5 rounded w-fit">
                                    {memberComp?.code || user.companyId || 'NTC-HQ'}
                                  </span>
                                  <span className="text-[11px] text-[#475569] truncate max-w-[180px]" title={memberComp?.name}>
                                    {memberComp?.name || 'Perusahaan Terdaftar'}
                                  </span>
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-5 font-medium text-[#475569]">
                              {user.department}
                            </td>

                            <td className="py-3.5 px-5">
                              <span
                                className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                                  isDevMember
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'text-[#4F46E5] bg-[#EEF2FF]'
                                }`}
                              >
                                {user.roleTitle}
                              </span>
                            </td>

                            <td className="py-3.5 px-5 text-[11px] text-[#64748B] relative">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span>
                                  {user.permissions
                                    .slice(0, 3)
                                    .map((p) => permMap.get(p) || p)
                                    .join(', ')}
                                </span>
                                {user.permissions.length > 3 && (
                                  <div className="relative inline-block">
                                    <span
                                      onMouseEnter={() => setHoveredPermId(user.id)}
                                      onMouseLeave={() => setHoveredPermId(null)}
                                      className="cursor-pointer text-[10px] font-bold text-[#4F46E5] bg-[#EEF2FF] px-1.5 py-0.5 rounded hover:bg-indigo-100"
                                    >
                                      +{user.permissions.length - 3} lainnya
                                    </span>

                                    {hoveredPermId === user.id && (
                                      <div className="absolute left-0 bottom-full mb-1 w-64 p-2.5 bg-white text-[#0F172A] border border-[#CBD5E1] rounded-lg shadow-xl text-[10px] z-30 pointer-events-none">
                                        <div className="font-bold text-[#475569] pb-1 border-b border-[#E2E8F0] mb-1.5">
                                          Seluruh Hak Akses:
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                          {user.permissions.map((p) => (
                                            <span key={p} className="bg-[#F1F5F9] text-[#1E293B] border border-[#E2E8F0] font-medium px-1.5 py-0.5 rounded">
                                              {permMap.get(p) || p}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-5">
                              {user.status === 'Aktif' ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  <span>AKTIF</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                  <span>NONAKTIF</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-5 text-right">
                              <div className="flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={(e) => openDropdownMenu(user, e, 'Aksi Anggota')}
                                  onMouseEnter={(e) => handleButtonMouseEnter(user, e, 'Aksi Anggota')}
                                  onMouseLeave={handleButtonMouseLeave}
                                  title="Aksi Anggota"
                                  className="p-1.5 rounded-lg border border-transparent hover:border-[#CBD5E1] text-slate-500 hover:text-[#4F46E5] hover:bg-[#EEF2FF] focus:outline-none focus:ring-1 focus:ring-[#4F46E5] transition-all cursor-pointer"
                                >
                                  <MoreHorizontalIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </DataTableRow>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <DataTablePagination
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                pageSizeOptions={[5, 10, 20, 50, 100]}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          </>
        ) : (
          /* ==================== TAB 2: MANAJEMEN PERUSAHAAN (CRUD COMPANY) ==================== */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8F0] bg-white">
              <div className="relative flex-1 max-w-md">
                <SearchIcon className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={companySearchQuery}
                  onChange={(e) => setCompanySearchQuery(e.target.value)}
                  placeholder="Cari nama perusahaan, kode tenant, NPWP, atau alamat..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                />
              </div>

              <div className="text-xs text-[#64748B]">
                Menampilkan <strong className="text-[#0F172A]">{filteredCompanies.length}</strong> perusahaan
                {!canChangeCompany && ' (hanya perusahaan Anda — isolasi tenant aktif)'}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#FAFAFF] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                      <th className="py-3 px-5">Perusahaan</th>
                      <th className="py-3 px-5">Kode Tenant</th>
                      <th className="py-3 px-5">NPWP</th>
                      <th className="py-3 px-5">Anggota &amp; Dokumen</th>
                      <th className="py-3 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-xs text-[#334155]">
                    {filteredCompanies.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-xs text-[#64748B]">
                          Tidak ada perusahaan yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredCompanies.map((comp) => {
                        const memberTotal = companyMetrics.memberCounts.get(comp.id) || 0;
                        const docTotal = companyMetrics.docCounts.get(comp.id) || 0;

                        return (
                          <DataTableRow
                            key={comp.id}
                            row={comp}
                            onRowDoubleClick={(c) => setViewCompany(c)}
                            onRowContextMenu={(c, e) => openCompanyContextMenu(c, e, 'Aksi Perusahaan')}
                          >
                            <td className="py-3.5 px-5">
                              <div className="font-bold text-[#0F172A]">{comp.name}</div>
                              <div className="text-[11px] text-[#64748B]">
                                {comp.address || 'Alamat belum diatur'}
                              </div>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200">
                                {comp.code}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 font-mono text-[11px] text-[#475569]">
                              {comp.taxId}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                  {memberTotal} User
                                </span>
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                  {docTotal} Dokumen
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={(e) => openCompanyDropdownMenu(comp, e, 'Aksi Perusahaan')}
                                onMouseEnter={(e) => handleCompanyButtonMouseEnter(comp, e, 'Aksi Perusahaan')}
                                onMouseLeave={handleCompanyButtonMouseLeave}
                                title="Menu Aksi Perusahaan"
                                className="p-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#EEF2FF] text-slate-600 hover:text-[#4F46E5] transition-colors cursor-pointer"
                              >
                                <MoreHorizontalIcon className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </DataTableRow>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 1. VIEW MODAL (Detail Anggota) */}
      {/* ======================================================== */}
      {viewUser && (
        <Modal
          isOpen={Boolean(viewUser)}
          onClose={() => setViewUser(null)}
          title={
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#4F46E5] text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
                {viewUser.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">{viewUser.name}</h3>
                <p className="text-xs text-[#64748B]">{viewUser.email}</p>
              </div>
            </div>
          }
          maxWidth="lg"
        >
          <div className="space-y-5">
            <div className="p-3 rounded-lg bg-[#EEF2FF] border border-indigo-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-bold text-[#4F46E5] uppercase block">Perusahaan (Company Scope)</span>
                <span className="font-bold text-[#0F172A]">
                  {viewUser.role === 'developer'
                    ? 'Semua Perusahaan (Akses Multi-Company Developer)'
                    : companyMap.get(viewUser.companyId || '')?.name || activeCompany?.name || viewUser.companyId}
                </span>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white text-[#4F46E5] border border-indigo-200">
                {viewUser.role === 'developer'
                  ? 'GLOBAL'
                  : companyMap.get(viewUser.companyId || '')?.code || activeCompany?.code || 'TENANT'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-[#FAFAFF] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase">Departemen</span>
                <p className="font-semibold text-[#0F172A]">{viewUser.department}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAFAFF] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase">Peran Sistem</span>
                <p className="font-semibold text-[#4F46E5]">{viewUser.roleTitle}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#FAFAFF] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase">Status Akun</span>
                <div>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      viewUser.status === 'Aktif'
                        ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                        : 'text-slate-600 bg-slate-100 border border-slate-300'
                    }`}
                  >
                    {viewUser.status.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#FAFAFF] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase">Tanggal Terdaftar</span>
                <p className="font-semibold text-[#0F172A]">{viewUser.createdAt}</p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#0F172A] block">
                Hak Akses yang Dimiliki ({viewUser.permissions.length}):
              </span>
              <div className="max-h-44 overflow-y-auto p-2.5 rounded-xl border border-[#E2E8F0] bg-slate-50 flex flex-wrap gap-1.5">
                {viewUser.permissions.map((permKey) => {
                  const permDef = ALL_AVAILABLE_PERMISSIONS.find((p) => p.key === permKey);
                  return (
                    <div
                      key={permKey}
                      className="px-2 py-1 rounded bg-white border border-[#CBD5E1] text-[11px] text-[#334155] shadow-2xs"
                    >
                      <span className="font-semibold">{permDef ? permDef.label : permKey}</span>
                      <span className="text-[9px] text-[#64748B] ml-1">({permKey})</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="button" variant="secondary" size="sm" onClick={() => setViewUser(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* 2. ADD & EDIT MEMBER MODAL (Company melekat langsung ke User) */}
      {/* ======================================================== */}
      {(isAddOpen || editUser) && (
        <Modal
          isOpen={Boolean(isAddOpen || editUser)}
          onClose={() => {
            setIsAddOpen(false);
            setEditUser(null);
          }}
          title={editUser ? `Edit Data Anggota: ${editUser.name}` : '+ Tambah Anggota Tim Baru'}
          subtitle="Konfigurasikan informasi akun, penugasan company, peran, dan hak akses operasional."
          maxWidth="xl"
        >
          <form onSubmit={editUser ? handleEditSubmit : handleAddSubmit} noValidate className="space-y-4">
            {/* Company Attachment Section: Editable by Developer (plus inline create Company), Locked for Company Admin */}
            {canChangeCompany ? (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                    <BuildingIcon className="w-3.5 h-3.5 text-[#4F46E5]" />
                    <span>
                      Perusahaan Penugasan (Company) <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowInlineCreateCompany((prev) => !prev)}
                    className="text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
                  >
                    {showInlineCreateCompany ? 'Tutup Form Company' : '+ Buat Company Baru'}
                  </button>
                </div>

                <SearchableSelect
                  size="sm"
                  value={formData.companyId}
                  onChange={(val) => {
                    const nextDepts = CompanyService.getDepartments(val);
                    setFormData((prev) => ({
                      ...prev,
                      companyId: val,
                      department: nextDepts[0]?.name || prev.department,
                    }));
                  }}
                  placeholder="Pilih perusahaan..."
                  searchPlaceholder="Cari nama atau kode perusahaan..."
                  error={formErrors.companyId}
                  options={allowedCompanies.map((c) => ({
                    value: c.id,
                    label: `${c.code} · ${c.name}`,
                    description: `NPWP: ${c.taxId}`,
                  }))}
                />

                {showInlineCreateCompany && (
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                    <input
                      type="text"
                      value={inlineCompName}
                      onChange={(e) => setInlineCompName(e.target.value)}
                      placeholder="Nama Perusahaan Baru (cth: PT Nusantara Raya)"
                      className="w-full text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={inlineCompCode}
                        onChange={(e) => setInlineCompCode(e.target.value.toUpperCase())}
                        placeholder="Kode (cth: NR-JKT)"
                        className="w-full text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] uppercase"
                      />
                      <input
                        type="text"
                        value={inlineCompTaxId}
                        onChange={(e) => setInlineCompTaxId(e.target.value)}
                        placeholder="NPWP (01.xxx.xxx.x-xxx.000)"
                        className="w-full text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickCreateCompanyForUser}
                      className="w-full py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Simpan &amp; Gunakan Company Ini
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                    Perusahaan Penugasan (Scope Terisolasi)
                  </span>
                  <span className="text-xs font-bold text-[#0F172A]">
                    {companyMap.get(formData.companyId)?.name || activeCompany?.name || 'Perusahaan Aktif'}
                  </span>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200 shrink-0">
                  {companyMap.get(formData.companyId)?.code || activeCompany?.code || activeCompanyId}
                </span>
              </div>
            )}

            {/* Field 1 & 2: Nama & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#0F172A] block">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Budi Pratama, S.Kom."
                  className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs text-[#0F172A] focus:outline-none focus:border-[#4F46E5] focus:bg-white"
                />
                {formErrors.name && <p className="text-[11px] text-rose-500">{formErrors.name}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#0F172A] block">
                  Email Perusahaan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="nama@perusahaan.co.id"
                  className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs text-[#0F172A] focus:outline-none focus:border-[#4F46E5] focus:bg-white"
                />
                {formErrors.email && <p className="text-[11px] text-rose-500">{formErrors.email}</p>}
              </div>
            </div>

            {/* Level Role & Departemen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#0F172A] block">
                  Tipe Role Akun <span className="text-rose-500">*</span>
                </label>
                <Select<string>
                  size="sm"
                  value={formData.role}
                  onChange={handleRolePresetChange}
                  options={ROLE_OPTIONS.filter((opt) => canChangeCompany || opt.value !== 'developer')}
                />
              </div>

              <div>
                <SearchableSelect
                  label="Departemen"
                  required
                  size="sm"
                  allowCustom
                  customOptionPrefix="Gunakan departemen baru:"
                  value={formData.department}
                  onChange={(val) => setFormData({ ...formData, department: val })}
                  placeholder="Pilih atau ketik departemen..."
                  searchPlaceholder="Cari atau tambah departemen..."
                  error={formErrors.department}
                  options={Array.from(
                    new Set([
                      ...modalCompanyDepartments.map((d) => d.name),
                      ...uniqueDepartments,
                      'Finance, AP & Tax',
                      'Enterprise IT & Security',
                    ])
                  ).map((dept) => ({ value: dept, label: dept }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <SearchableSelect
                  label="Jabatan / Peran Sistem"
                  required
                  size="sm"
                  allowCustom
                  customOptionPrefix="Gunakan peran baru:"
                  value={formData.roleTitle}
                  onChange={(val) => setFormData({ ...formData, roleTitle: val })}
                  placeholder="Pilih atau ketik peran..."
                  searchPlaceholder="Cari atau tambah peran..."
                  error={formErrors.roleTitle}
                  options={Array.from(
                    new Set([
                      ...uniqueRoles,
                      'Platform Multi-Company Developer',
                      'Finance & Tax Supervisor',
                      'Document Specialist',
                      'Compliance Auditor',
                      'Super Admin / CISO',
                    ])
                  ).map((role) => ({ value: role, label: role }))}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#0F172A] block">Status Keanggotaan</label>
                <div className="flex items-center gap-4 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="status"
                      value="Aktif"
                      checked={formData.status === 'Aktif'}
                      onChange={() => setFormData({ ...formData, status: 'Aktif' })}
                      className="text-[#4F46E5] focus:ring-[#4F46E5]"
                    />
                    <span className="font-semibold text-emerald-700">Aktif</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="status"
                      value="Nonaktif"
                      checked={formData.status === 'Nonaktif'}
                      onChange={() => setFormData({ ...formData, status: 'Nonaktif' })}
                      className="text-[#4F46E5] focus:ring-[#4F46E5]"
                    />
                    <span className="font-semibold text-slate-600">Nonaktif</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Permissions */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#0F172A] block">
                  Hak Akses Kunci <span className="text-rose-500">*</span> ({formData.permissions.length} dipilih)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        permissions: ALL_AVAILABLE_PERMISSIONS.map((p) => p.key),
                      })
                    }
                    className="text-[10px] text-[#4F46E5] font-semibold hover:underline cursor-pointer"
                  >
                    Pilih Semua
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, permissions: [] })}
                    className="text-[10px] text-slate-500 font-semibold hover:underline cursor-pointer"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <SearchIcon className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={modalPermSearch}
                    onChange={(e) => setModalPermSearch(e.target.value)}
                    placeholder="Cari nama, kunci, atau deskripsi hak akses..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#4F46E5]"
                  />
                  {modalPermSearch && (
                    <button
                      type="button"
                      onClick={() => setModalPermSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Hapus pencarian hak akses"
                    >
                      <XIcon className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {permissionCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setModalPermCategory(cat)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                        modalPermCategory === cat
                          ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#4F46E5]/40'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-44 overflow-y-auto p-3 rounded-xl border border-[#CBD5E1] bg-[#FAFAFF] grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredModalPermissions.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-slate-400">
                    Tidak ada hak akses yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  filteredModalPermissions.map((perm) => {
                    const checked = formData.permissions.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-start gap-2 p-2 rounded-lg border transition-colors cursor-pointer text-xs ${
                          checked
                            ? 'bg-[#EEF2FF] border-indigo-200 text-[#0F172A]'
                            : 'bg-white border-[#E2E8F0] text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                permissions: [...formData.permissions, perm.key],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                permissions: formData.permissions.filter((k) => k !== perm.key),
                              });
                            }
                          }}
                          className="mt-0.5 rounded border-[#CBD5E1] text-[#4F46E5] focus:ring-[#4F46E5]"
                        />
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[11px] truncate">{perm.label}</span>
                          </div>
                          <span className="text-[10px] text-[#64748B] line-clamp-1">{perm.desc}</span>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
              {formErrors.permissions && <p className="text-[11px] text-rose-500">{formErrors.permissions}</p>}
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  setIsAddOpen(false);
                  setEditUser(null);
                }}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" size="md">
                {editUser ? 'Simpan Perubahan' : 'Tambahkan Anggota'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* 3. DELETE MEMBER CONFIRMATION */}
      {/* ======================================================== */}
      <ConfirmDialog
        isOpen={Boolean(deleteUser)}
        onClose={() => setDeleteUser(null)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Akses Anggota Tim?"
        description={
          deleteUser ? (
            <div className="space-y-3">
              <p>
                Anda akan menghapus akun <strong className="text-rose-600">{deleteUser.name}</strong> ({deleteUser.email}).
                Seluruh hak akses ke dashboard DokumenAI Enterprise akan segera dicabut.
              </p>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-0.5">
                <div>
                  <strong>Perusahaan:</strong>{' '}
                  {companyMap.get(deleteUser.companyId || '')?.name || deleteUser.companyId}
                </div>
                <div>
                  <strong>Departemen:</strong> {deleteUser.department}
                </div>
                <div>
                  <strong>Peran:</strong> {deleteUser.roleTitle}
                </div>
              </div>
            </div>
          ) : null
        }
        confirmLabel="Ya, Hapus Anggota"
        cancelLabel="Batal"
        variant="danger"
      />

      {/* ======================================================== */}
      {/* 4. COMPANY CRUD MODAL (Add / Edit Company) */}
      {/* ======================================================== */}
      <Modal
        isOpen={isCompanyModalOpen}
        onClose={() => {
          setIsCompanyModalOpen(false);
          setEditingCompany(null);
        }}
        title={editingCompany ? `Edit Perusahaan: ${editingCompany.name}` : '+ Tambah Perusahaan Baru'}
        subtitle="Kelola profil entitas perusahaan dengan ruang penyimpanan dokumen, pengguna, dan konfigurasi terisolasi."
        maxWidth="md"
      >
        <form onSubmit={handleCompanyFormSubmit} noValidate className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#0F172A] block">
              Nama Perusahaan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={companyFormData.name}
              onChange={(e) => setCompanyFormData({ ...companyFormData, name: e.target.value })}
              placeholder="Contoh: PT Maju Sentosa Energi Tbk"
              className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A]"
            />
            {companyFormErrors.name && <p className="text-[11px] text-rose-500">{companyFormErrors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0F172A] block">
                Kode Tenant <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={companyFormData.code}
                onChange={(e) =>
                  setCompanyFormData({ ...companyFormData, code: e.target.value.toUpperCase() })
                }
                placeholder="MSE-JKT"
                className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A] uppercase"
              />
              {companyFormErrors.code && <p className="text-[11px] text-rose-500">{companyFormErrors.code}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0F172A] block">
                NPWP Perusahaan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={companyFormData.taxId}
                onChange={(e) => setCompanyFormData({ ...companyFormData, taxId: e.target.value })}
                placeholder="01.555.666.7-011.000"
                className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A]"
              />
              {companyFormErrors.taxId && <p className="text-[11px] text-rose-500">{companyFormErrors.taxId}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#0F172A] block">Alamat Kantor (Opsional)</label>
            <input
              type="text"
              value={companyFormData.address}
              onChange={(e) => setCompanyFormData({ ...companyFormData, address: e.target.value })}
              placeholder="Jl. Jend. Sudirman Kav. 21, Jakarta"
              className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs text-[#0F172A]"
            />
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                setIsCompanyModalOpen(false);
                setEditingCompany(null);
              }}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" size="md">
              {editingCompany ? 'Simpan Perusahaan' : 'Tambahkan Perusahaan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* 5. DELETE COMPANY CONFIRMATION */}
      {/* ======================================================== */}
      <ConfirmDialog
        isOpen={Boolean(deleteCompanyTarget)}
        onClose={() => setDeleteCompanyTarget(null)}
        onConfirm={handleDeleteCompanyConfirm}
        title="Hapus Perusahaan (Tenant)?"
        description={
          deleteCompanyTarget ? (
            <div className="space-y-3">
              <p>
                Anda akan menghapus perusahaan{' '}
                <strong className="text-rose-600">{deleteCompanyTarget.name}</strong> ({deleteCompanyTarget.code}).
                Seluruh data anggota, dokumen, batch, dan konfigurasi terisolasi milik perusahaan ini akan ikut dibersihkan.
              </p>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-0.5">
                <div>
                  <strong>Anggota Terdaftar:</strong> {companyMetrics.memberCounts.get(deleteCompanyTarget.id) || 0} user
                </div>
                <div>
                  <strong>Dokumen Tersimpan:</strong> {companyMetrics.docCounts.get(deleteCompanyTarget.id) || 0} dokumen
                </div>
              </div>
            </div>
          ) : null
        }
        confirmLabel="Ya, Hapus Perusahaan"
        cancelLabel="Batal"
        variant="danger"
      />

      {activeMenu && (
        <RBACActionMenu
          isOpen={Boolean(activeMenu)}
          position={activeMenu.position}
          user={activeMenu.row}
          onClose={closeMenu}
          onMouseEnter={cancelScheduledClose}
          onMouseLeave={() => scheduleCloseMenu(250)}
          onView={(u) => setViewUser(u)}
          onEdit={(u) => openEditModal(u)}
          onToggleStatus={(u) => handleToggleStatus(u)}
          onDelete={(u) => setDeleteUser(u)}
        />
      )}

      {companyMenu && (
        <DataTableActionMenu<CompanyScope>
          isOpen={Boolean(companyMenu)}
          position={companyMenu.position}
          row={companyMenu.row}
          title={companyMenu.title || 'Aksi Perusahaan'}
          subtitle={(c) => `${c.code} • ${c.taxId}`}
          actions={[
            {
              id: 'view_company',
              label: 'Lihat Detail',
              icon: <EyeIcon className="w-4 h-4 text-[#4F46E5]" />,
              onSelect: (c) => setViewCompany(c),
            },
            {
              id: 'view_company_users',
              label: 'Lihat User',
              icon: <UsersIcon className="w-4 h-4 text-slate-600" />,
              hidden: () => !canChangeCompany,
              onSelect: (c) => {
                setActiveCompanyId(c.id);
                setActiveTab('members');
              },
            },
            {
              id: 'edit_company',
              label: 'Edit Perusahaan',
              icon: <PencilIcon className="w-4 h-4 text-amber-600" />,
              onSelect: (c) => openEditCompanyModal(c),
            },
            {
              id: 'delete_company',
              label: 'Hapus Perusahaan',
              icon: <TrashIcon className="w-4 h-4 text-rose-600" />,
              destructive: true,
              hidden: () => !(canCreateOrDeleteCompany && companyList.length > 1),
              onSelect: (c) => setDeleteCompanyTarget(c),
            },
          ] as RowAction<CompanyScope>[]}
          onClose={closeCompanyMenu}
          onMouseEnter={cancelCompanyScheduledClose}
          onMouseLeave={() => scheduleCompanyCloseMenu(250)}
        />
      )}

      {viewCompany && (
        <Modal
          isOpen={Boolean(viewCompany)}
          onClose={() => setViewCompany(null)}
          title={
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200 flex items-center justify-center shrink-0">
                <BuildingIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">{viewCompany.name}</h3>
                <p className="text-xs text-[#64748B]">Kode Tenant: {viewCompany.code}</p>
              </div>
            </div>
          }
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <span className="text-[11px] text-[#64748B] block">Kode Tenant</span>
                <span className="font-bold text-[#4F46E5]">{viewCompany.code}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#64748B] block">NPWP Perusahaan</span>
                <span className="font-mono font-semibold text-[#0F172A]">{viewCompany.taxId}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[11px] text-[#64748B] block">Alamat</span>
                <span className="font-medium text-[#334155]">
                  {viewCompany.address || 'Alamat belum diatur'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-[11px] text-[#64748B] block">Anggota Terdaftar</span>
                <span className="text-base font-extrabold text-[#0F172A]">
                  {companyMetrics.memberCounts.get(viewCompany.id) || 0} User
                </span>
              </div>
              <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/60">
                <span className="text-[11px] text-emerald-700 block">Dokumen Tersimpan</span>
                <span className="text-base font-extrabold text-emerald-800">
                  {companyMetrics.docCounts.get(viewCompany.id) || 0} Dokumen
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="secondary" size="sm" onClick={() => setViewCompany(null)}>
                Tutup
              </Button>
              {canChangeCompany && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveCompanyId(viewCompany.id);
                    setActiveTab('members');
                    setViewCompany(null);
                  }}
                >
                  Lihat User
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  const target = viewCompany;
                  setViewCompany(null);
                  openEditCompanyModal(target);
                }}
              >
                Edit Perusahaan
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function UsersManagementPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#64748B]">Memuat Manajemen Tim &amp; Perusahaan...</div>}>
      <UsersManagementInner />
    </Suspense>
  );
}
