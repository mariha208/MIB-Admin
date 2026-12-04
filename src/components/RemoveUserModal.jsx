import { useState, useEffect, useMemo } from 'react';
import { X, Search, UserMinus, Trash2, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getAdminDashboardUsers } from '../services/dataService';
import { useData } from '../context/DataContext';

export default function RemoveUserModal({ isOpen, onClose, onUserRemoved }) {
    const { removeDirectUser, user: currentUser } = useData();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [removing, setRemoving] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        const loadUsers = async () => {
            setLoading(true);
            setError('');
            try {
                const res = await getAdminDashboardUsers({ page: 1, limit: 200 });
                if (!cancelled) {
                    setUsers(Array.isArray(res?.users) ? res.users : []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Failed to load users.');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        loadUsers();
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                (u.name && u.name.toLowerCase().includes(q)) ||
                (u.email && u.email.toLowerCase().includes(q)) ||
                (u.cityName && u.cityName.toLowerCase().includes(q)) ||
                (u.chapterName && u.chapterName.toLowerCase().includes(q))
        );
    }, [users, searchQuery]);

    if (!isOpen) return null;

    const handleClose = () => {
        setSearchQuery('');
        setSelectedUser(null);
        setError('');
        setSuccessMessage('');
        onClose();
    };

    const handleConfirmRemove = async () => {
        if (!selectedUser) return;
        setRemoving(true);
        setError('');
        setSuccessMessage('');
        try {
            await removeDirectUser(selectedUser.id);
            setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id));
            setSuccessMessage(`Removed "${selectedUser.name}" (${selectedUser.email}) from database.`);
            setSelectedUser(null);
            if (onUserRemoved) {
                onUserRemoved();
            }
        } catch (err) {
            setError(err.message || 'Failed to remove user.');
        } finally {
            setRemoving(false);
        }
    };

    return (
        <div className="modal-overlay animate-fade-in" onClick={handleClose}>
            <div
                className="modal-content"
                style={{ maxWidth: '620px', maxHeight: '90vh', overflowY: 'auto' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <UserMinus size={20} style={{ color: '#EF4444' }} />
                        <h2 className="modal-title">
                            {selectedUser ? 'Confirm Remove User' : 'Remove User'}
                        </h2>
                    </div>
                    <button className="close-btn" onClick={handleClose} aria-label="Close">
                        <X size={22} />
                    </button>
                </div>

                <div className="control-form" style={{ gap: 'var(--spacing-md)' }}>
                    {error && (
                        <div
                            style={{
                                padding: '10px 14px',
                                borderRadius: 'var(--radius-md)',
                                background: 'rgba(239, 68, 68, 0.12)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                color: '#EF4444',
                                fontSize: '13px',
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {successMessage && (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '12px 14px',
                                borderRadius: 'var(--radius-md)',
                                background: 'rgba(16, 185, 129, 0.12)',
                                border: '1px solid rgba(16, 185, 129, 0.35)',
                                color: '#10B981',
                                fontSize: '13px',
                            }}
                        >
                            <CheckCircle2 size={18} />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {selectedUser ? (
                        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '12px',
                                    padding: '14px 16px',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'rgba(239, 68, 68, 0.12)',
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                    color: '#EF4444',
                                }}
                            >
                                <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
                                <div style={{ fontSize: '13px', lineHeight: 1.5 }}>
                                    <strong>Permanent action:</strong> This will delete{' '}
                                    <strong>{selectedUser.name}</strong> ({selectedUser.email}) and their login credentials from the database.
                                </div>
                            </div>

                            <div
                                style={{
                                    background: 'rgba(255, 255, 255, 0.03)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-md)',
                                    padding: '14px 16px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '8px',
                                    fontSize: '13px',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Name</span>
                                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{selectedUser.name}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Email</span>
                                    <span style={{ color: 'var(--text-primary)' }}>{selectedUser.email}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>City / Chapter</span>
                                    <span style={{ color: 'var(--text-primary)' }}>
                                        {selectedUser.cityName || '—'} / {selectedUser.chapterName || '—'}
                                    </span>
                                </div>
                            </div>

                            <div className="modal-footer" style={{ marginTop: 0, paddingTop: '16px' }}>
                                <button
                                    type="button"
                                    className="outline-btn"
                                    onClick={() => {
                                        setSelectedUser(null);
                                        setError('');
                                    }}
                                    disabled={removing}
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmRemove}
                                    disabled={removing}
                                    style={{
                                        padding: '0.75rem 1.5rem',
                                        borderRadius: '12px',
                                        border: 'none',
                                        background: '#EF4444',
                                        color: 'white',
                                        fontWeight: 600,
                                        cursor: removing ? 'not-allowed' : 'pointer',
                                        opacity: removing ? 0.7 : 1,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    {removing ? (
                                        <>
                                            <Loader2 size={16} className="spin" /> Removing...
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 size={16} /> Confirm Remove
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="search-box" style={{ maxWidth: '100%' }}>
                                <Search className="search-icon" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search user by name, email, city, or chapter..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            <div
                                style={{
                                    maxHeight: '340px',
                                    overflowY: 'auto',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-md)',
                                }}
                            >
                                {loading ? (
                                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                                        <Loader2 size={24} className="spin" style={{ marginBottom: '8px' }} />
                                        <div>Loading users...</div>
                                    </div>
                                ) : filteredUsers.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                                        No users found.
                                    </div>
                                ) : (
                                    filteredUsers.map((u) => {
                                        const isSelf = currentUser?.id && u.id === currentUser.id;
                                        return (
                                            <div
                                                key={u.id}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: '12px',
                                                    padding: '12px 14px',
                                                    borderBottom: '1px solid var(--border-color)',
                                                }}
                                            >
                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
                                                        {u.name}
                                                    </div>
                                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {u.email}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                        {u.cityName || '—'} • {u.chapterName || '—'}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={isSelf}
                                                    onClick={() => {
                                                        setError('');
                                                        setSuccessMessage('');
                                                        setSelectedUser(u);
                                                    }}
                                                    title={isSelf ? 'Cannot delete your own logged-in account' : `Remove ${u.name}`}
                                                    style={{
                                                        padding: '8px 12px',
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(239, 68, 68, 0.4)',
                                                        background: 'rgba(239, 68, 68, 0.1)',
                                                        color: '#EF4444',
                                                        fontWeight: 600,
                                                        fontSize: '12px',
                                                        cursor: isSelf ? 'not-allowed' : 'pointer',
                                                        opacity: isSelf ? 0.45 : 1,
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <Trash2 size={14} />
                                                    <span>{isSelf ? 'Current' : 'Remove'}</span>
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <div className="modal-footer" style={{ marginTop: 0, paddingTop: '16px' }}>
                                <button
                                    type="button"
                                    className="outline-btn"
                                    onClick={handleClose}
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    Close
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
