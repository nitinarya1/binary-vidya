'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { isSuperAdminEmail, isRootSuperAdminEmail } from '../../lib/auth-helpers';
import styles from './super-admin.module.css';
import BinaryLoadingCircle from '../../components/BinaryLoadingCircle';
import {
  Search,
  Plus,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
  Check,
  Upload,
  UserPlus,
  Copy,
  Loader2,
  Radio,
} from 'lucide-react';
import { compressThumbnail, formatBytes } from '../../lib/imageCompressor';
import { CouponAdminModal, CouponItem } from '../../components/CouponAdminModal';
import { ScheduleLiveModal } from '../../components/ScheduleLiveModal';

// Data Interfaces
export interface VideoLessonItem {
  id?: string;
  title: string;
  videoUrl: string;
  videoName?: string;
  pptUrl?: string;
  pptName?: string;
  duration: string;
  thumbnail?: string;
  description?: string;
  _stats?: { orig: string; comp: string; saved: number };
}

export interface ChapterItem {
  id?: string;
  title: string;
  description?: string;
  lessons: VideoLessonItem[];
}

interface CourseItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  duration: string;
  price: number;
  originalPrice?: number;
  instructor: string;
  thumbnail?: string;
  brochureUrl?: string;
  brochureName?: string;
  tags: string[];
  chapters?: ChapterItem[];
  modules: { title: string; lecturesCount: number; duration: string }[];
  status: 'active' | 'draft' | 'archived';
  enrolledCount: number;
  rating: number;
}

interface TrainingItem {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  thumbnail?: string;
  brochureUrl?: string;
  brochureName?: string;
  slug: string;
  track?: string;
  domain: string;
  type: 'internship' | 'training' | 'bootcamp';
  duration: string;
  mode: string;
  stipendOrFee: string;
  trainingPrice?: number;
  originalPrice?: number;
  internshipPrice?: number;
  schedule?: {
    badge?: string;
    days?: string;
    timings?: string;
    flexibility?: string;
  };
  durations?: {
    total?: string;
    trainingWeeks?: string;
    internshipWeeks?: string;
  };
  sections?: any[];
  credentials?: any[];
  eligibility: string;
  perks: string[];
  deadline: string;
  status: 'open' | 'ongoing' | 'closed';
  applicantsCount: number;
}

interface CareerItem {
  id: string;
  title: string;
  slug: string;
  department: string;
  employmentType: 'full-time' | 'internship' | 'part-time' | 'contract' | 'remote';
  location: string;
  experience: string;
  salary: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  deadline: string;
  status: 'active' | 'closed';
  applicantsCount: number;
}

export interface TeamMemberPermissions {
  manageCourses: boolean;
  manageTraining: boolean;
  manageCareers: boolean;
  viewAnalytics: boolean;
  manageCertificates: boolean;
  manageTeam?: boolean;
}

export interface TeamMemberItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  role: string;
  isSuperAdmin: boolean;
  isRootSuperAdmin?: boolean;
  isTeamMember: boolean;
  teamStatus: 'active' | 'suspended';
  permissions: TeamMemberPermissions;
  avatar?: string;
  createdAt: string;
}

type TabType = 'overview' | 'courses' | 'training' | 'careers' | 'team' | 'coupons';

export default function SuperAdminDashboard() {
  const { user, token, isLoading, isAdmin, logout, changeFirstPassword } = useAuth();

  // Role-Based Granular Permissions
  const isSuper = Boolean(user && isSuperAdminEmail(user.email) && user.teamStatus !== 'suspended');
  const isSuspended = user?.teamStatus === 'suspended';
  const isStaffAdmin = Boolean(
    user &&
    (
      user.role === 'admin' ||
      user.isTeamMember ||
      Boolean(user.department) ||
      Boolean(user.permissions?.manageCourses) ||
      Boolean(user.permissions?.manageTraining) ||
      Boolean(user.permissions?.manageCareers) ||
      Boolean(user.permissions?.manageTeam) ||
      Boolean(user.permissions?.viewAnalytics)
    )
  );

  const isHRTeam = Boolean(
    user &&
    !isSuspended &&
    (
      (user.department && user.department.toLowerCase().includes('hr')) ||
      Boolean(user.permissions?.manageTeam)
    )
  );

  const canManageCourses = !isSuspended && (isSuper || Boolean(user?.permissions?.manageCourses));
  const canManageTraining = !isSuspended && (isSuper || Boolean(user?.permissions?.manageTraining));
  const canManageCareers = !isSuspended && (isSuper || Boolean(user?.permissions?.manageCareers));
  const canViewAnalytics = !isSuspended && (isSuper || Boolean(user?.permissions?.viewAnalytics));
  const canManageCertificates = !isSuspended && (isSuper || Boolean(user?.permissions?.manageCertificates));
  const canManageTeam = !isSuspended && (isSuper || isHRTeam); // aryar0779@gmail.com / Super Admins and HR Team
  const canManageCoupons = !isSuspended && (isSuper || Boolean(user?.permissions?.manageCourses));

  const hasAnyAccess = isSuper || canManageCourses || canManageTraining || canManageCareers || canViewAnalytics || canManageCertificates || canManageTeam || canManageCoupons;

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Ensure active tab matches what the user is permitted to see
  useEffect(() => {
    const isTabPermitted = (tab: TabType): boolean => {
      if (tab === 'overview') return canViewAnalytics;
      if (tab === 'courses') return canManageCourses;
      if (tab === 'training') return canManageTraining;
      if (tab === 'careers') return canManageCareers;
      if (tab === 'team') return canManageTeam;
      if (tab === 'coupons') return canManageCoupons;
      return false;
    };

    if (!isTabPermitted(activeTab)) {
      if (canViewAnalytics) setActiveTab('overview');
      else if (canManageCourses) setActiveTab('courses');
      else if (canManageTraining) setActiveTab('training');
      else if (canManageCareers) setActiveTab('careers');
      else if (canManageTeam) setActiveTab('team');
      else if (canManageCoupons) setActiveTab('coupons');
    }
  }, [activeTab, canViewAnalytics, canManageCourses, canManageTraining, canManageCareers, canManageTeam, canManageCoupons]);

  // Data States
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [trainingPrograms, setTrainingPrograms] = useState<TrainingItem[]>([]);
  const [careers, setCareers] = useState<CareerItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);

  // Loading States
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Coupon Specific Filters
  const [couponDiscountFilter, setCouponDiscountFilter] = useState<'all' | 'percentage' | 'fixed'>('all');
  const [couponApplicableFilter, setCouponApplicableFilter] = useState<'all' | 'courses' | 'training'>('all');
  const [couponStatusFilter, setCouponStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [copiedCouponId, setCopiedCouponId] = useState<string | null>(null);

  // Feedback Notification
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals States
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);

  const [trainingModalOpen, setTrainingModalOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState<TrainingItem | null>(null);

  const [careerModalOpen, setCareerModalOpen] = useState(false);
  const [editingCareer, setEditingCareer] = useState<CareerItem | null>(null);

  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);

  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);

  // Schedule Live / Go Live Modal State
  const [scheduleLiveModalOpen, setScheduleLiveModalOpen] = useState(false);

  // Refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Forced First Login Password Change State
  const [firstPassValue, setFirstPassValue] = useState('');
  const [firstPassConfirm, setFirstPassConfirm] = useState('');
  const [firstPassError, setFirstPassError] = useState<string | null>(null);
  const [firstPassSubmitting, setFirstPassSubmitting] = useState(false);

  const handleFirstLoginPasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFirstPassError(null);

    if (!firstPassValue || firstPassValue.length < 6) {
      setFirstPassError('New permanent password must be at least 6 characters long.');
      return;
    }

    if (firstPassValue !== firstPassConfirm) {
      setFirstPassError('Passwords do not match. Please re-enter your password.');
      return;
    }

    try {
      setFirstPassSubmitting(true);
      const success = await changeFirstPassword(firstPassValue);
      if (success) {
        setNotice({ type: 'success', text: 'Password saved.' });
      } else {
        setFirstPassError('Failed to save permanent password. Please try again.');
      }
    } catch (err: any) {
      setFirstPassError(err.message || 'Error updating password.');
    } finally {
      setFirstPassSubmitting(false);
    }
  };

  // Auto-hide toast notification after 4s
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notice]);

  // Fetch only data that the current user has permission to access
  const fetchData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const promises: Promise<any>[] = [];
      const keys: string[] = [];

      if (canManageCourses || canViewAnalytics) {
        keys.push('courses');
        promises.push(
          fetch('/api/admin/courses', { headers })
            .then((r) => r.json())
            .catch(() => ({ success: false }))
        );
      }
      if (canManageTraining || canViewAnalytics) {
        keys.push('training');
        promises.push(
          fetch('/api/admin/training-internships', { headers })
            .then((r) => r.json())
            .catch(() => ({ success: false }))
        );
      }
      if (canManageCareers || canViewAnalytics) {
        keys.push('careers');
        promises.push(
          fetch('/api/admin/careers', { headers })
            .then((r) => r.json())
            .catch(() => ({ success: false }))
        );
      }
      if (canManageTeam) {
        keys.push('team');
        promises.push(
          fetch('/api/admin/team', { headers })
            .then((r) => r.json())
            .catch(() => ({ success: false }))
        );
      }
      if (canManageCoupons || isSuper) {
        keys.push('coupons');
        promises.push(
          fetch('/api/admin/coupons', { headers })
            .then((r) => r.json())
            .catch(() => ({ success: false }))
        );
      }

      const results = await Promise.all(promises);
      results.forEach((res, i) => {
        const key = keys[i];
        if (res && res.success) {
          if (key === 'courses') setCourses(res.courses || []);
          if (key === 'training') setTrainingPrograms(res.programs || []);
          if (key === 'careers') setCareers(res.careers || []);
          if (key === 'team') setTeamMembers(res.teamMembers || []);
          if (key === 'coupons') setCoupons(res.coupons || []);
        }
      });
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'Failed to fetch dashboard data' });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchData();
      setNotice({ type: 'success', text: 'Dashboard data refreshed.' });
    } catch {
      setNotice({ type: 'error', text: 'Failed to refresh data' });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (token && (isSuper || isStaffAdmin)) {
      fetchData();
    }
  }, [token, isSuper, isStaffAdmin, canManageCourses, canManageTraining, canManageCareers, canManageTeam, canManageCoupons, canViewAnalytics]);

  // Metric Computations
  const metrics = useMemo(() => {
    const totalCourses = courses.length;
    const activeCourses = courses.filter((c) => c.status === 'active').length;
    const totalStudentsEnrolled = courses.reduce((acc, c) => acc + (c.enrolledCount || 0), 0);

    const totalPrograms = trainingPrograms.length;
    const activeInternships = trainingPrograms.filter((t) => t.type === 'internship' && t.status === 'open').length;
    const totalTrainingApplicants = trainingPrograms.reduce((acc, t) => acc + (t.applicantsCount || 0), 0);

    const totalJobs = careers.length;
    const activeJobs = careers.filter((c) => c.status === 'active').length;
    const totalCareerApplicants = careers.reduce((acc, c) => acc + (c.applicantsCount || 0), 0);

    const totalTeam = teamMembers.length;
    const activeTeam = teamMembers.filter((m) => m.teamStatus === 'active').length;

    return {
      totalCourses,
      activeCourses,
      totalStudentsEnrolled,
      totalPrograms,
      activeInternships,
      totalTrainingApplicants,
      totalJobs,
      activeJobs,
      totalCareerApplicants,
      totalTeam,
      activeTeam,
    };
  }, [courses, trainingPrograms, careers, teamMembers]);

  // Filtered Course Records
  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.instructor.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = filterCategory === 'all' || c.category === filterCategory;
      const matchStat = filterStatus === 'all' || c.status === filterStatus;
      return matchSearch && matchCat && matchStat;
    });
  }, [courses, searchQuery, filterCategory, filterStatus]);

  // Filtered Training Programs
  const filteredTraining = useMemo(() => {
    return trainingPrograms.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.domain.toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = filterCategory === 'all' || t.type === filterCategory;
      const matchStat = filterStatus === 'all' || t.status === filterStatus;
      return matchSearch && matchType && matchStat;
    });
  }, [trainingPrograms, searchQuery, filterCategory, filterStatus]);

  // Filtered Career Openings
  const filteredCareers = useMemo(() => {
    return careers.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDept = filterCategory === 'all' || c.department === filterCategory;
      const matchStat = filterStatus === 'all' || c.status === filterStatus;
      return matchSearch && matchDept && matchStat;
    });
  }, [careers, searchQuery, filterCategory, filterStatus]);

  // Filtered Team Members
  const filteredTeam = useMemo(() => {
    return teamMembers.filter((m) => {
      const matchSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.phone && m.phone.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchDept = filterCategory === 'all' || m.department.toLowerCase().includes(filterCategory.toLowerCase());
      const matchStat = filterStatus === 'all' || m.teamStatus === filterStatus;
      return matchSearch && matchDept && matchStat;
    });
  }, [teamMembers, searchQuery, filterCategory, filterStatus]);

  // Filtered Coupons
  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      const matchSearch =
        !searchQuery ||
        c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchType =
        couponDiscountFilter === 'all' || c.discountType === couponDiscountFilter;
      const matchApplicable =
        couponApplicableFilter === 'all' || c.applicableTo === couponApplicableFilter;
      const matchStatus =
        couponStatusFilter === 'all' ||
        (couponStatusFilter === 'active' && c.isActive) ||
        (couponStatusFilter === 'inactive' && !c.isActive);
      return matchSearch && matchType && matchApplicable && matchStatus;
    });
  }, [coupons, searchQuery, couponDiscountFilter, couponApplicableFilter, couponStatusFilter]);

  // Course Actions
  const handleSaveCourse = async (courseData: Partial<CourseItem>) => {
    if (!token) return;
    try {
      const method = editingCourse ? 'PUT' : 'POST';
      const body = editingCourse ? { id: editingCourse.id, ...courseData } : courseData;

      const res = await fetch('/api/admin/courses', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: data.message || 'Course saved.' });
        setCourseModalOpen(false);
        setEditingCourse(null);
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to save course' });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCourse = async (id: string, title: string) => {
    if (!token || !confirm(`Are you sure you want to delete course "${title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/courses?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: 'Course deleted.' });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // Training & Internship Actions
  const handleSaveTraining = async (progData: Partial<TrainingItem>) => {
    if (!token) return;
    try {
      const method = editingTraining ? 'PUT' : 'POST';
      const body = editingTraining ? { id: editingTraining.id, ...progData } : progData;

      const res = await fetch('/api/admin/training-internships', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: data.message || 'Program saved.' });
        setTrainingModalOpen(false);
        setEditingTraining(null);
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to save program' });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteTraining = async (id: string, title: string) => {
    if (!token || !confirm(`Are you sure you want to delete program "${title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/training-internships?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: 'Program deleted.' });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // Career Actions
  const handleSaveCareer = async (careerData: Partial<CareerItem>) => {
    if (!token) return;
    try {
      const method = editingCareer ? 'PUT' : 'POST';
      const body = editingCareer ? { id: editingCareer.id, ...careerData } : careerData;

      const res = await fetch('/api/admin/careers', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: data.message || 'Career opening saved.' });
        setCareerModalOpen(false);
        setEditingCareer(null);
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to save career' });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCareer = async (id: string, title: string) => {
    if (!token || !confirm(`Are you sure you want to delete job opening "${title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/careers?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: 'Job opening deleted.' });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // Team Member Actions (Super Admin strictly guarded)
  const handleSaveTeamMember = async (memberData: any) => {
    if (!token) {
      const msg = 'Authentication session expired. Please log in again.';
      setNotice({ type: 'error', text: msg });
      throw new Error(msg);
    }
    try {
      const isEditing = Boolean(editingMember);
      const method = isEditing ? 'PUT' : 'POST';
      const body = isEditing ? { id: editingMember?.id, ...memberData } : memberData;

      const res = await fetch('/api/admin/team', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch (_jsonErr) {
        throw new Error(`Server returned HTTP ${res.status}: ${res.statusText || 'Unable to parse server response'}`);
      }

      if (!res.ok || !data.success) {
        const errorMsg = data.message || `Failed to save team member (HTTP ${res.status})`;
        setNotice({ type: 'error', text: errorMsg });
        throw new Error(errorMsg);
      }

      setNotice({ type: 'success', text: data.message || 'Team member saved.' });
      setTeamModalOpen(false);
      setEditingMember(null);
      fetchData();
    } catch (err: any) {
      const msg =
        err.message === 'Failed to fetch' || err.message === 'fetch failed'
          ? 'Cannot connect to server. Please check your network or ensure the server is running.'
          : err.message || 'Network error saving team member';
      setNotice({ type: 'error', text: msg });
      throw new Error(msg);
    }
  };

  const handleToggleTeamStatus = async (member: TeamMemberItem) => {
    if (!token) return;
    if (isRootSuperAdminEmail(member.email)) {
      setNotice({ type: 'error', text: 'The root Super Administrator account (aryar0779@gmail.com) cannot be suspended.' });
      return;
    }
    const nextStatus = member.teamStatus === 'active' ? 'suspended' : 'active';

    // Optimistic UI update so the status immediately flips to "Suspended" or "Active"
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, teamStatus: nextStatus } : m))
    );

    try {
      const res = await fetch('/api/admin/team', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: member.id, teamStatus: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: `Account status updated to ${nextStatus}.` });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to update status' });
        fetchData();
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
      fetchData();
    }
  };

  const handleDeleteTeamMember = async (id: string, name: string, email: string) => {
    if (!token) return;
    if (isRootSuperAdminEmail(email)) {
      alert('The root super admin account (aryar0779@gmail.com) cannot be deleted.');
      return;
    }
    if (user?.email && user.email.toLowerCase().trim() === email.toLowerCase().trim()) {
      alert('You cannot delete your own account.');
      return;
    }
    if (
      !confirm(
        `Are you sure you want to permanently remove "${name}" (${email})?\n\nThey will immediately lose access to all administrative features.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/team?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: `Team member "${name}" removed.` });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // Coupon Actions
  const handleSaveCoupon = async (couponData: Partial<CouponItem>) => {
    if (!token) return;
    try {
      const method = editingCoupon ? 'PUT' : 'POST';
      const body = editingCoupon ? { id: editingCoupon.id, ...couponData } : couponData;

      const res = await fetch('/api/admin/coupons', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: data.message || 'Coupon saved.' });
        setCouponModalOpen(false);
        setEditingCoupon(null);
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to save coupon' });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleToggleCouponStatus = async (coupon: CouponItem) => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: coupon.id, isActive: !coupon.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({
          type: 'success',
          text: `Coupon "${coupon.code}" is now ${!coupon.isActive ? 'active' : 'inactive'}.`,
        });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCoupon = async (id: string, code: string) => {
    if (!token || !confirm(`Are you sure you want to delete promo coupon "${code}"?`)) return;
    try {
      const res = await fetch(`/api/admin/coupons?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: `Coupon "${code}" deleted.` });
        fetchData();
      } else {
        setNotice({ type: 'error', text: data.message });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loadingScreen}>
        <BinaryLoadingCircle fullscreen={false} size={44} text="Loading..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.accessScreen}>
        <div className={styles.accessCard}>
          <img
            src="/images/binary-vidya-icon-192.png?v=5"
            alt="Binary Vidya"
            className={styles.accessLogoImg}
          />
          <h2 className={styles.accessTitle}>Sign in to the admin console</h2>
          <p className={styles.accessDesc}>
            Use your staff account to manage courses, training and internship programs, and career openings.
          </p>
          <div className={styles.accessActions}>
            <Link href="/login" className={styles.accessPrimaryBtn}>
              Sign in
            </Link>
            <Link href="/" className={styles.accessSecondaryBtn}>
              Back to the website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user?.mustChangePassword) {
    return (
      <div className={styles.accessScreen}>
        <div className={styles.accessCard}>
          <img
            src="/images/binary-vidya-icon-192.png?v=5"
            alt="Binary Vidya"
            className={styles.accessLogoImg}
          />
          <h2 className={styles.accessTitle}>Set a new password</h2>
          <p className={styles.accessDesc}>
            You signed in with a temporary password. Choose a permanent one to continue to the admin console.
          </p>

          <form onSubmit={handleFirstLoginPasswordChangeSubmit} className={styles.accessForm}>
            {firstPassError && <div className={styles.formError}>{firstPassError}</div>}
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="first-pass-new">
                New password
              </label>
              <input
                id="first-pass-new"
                type="password"
                required
                value={firstPassValue}
                onChange={(e) => setFirstPassValue(e.target.value)}
                placeholder="At least 6 characters"
                className={styles.formInput}
                autoFocus
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="first-pass-confirm">
                Confirm new password
              </label>
              <input
                id="first-pass-confirm"
                type="password"
                required
                value={firstPassConfirm}
                onChange={(e) => setFirstPassConfirm(e.target.value)}
                placeholder="Re-enter your new password"
                className={styles.formInput}
              />
            </div>
            <button type="submit" disabled={firstPassSubmitting} className={styles.accessPrimaryBtn}>
              {firstPassSubmitting ? 'Saving...' : 'Save password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!isSuper && !isStaffAdmin) {
    return (
      <div className={styles.accessScreen}>
        <div className={styles.accessCard}>
          <img
            src="/images/binary-vidya-icon-192.png?v=5"
            alt="Binary Vidya"
            className={styles.accessLogoImg}
          />
          <h2 className={styles.accessTitle}>This account is not a staff account</h2>
          <p className={styles.accessDesc}>
            You are signed in as <strong>{user.email}</strong>, which does not have admin access.
          </p>
          <div className={styles.accessActions}>
            <button onClick={logout} className={styles.accessPrimaryBtn}>
              Sign out and switch account
            </button>
            <Link href="/my-learning" className={styles.accessSecondaryBtn}>
              Go to my learning
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className={styles.accessScreen}>
        <div className={styles.accessCard}>
          <img
            src="/images/binary-vidya-icon-192.png?v=5"
            alt="Binary Vidya"
            className={styles.accessLogoImg}
          />
          <h2 className={styles.accessTitle}>Your staff access is suspended</h2>
          <p className={styles.accessDesc}>
            The staff account <strong>{user.email}</strong> has been suspended by a super admin. Contact management to restore access.
          </p>
          <div className={styles.accessActions}>
            <button onClick={logout} className={styles.accessPrimaryBtn}>
              Sign out
            </button>
            <Link href="/" className={styles.accessSecondaryBtn}>
              Back to the website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hasAnyAccess) {
    return (
      <div className={styles.accessScreen}>
        <div className={styles.accessCard}>
          <img
            src="/images/binary-vidya-icon-192.png?v=5"
            alt="Binary Vidya"
            className={styles.accessLogoImg}
          />
          <h2 className={styles.accessTitle}>No sections assigned yet</h2>
          <p className={styles.accessDesc}>
            The account <strong>{user.email}</strong> is active but has no permissions for courses, training, careers or analytics. Ask a super admin to assign them.
          </p>
          <div className={styles.accessActions}>
            <button onClick={logout} className={styles.accessPrimaryBtn}>
              Sign out
            </button>
            <Link href="/" className={styles.accessSecondaryBtn}>
              Back to the website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const roleLabel = isSuper ? 'Super admin' : user?.department || 'Staff';

  return (
    <div className={styles.superAdminContainer}>
      <header className={styles.topNav}>
        <div className={styles.topNavInner}>
          <div className={styles.brandGroup}>
            <Link href="/" className={styles.brandLogoLink} title="Open the website">
              <img
                src="/images/binary-vidya-icon-192.png?v=5"
                alt="Binary Vidya"
                className={styles.brandLogoImg}
              />
            </Link>
            <span className={styles.brandText}>Admin</span>
          </div>

          <div className={styles.navActions}>
            <Link href="/" className={styles.navLink} target="_blank">
              Website
            </Link>
            <Link href="/sales/dashboard" className={styles.navLink} target="_blank">
              CRM
            </Link>
            <div className={styles.userInfoCol}>
              <span className={styles.userName}>{user?.name || 'Administrator'}</span>
              <span className={styles.userRoleTag}>{roleLabel}</span>
            </div>
            <button onClick={logout} className={styles.logoutBtn} title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.pageBody}>
        <section className={styles.headerBanner}>
          <div>
            <h1 className={styles.headerTitle}>{isSuper ? 'Admin console' : `${user?.department || 'Staff'} console`}</h1>
            <p className={styles.headerSubtitle}>
              {isSuper
                ? 'Courses, training and internship programs, careers, staff access and coupons.'
                : `Sections assigned to the ${user?.department || 'staff'} team.`}
            </p>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              onClick={handleRefresh}
              className={styles.secondaryBtn}
              title="Reload all data"
              disabled={isRefreshing}
            >
              <RefreshCw size={14} className={isRefreshing ? styles.spinning : ''} />
              <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => setScheduleLiveModalOpen(true)}
              className={styles.primaryActionBtn}
              title="Schedule a live class or start one now"
            >
              <Radio size={15} />
              <span>Schedule or go live</span>
            </button>
          </div>
        </section>

        <section className={styles.metricsGrid}>
          {(canManageCourses || canViewAnalytics) && (
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Courses</span>
              <span className={styles.metricValue}>{metrics.totalCourses}</span>
              <span className={styles.metricSubtext}>
                {metrics.activeCourses} active, {metrics.totalStudentsEnrolled} enrolled
              </span>
            </div>
          )}

          {(canManageTraining || canViewAnalytics) && (
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Training and internships</span>
              <span className={styles.metricValue}>{metrics.totalPrograms}</span>
              <span className={styles.metricSubtext}>
                {metrics.activeInternships} open, {metrics.totalTrainingApplicants} applicants
              </span>
            </div>
          )}

          {(canManageCareers || canViewAnalytics) && (
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Job openings</span>
              <span className={styles.metricValue}>{metrics.totalJobs}</span>
              <span className={styles.metricSubtext}>
                {metrics.activeJobs} active, {metrics.totalCareerApplicants} applications
              </span>
            </div>
          )}

          {canManageTeam && (
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Staff</span>
              <span className={styles.metricValue}>{metrics.totalTeam}</span>
              <span className={styles.metricSubtext}>{metrics.activeTeam} active</span>
            </div>
          )}

          {(canManageCoupons || isSuper) && (
            <div className={styles.metricCard}>
              <span className={styles.metricLabel}>Active coupons</span>
              <span className={styles.metricValue}>{coupons.filter((c) => c.isActive).length}</span>
              <span className={styles.metricSubtext}>
                {coupons.length} total, used {coupons.reduce((acc, c) => acc + (c.usageCount || 0), 0)} times
              </span>
            </div>
          )}
        </section>

        <nav className={styles.tabsContainer} aria-label="Admin sections">
          {canViewAnalytics && (
            <button
              onClick={() => {
                setActiveTab('overview');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.tabBtnActive : ''}`}
            >
              Overview
            </button>
          )}

          {canManageCourses && (
            <button
              onClick={() => {
                setActiveTab('courses');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'courses' ? styles.tabBtnActive : ''}`}
            >
              Courses
              <span className={styles.tabCountPill}>{courses.length}</span>
            </button>
          )}

          {canManageTraining && (
            <button
              onClick={() => {
                setActiveTab('training');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'training' ? styles.tabBtnActive : ''}`}
            >
              Training and internships
              <span className={styles.tabCountPill}>{trainingPrograms.length}</span>
            </button>
          )}

          {canManageCareers && (
            <button
              onClick={() => {
                setActiveTab('careers');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'careers' ? styles.tabBtnActive : ''}`}
            >
              Careers
              <span className={styles.tabCountPill}>{careers.length}</span>
            </button>
          )}

          {canManageTeam && (
            <button
              onClick={() => {
                setActiveTab('team');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'team' ? styles.tabBtnActive : ''}`}
            >
              Staff and access
              <span className={styles.tabCountPill}>{teamMembers.length}</span>
            </button>
          )}

          {canManageCoupons && (
            <button
              onClick={() => {
                setActiveTab('coupons');
                setSearchQuery('');
                setFilterCategory('all');
                setFilterStatus('all');
              }}
              className={`${styles.tabBtn} ${activeTab === 'coupons' ? styles.tabBtnActive : ''}`}
            >
              Coupons
              <span className={styles.tabCountPill}>{coupons.length}</span>
            </button>
          )}

          <Link
            href="/sales/domains"
            target="_blank"
            className={styles.tabBtn}
            title="Edit the domains offered on the internship form"
          >
            Internship domains
            <ExternalLink size={13} />
          </Link>
        </nav>

        {/* Overview */}
        {activeTab === 'overview' && canViewAnalytics && (
          <div className={styles.overviewGrid}>
            {canManageCourses && (
              <div className={styles.panel}>
                <div className={styles.panelHeader}>
                  <h3 className={styles.panelTitle}>Courses</h3>
                  <button onClick={() => setActiveTab('courses')} className={styles.textLink}>
                    View all ({courses.length})
                  </button>
                </div>
                <ul className={styles.rowList}>
                  {courses.slice(0, 4).map((c) => (
                    <li key={c.id} className={styles.rowItem}>
                      <div>
                        <div className={styles.rowTitle}>{c.title}</div>
                        <div className={styles.rowMeta}>
                          {c.category} · {c.duration} · ₹{c.price.toLocaleString()}
                        </div>
                      </div>
                      <span className={`${styles.statusBadge} ${c.status === 'active' ? styles.statusActive : styles.statusDraft}`}>
                        {c.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {canManageTraining && (
              <div className={styles.panel}>
                <div className={styles.panelHeader}>
                  <h3 className={styles.panelTitle}>Training and internships</h3>
                  <button onClick={() => setActiveTab('training')} className={styles.textLink}>
                    View all ({trainingPrograms.length})
                  </button>
                </div>
                <ul className={styles.rowList}>
                  {trainingPrograms.slice(0, 4).map((t) => (
                    <li key={t.id} className={styles.rowItem}>
                      <div>
                        <div className={styles.rowTitle}>{t.title}</div>
                        <div className={styles.rowMeta}>
                          {t.domain} · {t.mode} · {t.duration}
                        </div>
                      </div>
                      <span className={`${styles.statusBadge} ${t.status === 'open' ? styles.statusActive : styles.statusClosed}`}>
                        {t.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {canManageCareers && (
              <div className={`${styles.panel} ${styles.panelWide}`}>
                <div className={styles.panelHeader}>
                  <h3 className={styles.panelTitle}>Job openings</h3>
                  <button onClick={() => setActiveTab('careers')} className={styles.textLink}>
                    View all ({careers.length})
                  </button>
                </div>
                <ul className={styles.rowList}>
                  {careers.slice(0, 4).map((job) => (
                    <li key={job.id} className={styles.rowItem}>
                      <div>
                        <div className={styles.rowTitle}>{job.title}</div>
                        <div className={styles.rowMeta}>
                          {job.department} · {job.location} · {job.salary} · {job.applicantsCount} applicants
                        </div>
                      </div>
                      <span className={`${styles.statusBadge} ${job.status === 'active' ? styles.statusActive : styles.statusClosed}`}>
                        {job.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!canManageCourses && !canManageTraining && !canManageCareers && (
              <div className={`${styles.panel} ${styles.panelWide}`}>
                <h3 className={styles.panelTitle}>Overview</h3>
                <p className={styles.panelText}>
                  You have view-only access to the figures above. Ask a super admin if you need to edit courses, programs or careers.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COURSES MANAGEMENT */}
        {activeTab === 'courses' && canManageCourses && (
          <div>
            {/* Filter & Search Toolbar */}
            <div className={styles.controlBar}>
              <div className={styles.searchBox}>
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  placeholder="Search courses by title, instructor, category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <select
                  className={styles.filterSelect}
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Artificial Intelligence">Artificial Intelligence</option>
                  <option value="Cloud & DevOps">Cloud & DevOps</option>
                  <option value="Computer Science Core">Computer Science Core</option>
                </select>

                <select
                  className={styles.filterSelect}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active (Published)</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>

                {canManageCourses && (
                  <button
                    onClick={() => {
                      setEditingCourse(null);
                      setCourseModalOpen(true);
                    }}
                    className={styles.primaryActionBtn}
                  >
                    <Plus size={16} /> Add course
                  </button>
                )}
              </div>
            </div>

            {/* Courses Table */}
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Category</th>
                    <th>Level</th>
                    <th>Duration</th>
                    <th className={styles.numCol}>Price</th>
                    <th className={styles.numCol}>Enrolled</th>
                    <th>Status</th>
                    <th className={styles.numCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className={styles.emptyState}>
                          <div className={styles.emptyStateTitle}>No courses found</div>
                          <p>Change the search or filters, or add a course.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map((c) => (
                      <tr key={c.id}>
                        <td className={styles.titleCell}>
                          <div className={styles.titleCol}>
                            <span>{c.title}</span>
                            <span className={styles.subDesc}>{c.description}</span>
                            <span className={styles.cellMeta}>Instructor: {c.instructor}</span>
                          </div>
                        </td>
                        <td>
                          {c.category}
                        </td>
                        <td>
                          {c.level}
                        </td>
                        <td>{c.duration}</td>
                        <td className={styles.numCol}>
                          {c.price === 0 ? 'Free' : `₹${c.price.toLocaleString()}`}
                        </td>
                        <td className={styles.numCol}>{c.enrolledCount}</td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${
                              c.status === 'active'
                                ? styles.statusActive
                                : c.status === 'draft'
                                ? styles.statusDraft
                                : styles.statusClosed
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className={styles.numCol}>
                          <div className={styles.actionBtnGroup}>
                            {canManageCourses && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingCourse(c);
                                    setCourseModalOpen(true);
                                  }}
                                  className={styles.editRowBtn}
                                  title="Edit Course"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteCourse(c.id, c.title)}
                                  className={styles.deleteRowBtn}
                                  title="Delete course"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: TRAINING & INTERNSHIP MANAGEMENT */}
        {activeTab === 'training' && canManageTraining && (
          <div>
            {/* Filter & Search Toolbar */}
            <div className={styles.controlBar}>
              <div className={styles.searchBox}>
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  placeholder="Search training & internship by domain, title, eligibility..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <select
                  className={styles.filterSelect}
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Types</option>
                  <option value="internship">Internship</option>
                  <option value="training">Industrial Training</option>
                  <option value="bootcamp">Bootcamp</option>
                </select>

                <select
                  className={styles.filterSelect}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open (Accepting)</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="closed">Closed</option>
                </select>

                {canManageTraining && (
                  <button
                    onClick={() => {
                      setEditingTraining(null);
                      setTrainingModalOpen(true);
                    }}
                    className={styles.primaryActionBtn}
                  >
                    <Plus size={16} /> Add program
                  </button>
                )}
              </div>
            </div>

            {/* Programs Table */}
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Type</th>
                    <th>Mode and schedule</th>
                    <th>Duration</th>
                    <th className={styles.numCol}>Fee</th>
                    <th>Eligibility</th>
                    <th>Status</th>
                    <th className={styles.numCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTraining.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className={styles.emptyState}>
                          <div className={styles.emptyStateTitle}>No programs found</div>
                          <p>Change the search or filters, or add a program.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTraining.map((t) => (
                      <tr key={t.id}>
                        <td className={styles.titleCell}>
                          <div className={styles.thumbRow}>
                            {t.thumbnail ? (
                              <img src={t.thumbnail} alt="" className={styles.rowThumb} />
                            ) : (
                              <div className={styles.rowThumb} />
                            )}
                            <div className={styles.titleCol}>
                              <span>{t.title}</span>
                              {t.subtitle && <span className={styles.subDesc}>{t.subtitle}</span>}
                              <span className={styles.cellMeta}>Track: {t.track || t.domain}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={styles.capitalize}>{t.type}</span>
                        </td>
                        <td>
                          <div className={styles.titleCol}>
                            <span className={styles.cellPlain}>{t.schedule?.badge || 'Weekend Batches'}</span>
                            <span className={`${styles.cellMeta} ${styles.capitalize}`}>{t.mode}</span>
                          </div>
                        </td>
                        <td>{t.duration}</td>
                        <td className={styles.numCol}>
                          <div className={styles.titleCol}>
                            <span>
                              ₹{t.trainingPrice ? t.trainingPrice.toLocaleString('en-IN') : '2,400'}
                              {t.originalPrice ? (
                                <span className={styles.strikePrice}>₹{t.originalPrice.toLocaleString('en-IN')}</span>
                              ) : null}
                            </span>
                            <span className={styles.cellMeta}>2-month internship: free</span>
                          </div>
                        </td>
                        <td className={styles.eligibilityCell}>{t.eligibility}</td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${
                              t.status === 'open'
                                ? styles.statusActive
                                : t.status === 'ongoing'
                                ? styles.statusDraft
                                : styles.statusClosed
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className={styles.numCol}>
                          <div className={styles.actionBtnGroup}>
                            {canManageTraining && (
                              <button
                                onClick={() => {
                                  setEditingTraining(t);
                                  setTrainingModalOpen(true);
                                }}
                                className={styles.editRowBtn}
                                title="Edit Program Details"
                              >
                                Edit
                              </button>
                            )}

                            <Link
                              href="/training-and-internship"
                              target="_blank"
                              className={styles.editRowBtn}
                              title="Open the public page"
                            >
                              View <ExternalLink size={12} />
                            </Link>

                            {canManageTraining && (
                              <button
                                onClick={() => handleDeleteTraining(t.id, t.title)}
                                className={styles.deleteRowBtn}
                                title="Delete program"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: CAREERS MANAGEMENT */}
        {activeTab === 'careers' && canManageCareers && (
          <div>
            {/* Filter & Search Toolbar */}
            <div className={styles.controlBar}>
              <div className={styles.searchBox}>
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  placeholder="Search careers by title, department, location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <select
                  className={styles.filterSelect}
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Departments</option>
                  <option value="Curriculum & Instruction">Curriculum & Instruction</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Student Operations">Student Operations</option>
                </select>

                <select
                  className={styles.filterSelect}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active (Open)</option>
                  <option value="closed">Closed</option>
                </select>

                {canManageCareers && (
                  <button
                    onClick={() => {
                      setEditingCareer(null);
                      setCareerModalOpen(true);
                    }}
                    className={styles.primaryActionBtn}
                  >
                    <Plus size={16} /> Add job opening
                  </button>
                )}
              </div>
            </div>

            {/* Careers Table */}
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Job</th>
                    <th>Type and location</th>
                    <th>Experience</th>
                    <th>Pay</th>
                    <th className={styles.numCol}>Applicants</th>
                    <th>Status</th>
                    <th className={styles.numCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCareers.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <div className={styles.emptyState}>
                          <div className={styles.emptyStateTitle}>No job openings found</div>
                          <p>Change the search or filters, or add a job opening.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCareers.map((job) => (
                      <tr key={job.id}>
                        <td className={styles.titleCell}>
                          <div className={styles.titleCol}>
                            <span>{job.title}</span>
                            <span className={styles.cellMeta}>{job.department}</span>
                            <span className={styles.subDesc}>{job.description}</span>
                          </div>
                        </td>
                        <td>
                          <div className={styles.titleCol}>
                            <span className={`${styles.cellPlain} ${styles.capitalize}`}>{job.employmentType}</span>
                            <span className={styles.cellMeta}>{job.location}</span>
                          </div>
                        </td>
                        <td>{job.experience}</td>
                        <td>{job.salary}</td>
                        <td className={styles.numCol}>{job.applicantsCount}</td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${
                              job.status === 'active' ? styles.statusActive : styles.statusClosed
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className={styles.numCol}>
                          <div className={styles.actionBtnGroup}>
                            {canManageCareers && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingCareer(job);
                                    setCareerModalOpen(true);
                                  }}
                                  className={styles.editRowBtn}
                                  title="Edit Job"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteCareer(job.id, job.title)}
                                  className={styles.deleteRowBtn}
                                  title="Delete job opening"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: TEAM & PERMISSIONS MANAGEMENT (SUPER ADMIN STRICT GUARD) */}
        {activeTab === 'team' && canManageTeam && (
          <div>
            {/* Sales vs Admin Separation Banner */}
            <div className={styles.infoNote}>
              <p>
                This list covers admins and department staff (HR, content, operations, mentors). Sales and CRM agents are
                managed in the sales console.
              </p>
              <a href="/sales/team" target="_blank" rel="noreferrer" className={styles.textLink}>
                Open sales team <ExternalLink size={12} />
              </a>
            </div>

            {/* Filter & Search Toolbar */}
            <div className={styles.controlBar}>
              <div className={styles.searchBox}>
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  placeholder="Search team members by name, email, department, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <select
                  className={styles.filterSelect}
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Departments</option>
                  <option value="HR">HR Team</option>
                  <option value="Content">Content Team</option>
                  <option value="Operations">Operations Team</option>
                  <option value="Mentor">Instructors & Mentors</option>
                </select>

                <select
                  className={styles.filterSelect}
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Staff</option>
                  <option value="suspended">Suspended Staff</option>
                </select>

                <button
                  onClick={() => {
                    setEditingMember(null);
                    setTeamModalOpen(true);
                  }}
                  className={styles.primaryActionBtn}
                >
                  <UserPlus size={16} /> Add staff member
                </button>
              </div>
            </div>

            {/* Team Members Table */}
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Department</th>
                    <th>Permissions</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th className={styles.numCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeam.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <div className={styles.emptyState}>
                          <div className={styles.emptyStateTitle}>No staff members found</div>
                          <p>Add HR, content, operations or mentor staff with the button above.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTeam.map((member) => {
                      const deptLower = (member.department || '').toLowerCase();
                      return (
                        <tr key={member.id}>
                          <td>
                            <div className={styles.teamNameCol}>
                              <span className={styles.teamNameText}>
                                {member.name}
                                {member.isSuperAdmin && <span className={styles.roleTag}>Super admin</span>}
                              </span>
                              <span className={styles.teamEmailText}>{member.email}</span>
                              {member.phone && <span className={styles.teamPhoneText}>{member.phone}</span>}
                            </div>
                          </td>

                          <td>{member.department || 'Operations'}</td>

                          <td>
                            <div className={styles.permPillList}>
                              {member.isSuperAdmin ? (
                                <span className={member.teamStatus === 'suspended' ? styles.permAllSuspended : styles.permAll}>
                                  {member.teamStatus === 'suspended'
                                    ? 'Access suspended'
                                    : member.isRootSuperAdmin
                                    ? 'Full access (root)'
                                    : 'Full access'}
                                </span>
                              ) : (
                                <>
                                  <span className={`${styles.permPill} ${member.permissions?.manageCourses ? styles.permPillGranted : styles.permPillDenied}`}>
                                    Courses
                                  </span>
                                  <span className={`${styles.permPill} ${member.permissions?.manageTraining ? styles.permPillGranted : styles.permPillDenied}`}>
                                    Training
                                  </span>
                                  <span className={`${styles.permPill} ${member.permissions?.manageCareers ? styles.permPillGranted : styles.permPillDenied}`}>
                                    Careers
                                  </span>
                                  <span className={`${styles.permPill} ${member.permissions?.viewAnalytics ? styles.permPillGranted : styles.permPillDenied}`}>
                                    Analytics
                                  </span>
                                  <span className={`${styles.permPill} ${member.permissions?.manageCertificates ? styles.permPillGranted : styles.permPillDenied}`}>
                                    Certificates
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          <td>
                            {member.teamStatus === 'suspended' ? (
                              <span className={`${styles.statusBadge} ${styles.statusClosed}`}>Suspended</span>
                            ) : (
                              <span className={`${styles.statusBadge} ${styles.statusActive}`}>Active</span>
                            )}
                          </td>

                          <td>
                            <span className={styles.cellMuted}>
                              {member.createdAt ? new Date(member.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
                            </span>
                          </td>

                          <td className={styles.numCol}>
                            <div className={styles.actionBtnGroup}>
                              {(!member.isSuperAdmin || isSuper) && (
                                <button
                                  onClick={() => {
                                    setEditingMember(member);
                                    setTeamModalOpen(true);
                                  }}
                                  className={styles.editRowBtn}
                                  title="Edit permissions and access"
                                >
                                  Edit
                                </button>
                              )}

                              {!member.isRootSuperAdmin && (!member.isSuperAdmin || isSuper) && member.email.toLowerCase() !== (user?.email || '').toLowerCase() && (
                                <>
                                  <button
                                    onClick={() => handleToggleTeamStatus(member)}
                                    className={styles.editRowBtn}
                                    title={member.teamStatus === 'suspended' ? 'Activate account' : 'Suspend account'}
                                  >
                                    {member.teamStatus === 'suspended' ? 'Activate' : 'Suspend'}
                                  </button>

                                  <button
                                    onClick={() => handleDeleteTeamMember(member.id, member.name, member.email)}
                                    className={styles.deleteRowBtn}
                                    title={member.isSuperAdmin ? 'Delete super admin account' : 'Remove staff member permanently'}
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: PROMOTIONAL COUPONS & DISCOUNTS */}
        {activeTab === 'coupons' && canManageCoupons && (
          <div>
            {/* Header / Filter Toolbar */}
            <div className={styles.controlBar}>
              <div className={styles.searchBox}>
                <Search size={16} aria-hidden />
                <input
                  type="text"
                  placeholder="Search code or description"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <select
                  value={couponDiscountFilter}
                  onChange={(e: any) => setCouponDiscountFilter(e.target.value)}
                  className={styles.filterSelect}
                >
                  <option value="all">All discount types</option>
                  <option value="percentage">Percentage off</option>
                  <option value="fixed">Fixed amount (₹) off</option>
                </select>

                <select
                  value={couponApplicableFilter}
                  onChange={(e: any) => setCouponApplicableFilter(e.target.value)}
                  className={styles.filterSelect}
                >
                  <option value="all">Courses and training</option>
                  <option value="courses">Courses only</option>
                  <option value="training">Training only</option>
                </select>

                <select
                  value={couponStatusFilter}
                  onChange={(e: any) => setCouponStatusFilter(e.target.value)}
                  className={styles.filterSelect}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

                <button
                  onClick={() => {
                    setEditingCoupon(null);
                    setCouponModalOpen(true);
                  }}
                  className={styles.primaryActionBtn}
                >
                  <Plus size={16} /> Add coupon
                </button>
              </div>
            </div>

            {/* Coupons Table */}
            <div className={styles.tableContainer}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Applies to</th>
                    <th>Conditions</th>
                    <th className={styles.numCol}>Uses</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className={styles.numCol}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCoupons.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className={styles.emptyState}>
                          <div className={styles.emptyStateTitle}>No coupons found</div>
                          <p>
                            {searchQuery || couponDiscountFilter !== 'all' || couponApplicableFilter !== 'all' || couponStatusFilter !== 'all'
                              ? 'No coupons match these filters.'
                              : 'No coupons yet. Use "Add coupon" above to create one.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCoupons.map((coupon) => {
                      const isCopied = copiedCouponId === coupon.id;
                      return (
                        <tr key={coupon.id || coupon.code}>
                          <td>
                            <div className={styles.codeRow}>
                              <span className={styles.couponCode}>{coupon.code}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (coupon.code) {
                                    navigator.clipboard.writeText(coupon.code);
                                    setCopiedCouponId(coupon.id || coupon.code);
                                    setTimeout(() => setCopiedCouponId(null), 2000);
                                  }
                                }}
                                className={`${styles.copyBtn} ${isCopied ? styles.copyBtnDone : ''}`}
                                title="Copy coupon code"
                                aria-label="Copy coupon code"
                              >
                                {isCopied ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            </div>
                            {coupon.description && (
                              <span className={styles.subDesc}>{coupon.description}</span>
                            )}
                          </td>

                          <td>
                            <span className={styles.cellPlain}>
                              {coupon.discountType === 'percentage'
                                ? `${coupon.discountValue}% off`
                                : `₹${coupon.discountValue.toLocaleString('en-IN')} off`}
                            </span>
                          </td>

                          <td>
                            {coupon.applicableTo === 'all'
                              ? 'Courses and training'
                              : coupon.applicableTo === 'courses'
                              ? 'Courses only'
                              : 'Training only'}
                          </td>

                          <td>
                            <div className={styles.cellMuted}>
                              <div>Min: {coupon.minOrderAmount ? `₹${coupon.minOrderAmount.toLocaleString('en-IN')}` : 'None'}</div>
                              {coupon.discountType === 'percentage' && coupon.maxDiscountAmount ? (
                                <div>Cap: ₹{coupon.maxDiscountAmount.toLocaleString('en-IN')}</div>
                              ) : null}
                            </div>
                          </td>

                          <td className={styles.numCol}>
                            {coupon.usageCount || 0}
                          </td>

                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleCouponStatus(coupon)}
                              className={`${styles.statusBadge} ${styles.statusToggle} ${coupon.isActive ? styles.statusActive : styles.statusDraft}`}
                              title={coupon.isActive ? 'Click to deactivate' : 'Click to activate'}
                            >
                              {coupon.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>

                          <td>
                            <span className={styles.cellMuted}>
                              {coupon.createdAt
                                ? new Date(coupon.createdAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : 'N/A'}
                            </span>
                          </td>

                          <td className={styles.numCol}>
                            <div className={styles.actionBtnGroup}>
                              <button
                                onClick={() => {
                                  setEditingCoupon(coupon);
                                  setCouponModalOpen(true);
                                }}
                                className={styles.editRowBtn}
                                title="Edit coupon"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => handleDeleteCoupon(coupon.id || '', coupon.code)}
                                className={styles.deleteRowBtn}
                                title="Delete coupon"
                              >
                                Delete

                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* COURSE CREATE/EDIT MODAL */}
      {courseModalOpen && canManageCourses && (
        <CourseFormModal
          course={editingCourse}
          token={token || undefined}
          onClose={() => {
            setCourseModalOpen(false);
            setEditingCourse(null);
          }}
          onSave={handleSaveCourse}
        />
      )}

      {/* TRAINING CREATE/EDIT MODAL */}
      {trainingModalOpen && canManageTraining && (
        <TrainingFormModal
          program={editingTraining}
          token={token || undefined}
          onClose={() => {
            setTrainingModalOpen(false);
            setEditingTraining(null);
          }}
          onSave={handleSaveTraining}
        />
      )}

      {/* CAREER CREATE/EDIT MODAL */}
      {careerModalOpen && canManageCareers && (
        <CareerFormModal
          career={editingCareer}
          onClose={() => {
            setCareerModalOpen(false);
            setEditingCareer(null);
          }}
          onSave={handleSaveCareer}
        />
      )}

      {/* TEAM MEMBER CREATE/EDIT MODAL */}
      {teamModalOpen && canManageTeam && (
        <TeamMemberModal
          member={editingMember}
          onClose={() => {
            setTeamModalOpen(false);
            setEditingMember(null);
          }}
          onSave={handleSaveTeamMember}
        />
      )}

      {/* COUPON CREATE/EDIT MODAL */}
      {couponModalOpen && canManageCoupons && (
        <CouponAdminModal
          isOpen={couponModalOpen}
          onClose={() => {
            setCouponModalOpen(false);
            setEditingCoupon(null);
          }}
          couponToEdit={editingCoupon}
          onSave={handleSaveCoupon}
        />
      )}

      {/* SCHEDULE LIVE / GO LIVE MODAL */}
      <ScheduleLiveModal
        isOpen={scheduleLiveModalOpen}
        onClose={() => setScheduleLiveModalOpen(false)}
        courses={courses}
        trainingPrograms={trainingPrograms}
        instructorName={user?.name || 'Binary Vidya Lead Faculty'}
        instructorEmail={user?.email || 'faculty@binaryvidya.com'}
        onSaved={(session) => {
          setNotice({
            type: 'success',
            text: `Live session "${session.title}" ${session.status === 'live' ? 'started' : 'scheduled'}.`,
          });
        }}
      />

      {/* Toast Notice */}
      {notice && (
        <div
          className={`${styles.toastNotice} ${
            notice.type === 'success' ? styles.toastSuccess : styles.toastError
          }`}
        >
          {notice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// SHARED MEDIA UPLOAD HELPER (CLOUDINARY / LOCAL)
// -------------------------------------------------------------
async function uploadAdminMedia(
  file: File,
  token?: string,
  onStatusChange?: (msg: string) => void
): Promise<{ url: string; originalFilename: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', 'binaryvidya/media');

  if (onStatusChange) onStatusChange('Uploading...');

  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Media file upload failed');
  }

  return {
    url: data.url,
    originalFilename: data.originalFilename || file.name,
  };
}

export interface VideoPptItem {
  id: string;
  title: string;
  videoUrl: string;
  videoName?: string;
  pptUrl: string;
  pptName?: string;
  duration?: string;
}

// -------------------------------------------------------------
// COURSE FORM MODAL COMPONENT (STREAMLINED: TITLE, PRICING, DESC, THUMBNAIL, VIDEOS & PPT CRUD)
// -------------------------------------------------------------
function CourseFormModal({
  course,
  token,
  onClose,
  onSave,
}: {
  course: CourseItem | null;
  token?: string;
  onClose: () => void;
  onSave: (data: Partial<CourseItem>) => void;
}) {
  const [title, setTitle] = useState(course?.title || '');
  const [originalPrice, setOriginalPrice] = useState<number | string>(
    course?.originalPrice !== undefined ? course.originalPrice : (course?.price ? course.price * 2 : 4999)
  );
  const [price, setPrice] = useState<number | string>(
    course?.price !== undefined ? course.price : 1499
  );
  const [description, setDescription] = useState(course?.description || '');

  // Thumbnail state
  const [thumbnail, setThumbnail] = useState(course?.thumbnail || '');
  const [thumbnailStats, setThumbnailStats] = useState<{ orig: string; comp: string; saved: number } | null>(null);
  const [isCompressingMain, setIsCompressingMain] = useState(false);

  // Brochure state
  const [brochureUrl, setBrochureUrl] = useState(course?.brochureUrl || '');
  const [brochureName, setBrochureName] = useState(course?.brochureName || '');
  const [uploadingBrochure, setUploadingBrochure] = useState(false);

  const handleUploadBrochure = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingBrochure(true);
      const uploaded = await uploadAdminMedia(file, token);
      setBrochureUrl(uploaded.url);
      setBrochureName(uploaded.originalFilename || file.name);
    } catch (err: any) {
      alert(err.message || 'Brochure upload failed');
    } finally {
      setUploadingBrochure(false);
    }
  };

  // Videos & Related PPTs state
  const [videos, setVideos] = useState<VideoPptItem[]>(() => {
    if (course?.chapters && course.chapters.length > 0) {
      const flat = course.chapters.flatMap((c, cIdx) =>
        (c.lessons || []).map((l, lIdx) => ({
          id: l.id || `vid_${cIdx}_${lIdx}_${Date.now()}`,
          title: l.title || `Lesson ${lIdx + 1}`,
          videoUrl: l.videoUrl || '',
          videoName: l.videoName || '',
          pptUrl: (l as any).pptUrl || '',
          pptName: (l as any).pptName || '',
          duration: l.duration || '15 Mins',
        }))
      );
      if (flat.length > 0) return flat;
    }
    return [
      {
        id: `vid_1_${Date.now()}`,
        title: 'Lecture 1: Introduction & Architecture',
        videoUrl: '',
        videoName: '',
        pptUrl: '',
        pptName: '',
        duration: '15 Mins',
      },
    ];
  });

  // Uploading trackers
  const [uploadingVideoIdx, setUploadingVideoIdx] = useState<number | null>(null);
  const [uploadingPptIdx, setUploadingPptIdx] = useState<number | null>(null);

  // Handle Thumbnail File
  const handleThumbnailFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsCompressingMain(true);
      const res = await compressThumbnail(file, { maxWidth: 1280, maxHeight: 720, quality: 0.82 });
      setThumbnail(res.dataUrl);
      setThumbnailStats({
        orig: formatBytes(res.originalSize),
        comp: formatBytes(res.compressedSize),
        saved: res.reductionPercentage,
      });
    } catch (err: any) {
      alert(err.message || 'Image compression failed');
    } finally {
      setIsCompressingMain(false);
    }
  };

  // Add Video & PPT Item
  const handleAddVideo = () => {
    setVideos([
      ...videos,
      {
        id: `vid_${videos.length + 1}_${Date.now()}`,
        title: `Lecture ${videos.length + 1}: `,
        videoUrl: '',
        videoName: '',
        pptUrl: '',
        pptName: '',
        duration: '15 Mins',
      },
    ]);
  };

  // Remove Video Item
  const handleRemoveVideo = (idx: number) => {
    if (videos.length <= 1) {
      alert('Course must have at least 1 video lecture.');
      return;
    }
    setVideos(videos.filter((_, i) => i !== idx));
  };

  // Update Item Field
  const handleVideoChange = (idx: number, field: keyof VideoPptItem, val: string) => {
    const updated = [...videos];
    updated[idx] = { ...updated[idx], [field]: val };
    setVideos(updated);
  };

  // Upload Video File
  const handleUploadVideoFile = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingVideoIdx(idx);
      const uploaded = await uploadAdminMedia(file, token);
      const updated = [...videos];
      updated[idx].videoUrl = uploaded.url;
      updated[idx].videoName = uploaded.originalFilename;
      setVideos(updated);
    } catch (err: any) {
      alert(err.message || 'Video upload failed');
    } finally {
      setUploadingVideoIdx(null);
    }
  };

  // Upload PPT File
  const handleUploadPptFile = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingPptIdx(idx);
      const uploaded = await uploadAdminMedia(file, token);
      const updated = [...videos];
      updated[idx].pptUrl = uploaded.url;
      updated[idx].pptName = uploaded.originalFilename;
      setVideos(updated);
    } catch (err: any) {
      alert(err.message || 'PPT/Document upload failed');
    } finally {
      setUploadingPptIdx(null);
    }
  };

  const numOrig = Number(originalPrice) || 0;
  const numFinal = Number(price) || 0;
  const discountAmount = numOrig > numFinal ? numOrig - numFinal : 0;
  const discountPct = numOrig > 0 && discountAmount > 0 ? Math.round((discountAmount / numOrig) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a course title');
      return;
    }
    if (!description.trim()) {
      alert('Please enter a course description');
      return;
    }

    onSave({
      title: title.trim(),
      originalPrice: numOrig,
      price: numFinal,
      description: description.trim(),
      thumbnail,
      brochureUrl: brochureUrl.trim(),
      brochureName: brochureName.trim(),
      chapters: [
        {
          title: 'Course Curriculum',
          description: 'Comprehensive video lectures and corresponding presentations',
          lessons: videos.map((v, i) => ({
            id: v.id || `les_${i + 1}`,
            title: v.title || `Lecture ${i + 1}`,
            videoUrl: v.videoUrl || '',
            videoName: v.videoName || '',
            pptUrl: v.pptUrl || '',
            pptName: v.pptName || '',
            duration: v.duration || '15 Mins',
            thumbnail: thumbnail,
            description: '',
          })),
        },
      ],
      modules: [
        {
          title: title.trim(),
          lecturesCount: videos.length,
          duration: 'Flexible Track',
        },
      ],
      category: course?.category || 'General',
      level: course?.level || 'All Levels',
      duration: course?.duration || 'Flexible Track',
      instructor: course?.instructor || 'Binary Vidya Faculty',
      status: course?.status || 'active',
      tags: course?.tags || ['Engineering', 'Certification'],
    });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>{course ? 'Edit course' : 'Add course'}</h3>
            <p className={styles.modalSubtitle}>Title, price, description, thumbnail, brochure, and lesson videos with slides.</p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeModalBtn} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            <div className={styles.formSection}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Course title *</label>
                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full-stack web development with Next.js"
                />
              </div>
            </div>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Price</h4>
                {discountAmount > 0 && (
                  <span className={styles.hint}>
                    Learners save ₹{discountAmount.toLocaleString('en-IN')} ({discountPct}% off)
                  </span>
                )}
              </div>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Original price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.formInput}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="e.g. 4999"
                  />
                  <span className={styles.hint}>Shown struck through next to the price.</span>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Price after discount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className={styles.formInput}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 1499 (0 for free)"
                  />
                  <span className={styles.hint}>What the learner pays at checkout.</span>
                </div>
              </div>
            </section>

            <div className={styles.formSection}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Description *</label>
                <textarea
                  required
                  rows={3}
                  className={styles.formTextarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What the course covers and what students will build"
                />
              </div>
            </div>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Thumbnail</h4>
                {thumbnail && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnail('');
                      setThumbnailStats(null);
                    }}
                    className={styles.dangerLink}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className={styles.thumbEditor}>
                {thumbnail ? (
                  <img src={thumbnail} alt="Thumbnail preview" className={styles.thumbPreview} />
                ) : (
                  <div className={`${styles.thumbPreview} ${styles.thumbEmpty}`}>16:9 image</div>
                )}

                <div className={styles.thumbControls}>
                  <label className={styles.uploadBtn}>
                    <Upload size={14} />
                    {isCompressingMain ? 'Compressing...' : 'Upload image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailFile}
                      className={styles.hiddenInput}
                      disabled={isCompressingMain}
                    />
                  </label>

                  {thumbnailStats && (
                    <span className={styles.hint}>
                      Compressed {thumbnailStats.orig} to {thumbnailStats.comp} ({thumbnailStats.saved}% smaller)
                    </span>
                  )}

                  <div className={styles.formGroup}>
                    <span className={styles.hint}>Or paste an image URL</span>
                    <input
                      type="url"
                      value={thumbnail}
                      onChange={(e) => setThumbnail(e.target.value)}
                      placeholder="https://..."
                      className={`${styles.formInput} ${styles.formInputSm}`}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Brochure (PDF, PPT or document)</h4>
                {brochureUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setBrochureUrl('');
                      setBrochureName('');
                    }}
                    className={styles.dangerLink}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className={styles.inlineRow}>
                <label className={`${styles.uploadBtn} ${uploadingBrochure ? styles.uploadBtnBusy : ''}`}>
                  <Upload size={14} />
                  {uploadingBrochure ? 'Uploading...' : 'Upload brochure'}
                  <input
                    type="file"
                    accept=".pdf,.ppt,.pptx,.doc,.docx"
                    onChange={handleUploadBrochure}
                    className={styles.hiddenInput}
                    disabled={uploadingBrochure}
                  />
                </label>

                {brochureUrl && (
                  <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                    {brochureName || 'Brochure attached'} <ExternalLink size={12} />
                  </a>
                )}
              </div>

              <div className={styles.formGroup}>
                <span className={styles.hint}>Or paste a brochure URL (Cloudinary, Drive, S3)</span>
                <input
                  type="url"
                  className={`${styles.formInput} ${styles.formInputSm}`}
                  value={brochureUrl}
                  onChange={(e) => setBrochureUrl(e.target.value)}
                  placeholder="https://.../course-brochure.pdf"
                />
              </div>
            </section>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <div>
                  <h4 className={styles.sectionTitle}>Lessons ({videos.length})</h4>
                  <span className={styles.hint}>Each lesson has a video and, optionally, its slides (PPT or PDF).</span>
                </div>
                <button type="button" onClick={handleAddVideo} className={styles.secondaryBtn}>
                  <Plus size={14} /> Add lesson
                </button>
              </div>

              <div className={styles.itemList}>
                {videos.map((vid, idx) => (
                  <div key={vid.id || idx} className={styles.itemCard}>
                    <div className={styles.itemHead}>
                      <span className={styles.itemIndex}>{idx + 1}.</span>
                      <input
                        type="text"
                        required
                        value={vid.title}
                        onChange={(e) => handleVideoChange(idx, 'title', e.target.value)}
                        placeholder={`Lesson ${idx + 1} title`}
                        className={`${styles.formInput} ${styles.formInputSm}`}
                      />
                      {videos.length > 1 && (
                        <button type="button" onClick={() => handleRemoveVideo(idx)} className={styles.dangerLink}>
                          Remove
                        </button>
                      )}
                    </div>

                    <div className={styles.mediaGrid}>
                      <div>
                        <div className={styles.mediaHead}>
                          <span className={styles.mediaLabel}>Video</span>
                          {vid.videoUrl && <span className={styles.readyText}>Added</span>}
                        </div>
                        <div className={styles.mediaRow}>
                          <label className={styles.uploadBtn}>
                            {uploadingVideoIdx === idx ? <Loader2 size={14} className={styles.spinning} /> : <Upload size={14} />}
                            {uploadingVideoIdx === idx ? 'Uploading...' : 'Upload'}
                            <input
                              type="file"
                              accept="video/*,.mp4,.mov,.webm,.mkv"
                              onChange={(e) => handleUploadVideoFile(idx, e)}
                              className={styles.hiddenInput}
                              disabled={uploadingVideoIdx === idx}
                            />
                          </label>
                          <input
                            type="url"
                            value={vid.videoUrl}
                            onChange={(e) => handleVideoChange(idx, 'videoUrl', e.target.value)}
                            placeholder="Or paste a video link (MP4, YouTube, CDN)"
                            className={`${styles.formInput} ${styles.formInputSm}`}
                          />
                        </div>
                        {vid.videoName && <span className={styles.fileName}>{vid.videoName}</span>}
                      </div>

                      <div>
                        <div className={styles.mediaHead}>
                          <span className={styles.mediaLabel}>Slides (PPT or PDF)</span>
                          {vid.pptUrl && <span className={styles.readyText}>Added</span>}
                        </div>
                        <div className={styles.mediaRow}>
                          <label className={styles.uploadBtn}>
                            {uploadingPptIdx === idx ? <Loader2 size={14} className={styles.spinning} /> : <Upload size={14} />}
                            {uploadingPptIdx === idx ? 'Uploading...' : 'Upload'}
                            <input
                              type="file"
                              accept=".ppt,.pptx,.pdf,.doc,.docx"
                              onChange={(e) => handleUploadPptFile(idx, e)}
                              className={styles.hiddenInput}
                              disabled={uploadingPptIdx === idx}
                            />
                          </label>
                          <input
                            type="url"
                            value={vid.pptUrl}
                            onChange={(e) => handleVideoChange(idx, 'pptUrl', e.target.value)}
                            placeholder="Or paste a slides link"
                            className={`${styles.formInput} ${styles.formInputSm}`}
                          />
                        </div>
                        {vid.pptName && <span className={styles.fileName}>{vid.pptName}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn}>
              Save course
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// TRAINING & INTERNSHIP FORM MODAL COMPONENT (STREAMLINED: TITLE, DESC, THUMBNAIL, TRAINING FEES, SECTIONS 1, 2, 3 CRUD)
// -------------------------------------------------------------
function TrainingFormModal({
  program,
  token,
  onClose,
  onSave,
}: {
  program: TrainingItem | null;
  token?: string;
  onClose: () => void;
  onSave: (data: Partial<TrainingItem>) => void;
}) {
  const [title, setTitle] = useState(program?.title || '');
  const [description, setDescription] = useState(
    program?.description || program?.subtitle || ''
  );

  // Thumbnail
  const [thumbnail, setThumbnail] = useState(program?.thumbnail || '');
  const [thumbnailStats, setThumbnailStats] = useState<{ orig: string; comp: string; saved: number } | null>(null);
  const [isCompressingThumb, setIsCompressingThumb] = useState(false);

  // Brochure state
  const [brochureUrl, setBrochureUrl] = useState(program?.brochureUrl || '');
  const [brochureName, setBrochureName] = useState(program?.brochureName || '');
  const [uploadingBrochure, setUploadingBrochure] = useState(false);

  const handleUploadBrochure = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingBrochure(true);
      const uploaded = await uploadAdminMedia(file, token);
      setBrochureUrl(uploaded.url);
      setBrochureName(uploaded.originalFilename || file.name);
    } catch (err: any) {
      alert(err.message || 'Brochure upload failed');
    } finally {
      setUploadingBrochure(false);
    }
  };

  // Training Fees (Original & After Discount)
  const [originalPrice, setOriginalPrice] = useState<number | string>(
    program?.originalPrice !== undefined ? program.originalPrice : 7999
  );
  const [trainingPrice, setTrainingPrice] = useState<number | string>(
    program?.trainingPrice !== undefined ? program.trainingPrice : 2400
  );

  // SECTION 1: Training Video & PPT related to video
  const [sec1Items, setSec1Items] = useState<VideoPptItem[]>(() => {
    const rawItems = program?.sections?.[0]?.items;
    if (Array.isArray(rawItems) && rawItems.length > 0) return rawItems;
    const modules = program?.sections?.[0]?.modules;
    if (Array.isArray(modules) && modules.length > 0) {
      return modules.map((m: any, i: number) => ({
        id: `s1_${i + 1}`,
        title: m.title || `Training Module ${i + 1}`,
        videoUrl: m.videoUrl || '',
        videoName: m.videoName || '',
        pptUrl: m.pptUrl || '',
        pptName: m.pptName || '',
        duration: '1 Hour',
      }));
    }
    return [
      {
        id: `s1_1_${Date.now()}`,
        title: 'Training Module 1: Core Technical Foundations',
        videoUrl: '',
        videoName: '',
        pptUrl: '',
        pptName: '',
        duration: '1 Hour',
      },
    ];
  });

  // SECTION 2: Minor Project PPT & related video
  const [sec2Items, setSec2Items] = useState<VideoPptItem[]>(() => {
    const rawItems = program?.sections?.[1]?.items;
    if (Array.isArray(rawItems) && rawItems.length > 0) return rawItems;
    const sec2 = program?.sections?.[1];
    return [
      {
        id: `s2_1_${Date.now()}`,
        title: sec2?.title || 'Minor Project: Implementation & Architecture',
        videoUrl: sec2?.videoUrl || '',
        videoName: '',
        pptUrl: sec2?.pptUrl || '',
        pptName: '',
        duration: '2 Weeks',
      },
    ];
  });

  // SECTION 3: Major Project & PPT related to video
  const [sec3Items, setSec3Items] = useState<VideoPptItem[]>(() => {
    const rawItems = program?.sections?.[2]?.items;
    if (Array.isArray(rawItems) && rawItems.length > 0) return rawItems;
    const sec3 = program?.sections?.[2];
    return [
      {
        id: `s3_1_${Date.now()}`,
        title: sec3?.title || 'Major Project: Enterprise Capstone Deliverables',
        videoUrl: sec3?.videoUrl || '',
        videoName: '',
        pptUrl: sec3?.pptUrl || '',
        pptName: '',
        duration: '4 Weeks',
      },
    ];
  });

  // Uploading trackers for the 3 sections
  const [uploadSec, setUploadSec] = useState<number | null>(null);
  const [uploadIdx, setUploadIdx] = useState<number | null>(null);
  const [uploadType, setUploadType] = useState<'video' | 'ppt' | null>(null);

  // Compress / Set Thumbnail
  const handleThumbnailFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsCompressingThumb(true);
      const res = await compressThumbnail(file, { maxWidth: 1280, maxHeight: 720, quality: 0.82 });
      setThumbnail(res.dataUrl);
      setThumbnailStats({
        orig: formatBytes(res.originalSize),
        comp: formatBytes(res.compressedSize),
        saved: res.reductionPercentage,
      });
    } catch (err: any) {
      alert(err.message || 'Image compression failed');
    } finally {
      setIsCompressingThumb(false);
    }
  };

  // Section items CRUD handlers
  const handleAddItem = (sectionNumber: 1 | 2 | 3) => {
    const newItem: VideoPptItem = {
      id: `s${sectionNumber}_${Date.now()}`,
      title: sectionNumber === 1
        ? `Training Module ${sec1Items.length + 1}: `
        : sectionNumber === 2
        ? `Minor Project Milestone ${sec2Items.length + 1}: `
        : `Major Project Milestone ${sec3Items.length + 1}: `,
      videoUrl: '',
      videoName: '',
      pptUrl: '',
      pptName: '',
      duration: '1 Hour',
    };

    if (sectionNumber === 1) setSec1Items([...sec1Items, newItem]);
    else if (sectionNumber === 2) setSec2Items([...sec2Items, newItem]);
    else setSec3Items([...sec3Items, newItem]);
  };

  const handleRemoveItem = (sectionNumber: 1 | 2 | 3, idx: number) => {
    if (sectionNumber === 1) {
      if (sec1Items.length <= 1) return alert('Section 1 must have at least 1 training item.');
      setSec1Items(sec1Items.filter((_, i) => i !== idx));
    } else if (sectionNumber === 2) {
      if (sec2Items.length <= 1) return alert('Section 2 must have at least 1 minor project item.');
      setSec2Items(sec2Items.filter((_, i) => i !== idx));
    } else {
      if (sec3Items.length <= 1) return alert('Section 3 must have at least 1 major project item.');
      setSec3Items(sec3Items.filter((_, i) => i !== idx));
    }
  };

  const handleItemChange = (sectionNumber: 1 | 2 | 3, idx: number, field: keyof VideoPptItem, val: string) => {
    if (sectionNumber === 1) {
      const updated = [...sec1Items];
      updated[idx] = { ...updated[idx], [field]: val };
      setSec1Items(updated);
    } else if (sectionNumber === 2) {
      const updated = [...sec2Items];
      updated[idx] = { ...updated[idx], [field]: val };
      setSec2Items(updated);
    } else {
      const updated = [...sec3Items];
      updated[idx] = { ...updated[idx], [field]: val };
      setSec3Items(updated);
    }
  };

  // Upload file for a specific section and item
  const handleUploadFileForSection = async (
    sectionNumber: 1 | 2 | 3,
    idx: number,
    type: 'video' | 'ppt',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadSec(sectionNumber);
      setUploadIdx(idx);
      setUploadType(type);

      const uploaded = await uploadAdminMedia(file, token);

      if (sectionNumber === 1) {
        const updated = [...sec1Items];
        if (type === 'video') {
          updated[idx].videoUrl = uploaded.url;
          updated[idx].videoName = uploaded.originalFilename;
        } else {
          updated[idx].pptUrl = uploaded.url;
          updated[idx].pptName = uploaded.originalFilename;
        }
        setSec1Items(updated);
      } else if (sectionNumber === 2) {
        const updated = [...sec2Items];
        if (type === 'video') {
          updated[idx].videoUrl = uploaded.url;
          updated[idx].videoName = uploaded.originalFilename;
        } else {
          updated[idx].pptUrl = uploaded.url;
          updated[idx].pptName = uploaded.originalFilename;
        }
        setSec2Items(updated);
      } else {
        const updated = [...sec3Items];
        if (type === 'video') {
          updated[idx].videoUrl = uploaded.url;
          updated[idx].videoName = uploaded.originalFilename;
        } else {
          updated[idx].pptUrl = uploaded.url;
          updated[idx].pptName = uploaded.originalFilename;
        }
        setSec3Items(updated);
      }
    } catch (err: any) {
      alert(err.message || `${type === 'video' ? 'Video' : 'PPT'} upload failed`);
    } finally {
      setUploadSec(null);
      setUploadIdx(null);
      setUploadType(null);
    }
  };

  const numOrigFee = Number(originalPrice) || 0;
  const numDiscountFee = Number(trainingPrice) || 0;
  const scholarshipAmount = numOrigFee > numDiscountFee ? numOrigFee - numDiscountFee : 0;
  const scholarshipPct = numOrigFee > 0 && scholarshipAmount > 0 ? Math.round((scholarshipAmount / numOrigFee) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter internship title');
      return;
    }
    if (!description.trim()) {
      alert('Please enter internship description');
      return;
    }

    const formattedSections = [
      {
        id: 'section-1-training',
        number: 1,
        title: 'Section 1: Intensive Technical Training',
        tagline: 'Mentor-Led Live Weekend Training & Core Technical Foundations',
        description: description.trim(),
        items: sec1Items,
        modules: sec1Items.map((it, idx) => ({
          moduleNumber: `1.${idx + 1}`,
          title: it.title,
          videoUrl: it.videoUrl,
          videoName: it.videoName,
          pptUrl: it.pptUrl,
          pptName: it.pptName,
        })),
      },
      {
        id: 'section-2-minor-project',
        number: 2,
        title: sec2Items[0]?.title || 'Section 2: Production Minor Project',
        tagline: 'Hands-on Production Minor Capstone Project with Code Review',
        description: 'Production-ready minor portfolio project with live mentor evaluation and code walkthrough.',
        items: sec2Items,
        projectTitle: sec2Items[0]?.title || 'Production Minor Project',
        videoUrl: sec2Items[0]?.videoUrl || '',
        videoName: sec2Items[0]?.videoName || '',
        pptUrl: sec2Items[0]?.pptUrl || '',
        pptName: sec2Items[0]?.pptName || '',
      },
      {
        id: 'section-3-major-project',
        number: 3,
        title: sec3Items[0]?.title || 'Section 3: Enterprise Major Project',
        tagline: 'Comprehensive Industrial Capstone Portfolio Project',
        description: 'Full-fledged commercial enterprise capstone project architecture, development, and live deployment.',
        items: sec3Items,
        projectTitle: sec3Items[0]?.title || 'Enterprise Major Capstone Project',
        videoUrl: sec3Items[0]?.videoUrl || '',
        videoName: sec3Items[0]?.videoName || '',
        pptUrl: sec3Items[0]?.pptUrl || '',
        pptName: sec3Items[0]?.pptName || '',
      },
    ];

    onSave({
      title: title.trim(),
      description: description.trim(),
      subtitle: description.trim(),
      thumbnail,
      brochureUrl: brochureUrl.trim(),
      brochureName: brochureName.trim(),
      domain: program?.domain || title.trim(),
      track: program?.track || title.trim(),
      type: program?.type || 'internship',
      duration: program?.duration || '2 Months Internship + Training',
      mode: program?.mode || 'Live Online • Weekend Classes',
      stipendOrFee: `₹${numDiscountFee} Tuition • Free 2-Month Internship`,
      trainingPrice: numDiscountFee,
      originalPrice: numOrigFee,
      internshipPrice: 0,
      schedule: program?.schedule || {
        badge: 'Weekend Live Batches',
        days: 'Every Saturday & Sunday',
        timings: 'Live Interactive Sessions + 24/7 Session Recordings',
        flexibility: 'Specially crafted for College Students & Working Professionals',
      },
      durations: program?.durations || {
        total: '2 Months Internship + Training',
        trainingWeeks: '4 Weeks Intensive Live Training',
        internshipWeeks: '2 Months Hands-on Industrial Internship',
      },
      sections: formattedSections,
      credentials: program?.credentials || [
        { id: 'cred-1', title: 'Letter of Recommendation (LOR)', issuedBy: 'Binary Vidya Technical Board' },
        { id: 'cred-2', title: 'Internship Completion Certificate', issuedBy: 'Binary Vidya Technical Academy' },
        { id: 'cred-3', title: 'Training Certificate', issuedBy: 'Binary Vidya Faculty' },
        { id: 'cred-4', title: 'Outstanding & Excellence Certificate', issuedBy: 'Honors Committee' },
      ],
      eligibility: program?.eligibility || 'College Students, Freshers & Working Professionals',
      perks: program?.perks || [
        'Official Internship Certificate with verification ID',
        'Letter of Recommendation (LOR)',
        '100% Free 2-Month Industrial Internship',
        'Weekend Live Interactive Classes + Recordings',
      ],
      deadline: program?.deadline || 'Rolling Admissions',
      status: program?.status || 'open',
    });
  };

  // Helper renderer for a Section's items
  const renderSectionCrud = (sectionNumber: 1 | 2 | 3, titleText: string, items: VideoPptItem[]) => {
    return (
      <section className={styles.formSection}>
        <div className={styles.sectionHead}>
          <h4 className={styles.sectionTitle}>{titleText}</h4>
          <button type="button" onClick={() => handleAddItem(sectionNumber)} className={styles.secondaryBtn}>
            <Plus size={14} /> Add item
          </button>
        </div>

        <div className={styles.itemList}>
          {items.map((it, idx) => {
            const isUploadingThisVideo = uploadSec === sectionNumber && uploadIdx === idx && uploadType === 'video';
            const isUploadingThisPpt = uploadSec === sectionNumber && uploadIdx === idx && uploadType === 'ppt';

            return (
              <div key={it.id || idx} className={styles.itemCard}>
                <div className={styles.itemHead}>
                  <span className={styles.itemIndex}>{idx + 1}.</span>
                  <input
                    type="text"
                    required
                    value={it.title}
                    onChange={(e) => handleItemChange(sectionNumber, idx, 'title', e.target.value)}
                    placeholder="Title or topic"
                    className={`${styles.formInput} ${styles.formInputSm}`}
                  />
                  {items.length > 1 && (
                    <button type="button" onClick={() => handleRemoveItem(sectionNumber, idx)} className={styles.dangerLink}>
                      Remove
                    </button>
                  )}
                </div>

                <div className={styles.mediaGrid}>
                  <div>
                    <div className={styles.mediaHead}>
                      <span className={styles.mediaLabel}>Video</span>
                      {it.videoUrl && <span className={styles.readyText}>Added</span>}
                    </div>
                    <div className={styles.mediaRow}>
                      <label className={styles.uploadBtn}>
                        {isUploadingThisVideo ? <Loader2 size={14} className={styles.spinning} /> : <Upload size={14} />}
                        {isUploadingThisVideo ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="video/*,.mp4,.mov,.webm,.mkv"
                          onChange={(e) => handleUploadFileForSection(sectionNumber, idx, 'video', e)}
                          className={styles.hiddenInput}
                          disabled={isUploadingThisVideo}
                        />
                      </label>
                      <input
                        type="url"
                        value={it.videoUrl}
                        onChange={(e) => handleItemChange(sectionNumber, idx, 'videoUrl', e.target.value)}
                        placeholder="Or paste a video link"
                        className={`${styles.formInput} ${styles.formInputSm}`}
                      />
                    </div>
                    {it.videoName && <span className={styles.fileName}>{it.videoName}</span>}
                  </div>

                  <div>
                    <div className={styles.mediaHead}>
                      <span className={styles.mediaLabel}>Slides (PPT or PDF)</span>
                      {it.pptUrl && <span className={styles.readyText}>Added</span>}
                    </div>
                    <div className={styles.mediaRow}>
                      <label className={styles.uploadBtn}>
                        {isUploadingThisPpt ? <Loader2 size={14} className={styles.spinning} /> : <Upload size={14} />}
                        {isUploadingThisPpt ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept=".ppt,.pptx,.pdf,.doc,.docx"
                          onChange={(e) => handleUploadFileForSection(sectionNumber, idx, 'ppt', e)}
                          className={styles.hiddenInput}
                          disabled={isUploadingThisPpt}
                        />
                      </label>
                      <input
                        type="url"
                        value={it.pptUrl}
                        onChange={(e) => handleItemChange(sectionNumber, idx, 'pptUrl', e.target.value)}
                        placeholder="Or paste a slides link"
                        className={`${styles.formInput} ${styles.formInputSm}`}
                      />
                    </div>
                    {it.pptName && <span className={styles.fileName}>{it.pptName}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>{program ? 'Edit program' : 'Add training and internship program'}</h3>
            <p className={styles.modalSubtitle}>
              Title, description, thumbnail, brochure, fee, and the videos and slides for sections 1 to 3.
            </p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeModalBtn} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            <div className={styles.formSection}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Program title *</label>
                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Frontend developer training and 2-month internship"
                />
              </div>
            </div>

            <div className={styles.formSection}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Description *</label>
                <textarea
                  required
                  rows={3}
                  className={styles.formTextarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Training modules, technologies, minor and major projects, and internship details"
                />
              </div>
            </div>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Thumbnail</h4>
                {thumbnail && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnail('');
                      setThumbnailStats(null);
                    }}
                    className={styles.dangerLink}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className={styles.thumbEditor}>
                {thumbnail ? (
                  <img src={thumbnail} alt="Thumbnail preview" className={styles.thumbPreview} />
                ) : (
                  <div className={`${styles.thumbPreview} ${styles.thumbEmpty}`}>16:9 image</div>
                )}

                <div className={styles.thumbControls}>
                  <label className={styles.uploadBtn}>
                    <Upload size={14} />
                    {isCompressingThumb ? 'Compressing...' : 'Upload image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailFile}
                      className={styles.hiddenInput}
                      disabled={isCompressingThumb}
                    />
                  </label>

                  {thumbnailStats && (
                    <span className={styles.hint}>
                      Compressed {thumbnailStats.orig} to {thumbnailStats.comp} ({thumbnailStats.saved}% smaller)
                    </span>
                  )}

                  <div className={styles.formGroup}>
                    <span className={styles.hint}>Or paste an image URL</span>
                    <input
                      type="url"
                      value={thumbnail}
                      onChange={(e) => setThumbnail(e.target.value)}
                      placeholder="https://..."
                      className={`${styles.formInput} ${styles.formInputSm}`}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Brochure (PDF, PPT or document)</h4>
                {brochureUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setBrochureUrl('');
                      setBrochureName('');
                    }}
                    className={styles.dangerLink}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className={styles.inlineRow}>
                <label className={`${styles.uploadBtn} ${uploadingBrochure ? styles.uploadBtnBusy : ''}`}>
                  <Upload size={14} />
                  {uploadingBrochure ? 'Uploading...' : 'Upload brochure'}
                  <input
                    type="file"
                    accept=".pdf,.ppt,.pptx,.doc,.docx"
                    onChange={handleUploadBrochure}
                    className={styles.hiddenInput}
                    disabled={uploadingBrochure}
                  />
                </label>

                {brochureUrl && (
                  <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                    {brochureName || 'Brochure attached'} <ExternalLink size={12} />
                  </a>
                )}
              </div>

              <div className={styles.formGroup}>
                <span className={styles.hint}>Or paste a brochure URL (Cloudinary, Drive, S3)</span>
                <input
                  type="url"
                  className={`${styles.formInput} ${styles.formInputSm}`}
                  value={brochureUrl}
                  onChange={(e) => setBrochureUrl(e.target.value)}
                  placeholder="https://.../internship-brochure.pdf"
                />
              </div>
            </section>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Training fee</h4>
                <span className={styles.hint}>The 2-month internship itself is free (₹0).</span>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Original training fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.formInput}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="e.g. 7999"
                  />
                  <span className={styles.hint}>Shown struck through next to the fee.</span>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Training fee after discount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className={styles.formInput}
                    value={trainingPrice}
                    onChange={(e) => setTrainingPrice(e.target.value)}
                    placeholder="e.g. 2400"
                  />
                  <span className={styles.hint}>
                    {scholarshipPct > 0 ? `Learner pays ₹${numDiscountFee} (${scholarshipPct}% scholarship)` : 'Final training fee'}
                  </span>
                </div>
              </div>
            </section>

            {renderSectionCrud(1, 'Section 1: training videos and slides', sec1Items)}
            {renderSectionCrud(2, 'Section 2: minor project slides and videos', sec2Items)}
            {renderSectionCrud(3, 'Section 3: major project videos and slides', sec3Items)}
          </div>

          <div className={styles.modalFooter}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn}>
              Save program
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// CAREER FORM MODAL COMPONENT
// -------------------------------------------------------------
function CareerFormModal({
  career,
  onClose,
  onSave,
}: {
  career: CareerItem | null;
  onClose: () => void;
  onSave: (data: Partial<CareerItem>) => void;
}) {
  const [title, setTitle] = useState(career?.title || '');
  const [employmentType, setEmploymentType] = useState<'full-time' | 'internship'>(
    career?.employmentType === 'internship' ? 'internship' : 'full-time'
  );

  // Location handling: Remote vs Write Location
  const initialIsRemote = !career?.location || career.location.toLowerCase().includes('remote');
  const [locationMode, setLocationMode] = useState<'remote' | 'custom'>(initialIsRemote ? 'remote' : 'custom');
  const [location, setLocation] = useState(career?.location || 'Remote');

  const [description, setDescription] = useState(career?.description || '');

  // Additional optional attributes (Department, Salary/Stipend, Status)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [department, setDepartment] = useState(career?.department || 'Engineering & Tech');
  const [salary, setSalary] = useState(career?.salary || '');
  const [experience, setExperience] = useState(career?.experience || '');
  const [status, setStatus] = useState<CareerItem['status']>(career?.status || 'active');

  const handleSelectRemote = () => {
    setLocationMode('remote');
    setLocation('Remote');
  };

  const handleSelectWriteLocation = () => {
    setLocationMode('custom');
    if (location.toLowerCase().includes('remote')) {
      setLocation('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLocation = location.trim() || (locationMode === 'remote' ? 'Remote' : 'Remote (Work From Home)');
    const defaultSalary = salary.trim() || (employmentType === 'internship' ? 'Competitive Stipend' : 'Competitive CTC');
    const defaultExp = experience.trim() || (employmentType === 'internship' ? 'Freshers / Students' : '1-3 Years');

    onSave({
      title: title.trim(),
      department: department.trim() || 'Engineering & Tech',
      employmentType,
      location: finalLocation,
      experience: defaultExp,
      salary: defaultSalary,
      description: description.trim(),
      status,
      requirements: [],
      responsibilities: [],
    });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modalCard} ${styles.modalCardNarrow}`} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>{career ? 'Edit job opening' : 'Add job opening'}</h3>
            <p className={styles.modalSubtitle}>Shown on the careers page.</p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeModalBtn} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            <div className={styles.formGrid}>
              <div className={`${styles.formGroup} ${styles.formFullWidth}`}>
                <label className={styles.formLabel}>Job title *</label>
                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full stack developer or web development intern"
                />
              </div>

              <div className={`${styles.formGroup} ${styles.formFullWidth}`}>
                <span className={styles.formLabel}>Employment type *</span>
                <div className={styles.segmented} role="group" aria-label="Employment type">
                  <button
                    type="button"
                    onClick={() => setEmploymentType('full-time')}
                    className={`${styles.segmentBtn} ${employmentType === 'full-time' ? styles.segmentBtnActive : ''}`}
                    aria-pressed={employmentType === 'full-time'}
                  >
                    Full-time
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmploymentType('internship')}
                    className={`${styles.segmentBtn} ${employmentType === 'internship' ? styles.segmentBtnActive : ''}`}
                    aria-pressed={employmentType === 'internship'}
                  >
                    Internship
                  </button>
                </div>
              </div>

              <div className={`${styles.formGroup} ${styles.formFullWidth}`}>
                <div className={styles.sectionHead}>
                  <label className={styles.formLabel}>Location *</label>
                  <div className={styles.segmented} role="group" aria-label="Location type">
                    <button
                      type="button"
                      onClick={handleSelectRemote}
                      className={`${styles.segmentBtn} ${locationMode === 'remote' ? styles.segmentBtnActive : ''}`}
                      aria-pressed={locationMode === 'remote'}
                    >
                      Remote
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectWriteLocation}
                      className={`${styles.segmentBtn} ${locationMode === 'custom' ? styles.segmentBtnActive : ''}`}
                      aria-pressed={locationMode === 'custom'}
                    >
                      Office or hybrid
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={location}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocation(val);
                    if (val.trim().toLowerCase().includes('remote')) {
                      setLocationMode('remote');
                    } else {
                      setLocationMode('custom');
                    }
                  }}
                  placeholder={
                    locationMode === 'remote'
                      ? 'Remote'
                      : 'e.g. Noida, Sector 62 / Bengaluru / Hybrid'
                  }
                />
                <span className={styles.hint}>
                  {locationMode === 'remote'
                    ? 'Remote is selected. You can still edit the text.'
                    : 'Enter the office, city or hybrid arrangement.'}
                </span>
              </div>

              <div className={`${styles.formGroup} ${styles.formFullWidth}`}>
                <label className={styles.formLabel}>Job description *</label>
                <textarea
                  required
                  rows={8}
                  className={styles.formTextarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="The role, responsibilities, requirements and benefits"
                />
              </div>

              <div className={`${styles.formGroup} ${styles.formFullWidth}`}>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className={styles.textLink}
                  aria-expanded={showAdvanced}
                >
                  {showAdvanced ? 'Hide department, pay and status' : 'Set department, pay and status'}
                </button>
              </div>

              {showAdvanced && (
                <>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Department</label>
                    <select
                      className={styles.formSelect}
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    >
                      <option value="Engineering & Tech">Engineering &amp; Tech</option>
                      <option value="Curriculum & Instruction">Curriculum &amp; Instruction</option>
                      <option value="Student Operations">Student Operations</option>
                      <option value="Marketing & Growth">Marketing &amp; Growth</option>
                      <option value="General">General</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      {employmentType === 'internship' ? 'Stipend' : 'Salary'}
                    </label>
                    <input
                      type="text"
                      className={styles.formInput}
                      value={salary}
                      onChange={(e) => setSalary(e.target.value)}
                      placeholder={
                        employmentType === 'internship'
                          ? 'e.g. ₹15,000 - ₹25,000 / month'
                          : 'e.g. ₹8,00,000 - ₹14,00,000 PA'
                      }
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Status</label>
                    <select
                      className={styles.formSelect}
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                    >
                      <option value="active">Active (open)</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn}>
              {career ? 'Save changes' : 'Publish opening'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// TEAM MEMBER FORM MODAL COMPONENT (SUPER ADMIN ONLY)
interface TeamMemberModalProps {
  member: TeamMemberItem | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

function TeamMemberModal({ member, onClose, onSave }: TeamMemberModalProps) {
  const isEditing = Boolean(member);

  const [name, setName] = useState(member?.name || '');
  const [email, setEmail] = useState(member?.email || '');
  const [phone, setPhone] = useState(member?.phone || '');
  const [department, setDepartment] = useState(member?.department || 'Content Team');
  const [password, setPassword] = useState('');
  const [teamStatus, setTeamStatus] = useState<'active' | 'suspended'>(member?.teamStatus || 'active');

  const [permissions, setPermissions] = useState<TeamMemberPermissions>({
    manageCourses: member?.permissions?.manageCourses || false,
    manageTraining: member?.permissions?.manageTraining || false,
    manageCareers: member?.permissions?.manageCareers || false,
    viewAnalytics: member?.permissions?.viewAnalytics || false,
    manageCertificates: member?.permissions?.manageCertificates || false,
    manageTeam: member?.permissions?.manageTeam || false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Department presets helper
  const applyPreset = (presetName: string) => {
    setDepartment(presetName);
    switch (presetName) {
      case 'HR Team':
        setPermissions({
          manageCourses: false,
          manageTraining: false,
          manageCareers: true,
          viewAnalytics: true,
          manageCertificates: false,
          manageTeam: true,
        });
        break;
      case 'Content Team':
        setPermissions({
          manageCourses: true,
          manageTraining: true,
          manageCareers: false,
          viewAnalytics: false,
          manageCertificates: false,
        });
        break;
      case 'Student Operations':
        setPermissions({
          manageCourses: true,
          manageTraining: true,
          manageCareers: true,
          viewAnalytics: true,
          manageCertificates: true,
        });
        break;
      case 'Instructors & Mentors':
        setPermissions({
          manageCourses: true,
          manageTraining: true,
          manageCareers: false,
          viewAnalytics: false,
          manageCertificates: true,
        });
        break;
      default:
        break;
    }
  };

  const togglePermission = (key: keyof TeamMemberPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Member full name is required');
      return;
    }

    if (!email.trim()) {
      setFormError('Member email address is required');
      return;
    }

    if (!isEditing && (!password || password.length < 6)) {
      setFormError('Temporary login password must contain at least 6 characters');
      return;
    }

    if (isEditing && password && password.length < 6) {
      setFormError('Updated password must be at least 6 characters');
      return;
    }

    try {
      setSubmitting(true);
      await onSave({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        department,
        password: password.trim() || undefined,
        permissions,
        teamStatus,
      });
    } catch (err: any) {
      setFormError(err.message || 'Failed to save team member');
    } finally {
      setSubmitting(false);
    }
  };

  const permissionOptions: { key: keyof TeamMemberPermissions; title: string; desc: string }[] = [
    { key: 'manageCourses', title: 'Courses', desc: 'Create, edit and publish courses, lessons and videos.' },
    { key: 'manageTraining', title: 'Training and internships', desc: 'Programs, tracks, weekend timings, syllabus and pricing.' },
    { key: 'manageCareers', title: 'Careers', desc: 'Post and edit job openings and review applicants.' },
    { key: 'viewAnalytics', title: 'Analytics', desc: 'Student counts, enrolments and platform figures.' },
    { key: 'manageCertificates', title: 'Certificates', desc: 'Issue and verify completion certificates, LORs and internship letters.' },
    { key: 'manageTeam', title: 'Staff management', desc: 'Add staff, set departments and change their permissions.' },
  ];

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalCard}>
        <div className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>{isEditing ? `Edit ${member?.name}` : 'Add staff member'}</h2>
            <p className={styles.modalSubtitle}>Department and what this person can access.</p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeModalBtn} title="Close" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            {formError && <div className={styles.formError}>{formError}</div>}

            <p className={styles.infoNote}>
              Super admins and the HR team can add staff and assign departments. The root super admin (aryar0779@gmail.com)
              cannot be changed or removed.
            </p>

            <div className={styles.presetContainer}>
              <span className={styles.presetLabel}>Department preset (sets permissions below)</span>
              <div className={styles.segmented} role="group" aria-label="Department preset">
                {['HR Team', 'Content Team', 'Student Operations', 'Instructors & Mentors'].map((presetName) => (
                  <button
                    key={presetName}
                    type="button"
                    onClick={() => applyPreset(presetName)}
                    className={`${styles.segmentBtn} ${department === presetName ? styles.segmentBtnActive : ''}`}
                    aria-pressed={department === presetName}
                  >
                    {presetName}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Full name *</label>
                <input
                  type="text"
                  required
                  className={styles.formInput}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Work email *</label>
                <input
                  type="email"
                  required
                  disabled={isEditing}
                  className={styles.formInput}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya.hr@binaryvidya.com"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Mobile or WhatsApp (optional)</label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Department *</label>
                <select
                  className={styles.formSelect}
                  value={department}
                  onChange={(e) => applyPreset(e.target.value)}
                >
                  <option value="HR Team">HR Team</option>
                  <option value="Content Team">Content Team</option>
                  <option value="Student Operations">Student Operations</option>
                  <option value="Instructors & Mentors">Instructors & Mentors</option>
                  <option value="Custom Department">Custom Department</option>
                </select>
                <span className={styles.hint}>
                  Sales and CRM agents are added in the{' '}
                  <a href="/sales/team" target="_blank" rel="noreferrer" className={styles.textLink}>
                    sales team console
                  </a>
                  .
                </span>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  {isEditing ? 'New password (leave blank to keep the current one)' : 'Login password *'}
                </label>
                <input
                  type="text"
                  className={styles.formInput}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isEditing ? 'Keep existing password' : 'At least 6 characters'}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Account status</label>
                <select
                  className={styles.formSelect}
                  value={teamStatus}
                  onChange={(e) => setTeamStatus(e.target.value as any)}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended (cannot sign in to admin)</option>
                </select>
              </div>
            </div>

            <section className={styles.formSection}>
              <div className={styles.sectionHead}>
                <h4 className={styles.sectionTitle}>Permissions</h4>
                <div className={styles.inlineRow}>
                  <button
                    type="button"
                    onClick={() =>
                      setPermissions({
                        manageCourses: true,
                        manageTraining: true,
                        manageCareers: true,
                        viewAnalytics: true,
                        manageCertificates: true,
                        manageTeam: true,
                      })
                    }
                    className={styles.textLink}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPermissions({
                        manageCourses: false,
                        manageTraining: false,
                        manageCareers: false,
                        viewAnalytics: false,
                        manageCertificates: false,
                        manageTeam: false,
                      })
                    }
                    className={styles.textLinkMuted}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className={styles.permissionCardGrid}>
                {permissionOptions.map((opt) => (
                  <label
                    key={opt.key}
                    className={`${styles.permissionCard} ${permissions[opt.key] ? styles.permissionCardActive : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(permissions[opt.key])}
                      onChange={() => togglePermission(opt.key)}
                      className={styles.permissionCheckbox}
                    />
                    <span className={styles.permissionContent}>
                      <span className={styles.permissionTitle}>{opt.title}</span>
                      <span className={styles.permissionDesc}>{opt.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <div className={styles.modalFooter}>
            <button type="button" onClick={onClose} className={styles.cancelBtn} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Add staff member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
