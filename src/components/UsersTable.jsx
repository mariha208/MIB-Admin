import { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown, UserPlus, RefreshCw, Loader2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatIndianCurrency } from '../utils/formatters';
import AddUserModal from './AddUserModal';

export default function UsersTable() {
    const {
        data,
        dashboardUsers,
        dashboardUsersLoading,
        dashboardUsersError,
        fetchDashboardUsers,
    } = useData();

    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        city: '',
        chapter: ''
    });
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const hasToken = !!localStorage.getItem('mib-admin-token');

    useEffect(() => {
        if (hasToken) {
            fetchDashboardUsers();
        }
    }, [hasToken, fetchDashboardUsers]);

    const normalizedUsers = useMemo(() => {
        const source = hasToken ? dashboardUsers : data.users;
        return (Array.isArray(source) ? source : []).map((u) => {
            const city = u.cityName || u.city || '—';
            const chapter = u.chapterName || u.chapter || '—';
            const businessDisplay =
                typeof u.business === 'number'
                    ? `₹${formatIndianCurrency(u.business)}`
                    : (u.business || '₹0');

            return {
                id: u.id,
                name: u.name || 'N/A',
                email: u.email || '',
                phone: u.phone || '',
                city,
                chapter,
                business: businessDisplay,
                referrals: u.referrals ?? 0,
                visitors: u.visitors ?? 0,
                status: u.status || 'Active',
            };
        });
    }, [hasToken, dashboardUsers, data.users]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return normalizedUsers.filter(user => {
            const matchesSearch = !q ||
                user.name.toLowerCase().includes(q) ||
                user.email.toLowerCase().includes(q) ||
                user.phone.toLowerCase().includes(q) ||
                user.id.toString().toLowerCase().includes(q);
            const matchesCity = filters.city === '' || user.city === filters.city;
            const matchesChapter = filters.chapter === '' || user.chapter === filters.chapter;

            return matchesSearch && matchesCity && matchesChapter;
        });
    }, [normalizedUsers, searchQuery, filters]);

    const uniqueCities = useMemo(
        () => [...new Set(normalizedUsers.map(u => u.city).filter(c => c && c !== '—'))],
        [normalizedUsers]
    );
    const uniqueChapters = useMemo(
        () => [...new Set(normalizedUsers.map(u => u.chapter).filter(c => c && c !== '—'))],
        [normalizedUsers]
    );

    return (
        <div className="users-page animate-fade-in">
            <div className="table-controls" style={{ flexWrap: 'wrap', gap: '12px' }}>
                <div className="search-box">
                    <Search className="search-icon" size={18} />
                    <input
                        type="text"
                        placeholder="Search by name, email, phone, or ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="filter-group" style={{ flexWrap: 'wrap' }}>
                    <div className="filter-select-wrapper">
                        <select
                            value={filters.city}
                            onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                        >
                            <option value="">All Cities</option>
                            {uniqueCities.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <ChevronDown className="select-arrow" size={16} />
                    </div>

                    <div className="filter-select-wrapper">
                        <select
                            value={filters.chapter}
                            onChange={(e) => setFilters(prev => ({ ...prev, chapter: e.target.value }))}
                        >
                            <option value="">All Chapters</option>
                            {uniqueChapters.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <ChevronDown className="select-arrow" size={16} />
                    </div>

                    {hasToken && (
                        <button
                            type="button"
                            className="icon-btn edit"
                            onClick={() => fetchDashboardUsers()}
                            disabled={dashboardUsersLoading}
                            title="Refresh Users"
                            style={{
                                padding: '10px 14px',
                                borderRadius: 'var(--radius-md)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '13px',
                                fontWeight: 600,
                            }}
                        >
                            {dashboardUsersLoading ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />}
                            <span>Refresh</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        style={{
                            padding: '10px 18px',
                            borderRadius: 'var(--radius-md)',
                            border: 'none',
                            background: 'var(--accent-gradient)',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '13px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: 'var(--shadow-glow)',
                        }}
                    >
                        <UserPlus size={16} />
                        <span>Add User</span>
                    </button>
                </div>
            </div>

            {dashboardUsersError && (
                <div
                    style={{
                        marginBottom: '16px',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        color: '#EF4444',
                        fontSize: '13px',
                    }}
                >
                    {dashboardUsersError}
                </div>
            )}

            <div className="table-container">
                {dashboardUsersLoading && normalizedUsers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <Loader2 size={32} className="spin" style={{ marginBottom: '12px' }} />
                        <p>Loading users from database...</p>
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Chapter</th>
                                <th>City</th>
                                <th>Business</th>
                                <th>Referrals</th>
                                <th>Visitors</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map((user) => (
                                    <tr key={user.id}>
                                        <td>
                                            <span className="id-badge" title={String(user.id)}>
                                                #{String(user.id).slice(0, 8)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="user-info">
                                                <div className="user-avatar">{user.name.charAt(0)}</div>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span className="user-name">{user.name}</span>
                                                    {(user.email || user.phone) && (
                                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                            {user.email}{user.email && user.phone ? ' • ' : ''}{user.phone}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td>{user.chapter}</td>
                                        <td>{user.city}</td>
                                        <td><span className="business-value">{user.business}</span></td>
                                        <td>{user.referrals}</td>
                                        <td>{user.visitors}</td>
                                        <td>
                                            <span className={`status-pill ${user.status.toLowerCase()}`}>
                                                {user.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="8" className="no-results">
                                        No users found matching your criteria.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <AddUserModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
            />
        </div>
    );
}
