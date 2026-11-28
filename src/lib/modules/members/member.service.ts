import { RBACMember } from '@/types';
import { INITIAL_RBAC_USERS } from '@/lib/mocks/rbacUsers';
import {
  STORAGE_KEYS,
  isClientEnvironment,
  isDeveloperSession,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';
import { AuditService } from '../audit/audit.service';

export class MemberService {
  private static getAllRawMembers(): RBACMember[] {
    if (!isClientEnvironment()) return INITIAL_RBAC_USERS;
    const stored = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.MEMBERS, INITIAL_RBAC_USERS);
      return INITIAL_RBAC_USERS;
    }
    const parsed = safeLocalStorageGet<RBACMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_RBAC_USERS);
    return parsed.map((m) => (m.companyId ? m : { ...m, companyId: 'comp-01' }));
  }

  static getMembers(companyId?: string): RBACMember[] {
    const all = this.getAllRawMembers();
    if (!isClientEnvironment()) {
      if (!companyId || companyId === 'all') return all;
      return all.filter((m) => m.companyId === companyId);
    }
    const allowAll = isDeveloperSession();
    if (companyId === 'all' && allowAll) {
      return all;
    }
    const targetCompanyId =
      allowAll && companyId && companyId !== 'all'
        ? companyId
        : resolveSessionCompanyId();

    return all.filter((m) => m.companyId === targetCompanyId);
  }

  static getMemberById(id: string, companyId?: string): RBACMember | undefined {
    return this.getMembers(companyId).find((m) => m.id === id);
  }

  static createMember(
    data: Omit<RBACMember, 'id' | 'createdAt'>,
    actorName = 'Admin Sistem'
  ): { success: boolean; member?: RBACMember; error?: string } {
    const members = this.getAllRawMembers();
    const resolvedCompanyId =
      data.companyId && data.companyId !== 'all' ? data.companyId : resolveSessionCompanyId();

    const normalizedEmail = data.email.toLowerCase().trim();
    const conflict = members.find((m) => m.email.toLowerCase() === normalizedEmail);
    if (conflict) {
      if (conflict.companyId !== resolvedCompanyId) {
        return {
          success: false,
          error: 'Email tersebut sudah terdaftar pada perusahaan lain (isolasi akun aktif).',
        };
      }
      return { success: false, error: 'Email sudah terdaftar di perusahaan ini.' };
    }

    const newMember: RBACMember = {
      ...data,
      email: normalizedEmail,
      companyId: resolvedCompanyId,
      id: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };

    members.unshift(newMember);
    safeLocalStorageSet(STORAGE_KEYS.MEMBERS, members);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'MEMBER_CREATED',
      resourceType: 'user',
      resourceId: newMember.id,
      resourceName: newMember.name,
      details: `Menambahkan anggota baru: ${newMember.name} (${newMember.roleTitle}) ke departemen ${newMember.department}`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: newMember.companyId,
      department: newMember.department,
    });

    return { success: true, member: newMember };
  }

  static updateMember(
    id: string,
    updates: Partial<Omit<RBACMember, 'id' | 'createdAt'>>,
    actorName = 'Admin Sistem',
    companyId?: string
  ): { success: boolean; member?: RBACMember; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const members = this.getAllRawMembers();
    const index = members.findIndex((m) => m.id === id);
    if (index === -1) {
      return { success: false, error: 'Anggota tidak ditemukan.' };
    }

    const prev = members[index];
    const allowCrossCompany = isDeveloperSession();
    if (!allowCrossCompany && prev.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Anggota milik perusahaan lain.',
      };
    }

    if (updates.email) {
      const nextEmail = updates.email.toLowerCase().trim();
      const duplicate = members.find((m) => m.id !== id && m.email.toLowerCase() === nextEmail);
      if (duplicate) {
        return { success: false, error: 'Email sudah digunakan oleh akun lain.' };
      }
    }

    const updated: RBACMember = {
      ...prev,
      ...updates,
      companyId:
        allowCrossCompany && updates.companyId && updates.companyId !== 'all'
          ? updates.companyId
          : prev.companyId,
    };
    members[index] = updated;
    safeLocalStorageSet(STORAGE_KEYS.MEMBERS, members);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'MEMBER_UPDATED',
      resourceType: 'user',
      resourceId: updated.id,
      resourceName: updated.name,
      details: `Memperbarui data anggota: ${updated.name}`,
      previousValue: `Peran: ${prev.roleTitle}, Status: ${prev.status}`,
      newValue: `Peran: ${updated.roleTitle}, Status: ${updated.status}`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: updated.companyId,
      department: updated.department,
    });

    return { success: true, member: updated };
  }

  static toggleStatus(
    id: string,
    actorName = 'Admin Sistem',
    companyId?: string
  ): { success: boolean; member?: RBACMember; error?: string } {
    const member = this.getMemberById(id, companyId);
    if (!member) return { success: false, error: 'Anggota tidak ditemukan pada perusahaan ini.' };
    const nextStatus = member.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    return this.updateMember(id, { status: nextStatus }, actorName, companyId);
  }

  static deleteMember(
    id: string,
    actorName = 'Admin Sistem',
    companyId?: string
  ): { success: boolean; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const members = this.getAllRawMembers();
    const target = members.find((m) => m.id === id);
    if (!target) return { success: false, error: 'Anggota tidak ditemukan.' };
    if (!isDeveloperSession() && target.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Anda tidak dapat menghapus anggota perusahaan lain.',
      };
    }

    const filtered = members.filter((m) => m.id !== id);
    safeLocalStorageSet(STORAGE_KEYS.MEMBERS, filtered);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'MEMBER_DELETED',
      resourceType: 'user',
      resourceId: target.id,
      resourceName: target.name,
      details: `Menghapus akses anggota: ${target.name} (${target.email})`,
      status: 'warning',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: target.companyId,
      department: target.department,
    });

    return { success: true };
  }
}
