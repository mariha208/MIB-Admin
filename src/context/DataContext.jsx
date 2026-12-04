import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
    getPendingRequests, approvePendingRequest, denyPendingRequest, signIn,
    getCityAdmins, getChapterAdmins, removeAdmin, getMembersForAssignment, assignAdmin,
    getPendingChapters, approveChapter, rejectChapter,
    getEventReports, getReportById, deleteEventReport,
    getPendingTransfers, approveTransfer, rejectTransfer,
    getSuperAdminSummary, getSuperAdminBusiness, getSuperAdminReferrals,
    getSuperAdminOneToOne, getSuperAdminVisitors,
    createUser, deleteUser as deleteUserApi, getAdminDashboardUsers
} from '../services/dataService';

// Initial mock data - this will be replaced with API calls
const initialData = {
    stats: {
        totalBusiness: 15600000,
        totalReferrals: 89,
        total121: 234,
        totalVisitors: 67,
    },
    chapters: [
        { id: 1, name: 'Chapter 1', city: 'Surat', members: 10 },
        { id: 2, name: 'Chapter 2', city: 'Surat', members: 8 },
        { id: 3, name: 'Chapter 3', city: 'Surat', members: 9 },
        { id: 4, name: 'Apple', city: 'Mumbai', members: 10 },
        { id: 5, name: 'Banana', city: 'Mumbai', members: 20 },
    ],
    users: [
        // Existing Admins
        { id: 101, name: 'John Doe', email: 'john@example.com', password: 'pass', phone: '+91 98765 43210', transactionDetails: 'TXN_MIB_8892', city: 'Surat', cityId: 'SUR', chapter: 'Chapter 1', chapterId: '1', business: '₹1.2L', referrals: 15, visitors: 2, one2one: 12, status: 'Active', role: 'City Admin', approvalStatus: 'Approved' },
        { id: 102, name: 'Jane Smith', email: 'jane@world.com', password: 'pass', phone: '+91 88776 65544', transactionDetails: 'TXN_MIB_1120', city: 'Mumbai', cityId: 'MUM', chapter: 'Apple', chapterId: '4', business: '₹5.4L', referrals: 28, visitors: 5, one2one: 20, status: 'Active', role: 'City Admin', approvalStatus: 'Approved' },
        { id: 105, name: 'Amit Shah', email: 'amit.s@corp.com', password: 'pass', phone: '+91 91122 33445', transactionDetails: 'TXN_MIB_2209', city: 'Ahmedabad', cityId: 'AHM', chapter: 'Chapter 1', chapterId: '1', business: '₹3.5L', referrals: 18, visitors: 4, one2one: 15, status: 'Active', role: 'City Admin', approvalStatus: 'Approved' },

        // City Level Admins (Chapter: 'All')
        { id: 401, name: 'Vikram Singh', email: 'vikram@surat.com', password: 'pass', city: 'Surat', chapter: 'All', role: 'City Admin', status: 'Active', approvalStatus: 'Approved' },
        { id: 402, name: 'Sonal Mehta', email: 'sonal@mumbai.com', password: 'pass', city: 'Mumbai', chapter: 'All', role: 'City Admin', status: 'Active', approvalStatus: 'Approved' },

        // Surat - Chapter 1 (10 members)
        ...Array.from({ length: 10 }, (_, i) => ({
            id: 200 + i, name: `Surat C1 Member ${i + 1}`, email: `s1m${i + 1}@mib.com`, password: 'pass', city: 'Surat', chapter: 'Chapter 1', role: 'User', status: 'Active', approvalStatus: 'Approved'
        })),
        // Surat - Chapter 2 (8 members)
        ...Array.from({ length: 8 }, (_, i) => ({
            id: 220 + i, name: `Surat C2 Member ${i + 1}`, email: `s2m${i + 1}@mib.com`, password: 'pass', city: 'Surat', chapter: 'Chapter 2', role: 'User', status: 'Active', approvalStatus: 'Approved'
        })),
        // Surat - Chapter 3 (9 members)
        ...Array.from({ length: 9 }, (_, i) => ({
            id: 240 + i, name: `Surat C3 Member ${i + 1}`, email: `s3m${i + 1}@mib.com`, password: 'pass', city: 'Surat', chapter: 'Chapter 3', role: 'User', status: 'Active', approvalStatus: 'Approved'
        })),
        // Mumbai - Apple (10 members)
        ...Array.from({ length: 10 }, (_, i) => ({
            id: 300 + i, name: `Mumbai Apple Member ${i + 1}`, email: `ma${i + 1}@mib.com`, password: 'pass', city: 'Mumbai', chapter: 'Apple', role: 'User', status: 'Active', approvalStatus: 'Approved'
        })),
        // Mumbai - Banana (20 members)
        ...Array.from({ length: 20 }, (_, i) => ({
            id: 320 + i, name: `Mumbai Banana Member ${i + 1}`, email: `mb${i + 1}@mib.com`, password: 'pass', city: 'Mumbai', chapter: 'Banana', role: 'User', status: 'Active', approvalStatus: 'Approved'
        })),
    ],
    businessData: [],
    referralsData: [],
    visitorsData: [],
    pendingRequests: [],
};

// Helper to get initial data from localStorage or fallback to initialData
const getInitialData = () => {
    const storedData = localStorage.getItem('mib-admin-data');
    if (storedData) {
        try {
            const parsedData = JSON.parse(storedData);
            // For this update, we want to ensure the new chapters and dummy users are loaded
            // So we override them from initialData while keeping other state
            return { ...parsedData, chapters: initialData.chapters, users: initialData.users };
        } catch (error) {
            console.error('Failed to parse stored data:', error);
            return initialData;
        }
    }
    return initialData;
};

const DataContext = createContext(null);

export function DataProvider({ children }) {
    const [data, setData] = useState(getInitialData);
    const [loading, setLoading] = useState(false);
    const [pendingLoading, setPendingLoading] = useState(false);
    const [error, setError] = useState(null);

    // Admin management state
    const [cityAdmins, setCityAdmins] = useState([]);
    const [chapterAdmins, setChapterAdmins] = useState([]);
    const [adminsLoading, setAdminsLoading] = useState(false);
    const [membersForAssignment, setMembersForAssignment] = useState([]);

    // Chapter requests state
    const [pendingChapters, setPendingChapters] = useState([]);

    // Member transfer requests state
    const [pendingTransfers, setPendingTransfers] = useState([]);
    const [transfersLoading, setTransfersLoading] = useState(false);

    // Reports state
    const [reports, setReports] = useState([]);
    const [selectedReport, setSelectedReport] = useState(null);
    const [reportsLoading, setReportsLoading] = useState(false);
    const [chaptersLoading, setChaptersLoading] = useState(false);

    // Super Admin Access state — real data from backend
    const [superAdminSummary, setSuperAdminSummary] = useState(null);
    const [superAdminBusiness, setSuperAdminBusiness] = useState(null);
    const [superAdminReferrals, setSuperAdminReferrals] = useState(null);
    const [superAdminOneToOne, setSuperAdminOneToOne] = useState(null);
    const [superAdminVisitors, setSuperAdminVisitors] = useState(null);
    const [superAdminLoading, setSuperAdminLoading] = useState(false);

    // Real backend Users list state
    const [dashboardUsers, setDashboardUsers] = useState([]);
    const [dashboardUsersLoading, setDashboardUsersLoading] = useState(false);
    const [dashboardUsersError, setDashboardUsersError] = useState(null);

    // Simulated API fetch - replace with real API calls
    const fetchData = async () => {
        setLoading(true);
        try {
            // TODO: Replace with actual API endpoint
            // const response = await fetch('/api/dashboard');
            // const result = await response.json();
            // const result = await response.json();
            // setData(result);

            // For now, use mock data or local storage
            // We are already initializing from local storage, so we might not need to do anything here
            // unless we want to reset or simulate a fetch delay.
            // If data is empty (first run), we might want to ensure it has initial structure
            if (!data.users || data.users.length === 0) {
                setData(initialData);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch pending requests from backend API
    // Accepts optional token parameter for cases where localStorage might not be synced yet
    const fetchPendingRequests = async (authToken = null) => {
        console.log('[DataContext] fetchPendingRequests called with token:', authToken ? 'PROVIDED' : 'NOT PROVIDED');

        // Get token from parameter or localStorage
        const token = authToken || localStorage.getItem('mib-admin-token');
        console.log('[DataContext] Token to use:', token ? token.substring(0, 15) + '...' : 'NONE');

        if (!token) {
            console.warn('[DataContext] No token available, skipping fetch');
            return;
        }

        setPendingLoading(true);
        try {
            const pendingData = await getPendingRequests(token);
            console.log('[DataContext] Fetched pending requests:', pendingData);
            setData(prev => ({
                ...prev,
                pendingRequests: Array.isArray(pendingData) ? pendingData : []
            }));
            console.log('[DataContext] Pending requests updated in state');
        } catch (err) {
            console.error('[DataContext] Failed to fetch pending requests:', err);
            setError(err.message);
        } finally {
            setPendingLoading(false);
        }
    };

    // Approve a pending request - moves user from pending to users table
    const approveRequest = async (requestId) => {
        try {
            console.log('[DataContext] Approving request:', requestId);
            const result = await approvePendingRequest(requestId);
            console.log('[DataContext] Approve API result:', result);

            // Find the request that was approved to get its data
            const approvedRequest = data.pendingRequests.find(req => req.id === requestId);
            console.log('[DataContext] Approved request data:', approvedRequest);

            // Get user data from API response or use request data
            const newUserData = result.data || result.user || {};

            // Create the new user object to add to users table
            const newUser = {
                id: newUserData.userId || newUserData.id || requestId,
                name: newUserData.name || approvedRequest?.name || 'N/A',
                email: newUserData.email || approvedRequest?.email || 'N/A',
                phone: approvedRequest?.phone || approvedRequest?.phoneNumber || 'N/A',
                transactionDetails: approvedRequest?.transactionId || approvedRequest?.transactionDetails || 'N/A',
                city: approvedRequest?.city || 'N/A',
                cityId: approvedRequest?.cityId || 'N/A',
                chapter: approvedRequest?.chapter || 'N/A',
                chapterId: approvedRequest?.chapterId || 'N/A',
                business: '₹0',
                referrals: 0,
                visitors: 0,
                one2one: 0,
                status: 'Active'
            };

            console.log('[DataContext] New user to add:', newUser);

            // Update local state:
            // 1. Remove from pendingRequests
            // 2. Add to users array
            setData(prev => ({
                ...prev,
                pendingRequests: prev.pendingRequests.filter(req => req.id !== requestId),
                users: [...prev.users, newUser]
            }));

            console.log('[DataContext] User moved from pending to users table');
            return { success: true, user: newUser };
        } catch (err) {
            console.error('[DataContext] Failed to approve request:', err);
            throw err;
        }
    };

    // Deny a pending request - removes from pending requests
    const denyRequest = async (requestId, reason = 'Registration denied by administrator.') => {
        try {
            console.log('[DataContext] Denying request:', requestId, 'with reason:', reason);
            await denyPendingRequest(requestId, reason);
            console.log('[DataContext] Deny API call successful');

            // Remove from pendingRequests
            setData(prev => ({
                ...prev,
                pendingRequests: prev.pendingRequests.filter(req => req.id !== requestId)
            }));

            console.log('[DataContext] Request removed from pending list');
            return { success: true };
        } catch (err) {
            console.error('[DataContext] Failed to deny request:', err);
            throw err;
        }
    };

    // CRUD operations - ready for API integration
    const updateStat = async (statName, value) => {
        setData(prev => ({
            ...prev,
            stats: { ...prev.stats, [statName]: value }
        }));
        // TODO: API call to update stat
    };

    const addUser = async (user) => {
        setData(prev => {
            const newData = {
                ...prev,
                users: [...prev.users, { ...user, id: Date.now() }]
            };
            localStorage.setItem('mib-admin-data', JSON.stringify(newData));
            return newData;
        });
        // TODO: API call to add user
    };

    const fetchDashboardUsers = useCallback(async (params = {}) => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) return [];
        setDashboardUsersLoading(true);
        setDashboardUsersError(null);
        try {
            const res = await getAdminDashboardUsers(params);
            const list = Array.isArray(res?.users) ? res.users : Array.isArray(res) ? res : [];
            setDashboardUsers(list);
            return list;
        } catch (err) {
            console.error('[DataContext] Failed to fetch dashboard users:', err);
            setDashboardUsersError(err.message || 'Failed to load users');
            return [];
        } finally {
            setDashboardUsersLoading(false);
        }
    }, []);

    const createDirectUser = async (userData) => {
        const result = await createUser(userData);
        await fetchDashboardUsers();
        return result;
    };

    const removeDirectUser = async (userId) => {
        const result = await deleteUserApi(userId);
        await fetchDashboardUsers();
        return result;
    };

    const updateUser = async (userId, updates) => {
        setData(prev => {
            const newData = {
                ...prev,
                users: prev.users.map(u => u.id === userId ? { ...u, ...updates } : u)
            };
            localStorage.setItem('mib-admin-data', JSON.stringify(newData));
            return newData;
        });
        // TODO: API call to update user
    };

    const deleteUser = async (userId) => {
        setData(prev => {
            const newData = {
                ...prev,
                users: prev.users.filter(u => u.id !== userId)
            };
            localStorage.setItem('mib-admin-data', JSON.stringify(newData));
            return newData;
        });
        // TODO: API call to delete user
    };

    const addChapter = async (chapter) => {
        setData(prev => ({
            ...prev,
            chapters: [...prev.chapters, { ...chapter, id: Date.now() }]
        }));
        // TODO: API call to add chapter
    };

    // ==========================================
    // Admin Management Functions
    // ==========================================

    const fetchCityAdmins = async (search = '') => {
        setAdminsLoading(true);
        try {
            const admins = await getCityAdmins(search);
            console.log('[DataContext] Fetched city admins:', admins);
            setCityAdmins(Array.isArray(admins) ? admins : []);
        } catch (err) {
            console.error('[DataContext] Failed to fetch city admins:', err);
            setError(err.message);
            setCityAdmins([]);
        } finally {
            setAdminsLoading(false);
        }
    };

    const fetchChapterAdmins = async (search = '') => {
        setAdminsLoading(true);
        try {
            const admins = await getChapterAdmins(search);
            console.log('[DataContext] Fetched chapter admins:', admins);
            setChapterAdmins(Array.isArray(admins) ? admins : []);
        } catch (err) {
            console.error('[DataContext] Failed to fetch chapter admins:', err);
            setError(err.message);
            setChapterAdmins([]);
        } finally {
            setAdminsLoading(false);
        }
    };

    const removeAdminById = async (adminId) => {
        try {
            console.log('[DataContext] Removing admin:', adminId);
            await removeAdmin(adminId);
            // Remove from local state
            setCityAdmins(prev => prev.filter(a => a.id !== adminId));
            setChapterAdmins(prev => prev.filter(a => a.id !== adminId));
            return { success: true };
        } catch (err) {
            console.error('[DataContext] Failed to remove admin:', err);
            throw err;
        }
    };

    const fetchMembersForAssignment = async (search = '') => {
        try {
            const members = await getMembersForAssignment(search);
            console.log('[DataContext] Fetched members for assignment:', members);
            setMembersForAssignment(Array.isArray(members) ? members : []);
            return Array.isArray(members) ? members : [];
        } catch (err) {
            console.error('[DataContext] Failed to fetch members:', err);
            setMembersForAssignment([]);
            throw err;
        }
    };

    const assignNewAdmin = async (userId, role, cityId, chapterId = null) => {
        try {
            console.log('[DataContext] Assigning admin:', { userId, role, cityId, chapterId });
            const result = await assignAdmin(userId, role, cityId, chapterId);
            console.log('[DataContext] Admin assigned:', result);
            // Refresh the admin lists
            if (role === 'City_Admin') {
                await fetchCityAdmins();
            } else {
                await fetchChapterAdmins();
            }
            return { success: true, data: result };
        } catch (err) {
            console.error('[DataContext] Failed to assign admin:', err);
            throw err;
        }
    };

    // ==========================================
    // Chapter Request Management Functions
    // ==========================================

    const fetchPendingChapterRequests = async () => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) {
            console.warn('[DataContext] No token, skipping chapter requests fetch');
            return;
        }
        setChaptersLoading(true);
        try {
            const chapters = await getPendingChapters();
            console.log('[DataContext] Fetched pending chapters:', chapters);
            setPendingChapters(Array.isArray(chapters) ? chapters : []);
        } catch (err) {
            console.error('[DataContext] Failed to fetch pending chapters:', err);
            setError(err.message);
            setPendingChapters([]);
        } finally {
            setChaptersLoading(false);
        }
    };

    const approveChapterRequest = async (chapterId) => {
        try {
            console.log('[DataContext] Approving chapter:', chapterId);
            const result = await approveChapter(chapterId);
            console.log('[DataContext] Approve chapter result:', result);
            // Remove from pending list
            setPendingChapters(prev => prev.filter(ch => ch._id !== chapterId && ch.id !== chapterId));
            return { success: true, data: result };
        } catch (err) {
            console.error('[DataContext] Failed to approve chapter:', err);
            throw err;
        }
    };

    const rejectChapterRequest = async (chapterId, reason) => {
        try {
            console.log('[DataContext] Rejecting chapter:', chapterId, 'reason:', reason);
            const result = await rejectChapter(chapterId, reason);
            console.log('[DataContext] Reject chapter result:', result);
            // Remove from pending list
            setPendingChapters(prev => prev.filter(ch => ch._id !== chapterId && ch.id !== chapterId));
            return { success: true, data: result };
        } catch (err) {
            console.error('[DataContext] Failed to reject chapter:', err);
            throw err;
        }
    };

    // ==========================================
    // Member Transfer Request Management Functions
    // ==========================================

    const fetchPendingTransferRequests = async () => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) {
            console.warn('[DataContext] No token, skipping transfer requests fetch');
            return;
        }
        setTransfersLoading(true);
        try {
            const transfers = await getPendingTransfers();
            console.log('[DataContext] Fetched pending transfers:', transfers);
            setPendingTransfers(Array.isArray(transfers) ? transfers : []);
        } catch (err) {
            console.error('[DataContext] Failed to fetch pending transfers:', err);
            setError(err.message);
            setPendingTransfers([]);
        } finally {
            setTransfersLoading(false);
        }
    };

    const approveTransferRequest = async (transferId) => {
        try {
            console.log('[DataContext] Approving transfer:', transferId);
            const result = await approveTransfer(transferId);
            console.log('[DataContext] Approve transfer result:', result);
            // Remove from pending list
            setPendingTransfers(prev => prev.filter(t => t._id !== transferId && t.id !== transferId));
            return { success: true, data: result };
        } catch (err) {
            console.error('[DataContext] Failed to approve transfer:', err);
            throw err;
        }
    };

    const rejectTransferRequest = async (transferId, reason) => {
        try {
            console.log('[DataContext] Rejecting transfer:', transferId, 'reason:', reason);
            const result = await rejectTransfer(transferId, reason);
            console.log('[DataContext] Reject transfer result:', result);
            // Remove from pending list
            setPendingTransfers(prev => prev.filter(t => t._id !== transferId && t.id !== transferId));
            return { success: true, data: result };
        } catch (err) {
            console.error('[DataContext] Failed to reject transfer:', err);
            throw err;
        }
    };

    // ==========================================
    // Super Admin Access Functions
    // ==========================================

    // Fetch the all-in-one summary (populates dashboard stats)
    const fetchSuperAdminSummary = async () => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) {
            console.warn('[DataContext] No token, skipping super admin summary fetch');
            return;
        }
        setSuperAdminLoading(true);
        try {
            const summaryData = await getSuperAdminSummary();
            console.log('[DataContext] Fetched super admin summary:', summaryData);
            setSuperAdminSummary(summaryData);

            // Also update the dashboard stats from the grand totals
            if (summaryData?.grandTotal) {
                setData(prev => ({
                    ...prev,
                    stats: {
                        totalBusiness: summaryData.grandTotal.business || 0,
                        totalReferrals: summaryData.grandTotal.referrals || 0,
                        total121: summaryData.grandTotal.oneToOne || 0,
                        totalVisitors: summaryData.grandTotal.visitors || 0,
                    }
                }));
            }
        } catch (err) {
            console.error('[DataContext] Failed to fetch super admin summary:', err);
            setError(err.message);
        } finally {
            setSuperAdminLoading(false);
        }
    };

    // Fetch per-metric detailed data (cities → chapters → users)
    const fetchSuperAdminMetric = async (metric) => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) return;
        setSuperAdminLoading(true);
        try {
            let result;
            switch (metric) {
                case 'business':
                    result = await getSuperAdminBusiness();
                    setSuperAdminBusiness(result);
                    break;
                case 'referrals':
                    result = await getSuperAdminReferrals();
                    setSuperAdminReferrals(result);
                    break;
                case 'one-to-one':
                    result = await getSuperAdminOneToOne();
                    setSuperAdminOneToOne(result);
                    break;
                case 'visitors':
                    result = await getSuperAdminVisitors();
                    setSuperAdminVisitors(result);
                    break;
                default:
                    console.warn('[DataContext] Unknown super admin metric:', metric);
            }
            console.log(`[DataContext] Fetched super admin ${metric}:`, result);
        } catch (err) {
            console.error(`[DataContext] Failed to fetch super admin ${metric}:`, err);
            setError(err.message);
        } finally {
            setSuperAdminLoading(false);
        }
    };

    // ==========================================
    // Reports Management Functions
    // ==========================================

    const fetchReports = async (cityFilter = null) => {
        const token = localStorage.getItem('mib-admin-token');
        if (!token) {
            console.warn('[DataContext] No token, skipping reports fetch');
            return;
        }
        setReportsLoading(true);
        try {
            const data = await getEventReports(cityFilter);
            console.log('[DataContext] Fetched reports:', data);
            setReports(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('[DataContext] Failed to fetch reports:', err);
            setError(err.message);
            setReports([]);
        } finally {
            setReportsLoading(false);
        }
    };

    const fetchReportById = async (reportId) => {
        try {
            console.log('[DataContext] Fetching report:', reportId);
            const data = await getReportById(reportId);
            console.log('[DataContext] Fetched report detail:', data);
            setSelectedReport(data);
            return data;
        } catch (err) {
            console.error('[DataContext] Failed to fetch report:', err);
            throw err;
        }
    };

    const deleteReport = async (reportId) => {
        try {
            console.log('[DataContext] Deleting report:', reportId);
            await deleteEventReport(reportId);
            // Remove from local state
            setReports(prev => prev.filter(r => (r._id || r.id) !== reportId));
            // Clear selected if it was the deleted one
            if (selectedReport && (selectedReport._id === reportId || selectedReport.id === reportId)) {
                setSelectedReport(null);
            }
            console.log('[DataContext] Report deleted successfully');
            return { success: true };
        } catch (err) {
            console.error('[DataContext] Failed to delete report:', err);
            throw err;
        }
    };

    // Authentication State
    const [user, setUser] = useState(() => {
        const storedUser = localStorage.getItem('mib-admin-user');
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                // Check for token-based session (API login) or legacy password-based session
                if (parsed.token || parsed.password) return parsed;
                localStorage.removeItem('mib-admin-user');
            } catch (e) {
                localStorage.removeItem('mib-admin-user');
            }
        }
        return null;
    });

    const [loginLoading, setLoginLoading] = useState(false);

    const login = async (email, password) => {
        console.log('[DataContext] login called with email:', email);
        setLoginLoading(true);

        try {
            console.log('[DataContext] Calling signIn API...');
            const response = await signIn(email, password);
            console.log('[DataContext] signIn API response:', response);

            // Extract user data from the response
            // Adjust based on your actual API response structure
            const userData = response.user || response.data || response;
            console.log('[DataContext] Extracted user data:', userData);

            const loggedInUser = {
                id: userData.id,
                name: userData.name || userData.email?.split('@')[0] || 'User',
                email: userData.email || email,
                role: userData.role || 'Administrator',
                avatar: (userData.name || email).charAt(0).toUpperCase(),
                token: response.token || userData.token,
            };

            console.log('[DataContext] Setting logged in user:', loggedInUser);
            setUser(loggedInUser);
            localStorage.setItem('mib-admin-user', JSON.stringify(loggedInUser));

            // Extract token from various possible response structures
            // Your backend returns: { success: true, user: { token: "...", ... } }
            const token = response.token ||
                response.user?.token ||
                response.accessToken ||
                response.data?.token ||
                response.data?.accessToken ||
                userData.token ||
                userData.accessToken;

            console.log('[DataContext] Token extraction check:');
            console.log('  - response.token:', response.token);
            console.log('  - response.user?.token:', response.user?.token);
            console.log('  - userData.token:', userData.token);
            console.log('  - Final extracted token:', token ? token.substring(0, 10) + '...' : 'NONE');

            // Store token if available
            if (token) {
                console.log('[DataContext] Storing auth token:', token.substring(0, 10) + '...');
                localStorage.setItem('mib-admin-token', token);

                // Fetch pending requests after successful login - pass token directly!
                console.log('[DataContext] Fetching pending requests with token directly...');
                await fetchPendingRequests(token);
                // Also fetch pending chapter and transfer requests
                await fetchPendingChapterRequests();
                await fetchPendingTransferRequests();
                // Fetch super admin summary to populate dashboard stats from real data
                await fetchSuperAdminSummary();
                await fetchDashboardUsers();
            } else {
                console.warn('[DataContext] WARNING: No token found in login response! Pending requests will not work.');
            }

            return { success: true, user: loggedInUser };
        } catch (error) {
            console.error('[DataContext] Login failed:', error);
            return { success: false, error: error.message || 'Login failed' };
        } finally {
            setLoginLoading(false);
        }
    };

    const logout = () => {
        console.log('[DataContext] Logging out user');
        setUser(null);
        localStorage.removeItem('mib-admin-user');
        localStorage.removeItem('mib-admin-token');
        // Clear pending requests on logout
        setData(prev => ({ ...prev, pendingRequests: [] }));
        setDashboardUsers([]);
    };

    useEffect(() => {
        fetchData();
        // Only fetch pending requests if user is already authenticated (has token)
        const token = localStorage.getItem('mib-admin-token');
        if (token) {
            console.log('[DataContext] User has token, fetching pending requests on mount...');
            fetchPendingRequests();
            fetchPendingChapterRequests();
            fetchPendingTransferRequests();
            // Fetch super admin summary to populate real dashboard stats
            fetchSuperAdminSummary();
            fetchDashboardUsers();
        } else {
            console.log('[DataContext] No token found, skipping pending requests fetch');
        }
    }, []);

    return (
        <DataContext.Provider value={{
            data,
            loading,
            pendingLoading,
            loginLoading,
            adminsLoading,
            error,
            user,
            isAuthenticated: !!user,
            login,
            logout,
            fetchData,
            fetchPendingRequests,
            approveRequest,
            denyRequest,
            updateStat,
            addUser,
            updateUser,
            deleteUser,
            addChapter,
            // Admin management
            cityAdmins,
            chapterAdmins,
            membersForAssignment,
            fetchCityAdmins,
            fetchChapterAdmins,
            removeAdminById,
            fetchMembersForAssignment,
            assignNewAdmin,
            // Chapter request management
            pendingChapters,
            chaptersLoading,
            fetchPendingChapterRequests,
            approveChapterRequest,
            rejectChapterRequest,
            // Member transfer request management
            pendingTransfers,
            transfersLoading,
            fetchPendingTransferRequests,
            approveTransferRequest,
            rejectTransferRequest,
            // Reports management
            reports,
            selectedReport,
            reportsLoading,
            fetchReports,
            fetchReportById,
            deleteReport,
            // Super Admin Access data
            superAdminSummary,
            superAdminBusiness,
            superAdminReferrals,
            superAdminOneToOne,
            superAdminVisitors,
            superAdminLoading,
            fetchSuperAdminSummary,
            fetchSuperAdminMetric,
            // Real backend users
            dashboardUsers,
            dashboardUsersLoading,
            dashboardUsersError,
            fetchDashboardUsers,
            createDirectUser,
            removeDirectUser,
        }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData() {
    const context = useContext(DataContext);
    if (!context) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
}

