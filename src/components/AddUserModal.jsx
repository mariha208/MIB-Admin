import { useState, useEffect } from 'react';
import { X, Eye, EyeOff, RefreshCw, Copy, Check, CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { getAdminCities, getAdminChapters } from '../services/dataService';
import { useData } from '../context/DataContext';

const INITIAL_FORM = {
    name: '',
    email: '',
    password: '',
    phone: '',
    cityId: '',
    chapterId: '',
    transactionDetails: 'Manual admin creation',
    role: 'Member',
};

function generateTempPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const special = '@#$!';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    pwd += special.charAt(Math.floor(Math.random() * special.length));
    pwd += Math.floor(10 + Math.random() * 89);
    return pwd;
}

export default function AddUserModal({ isOpen, onClose, onUserCreated }) {
    const { createDirectUser } = useData();
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [cities, setCities] = useState([]);
    const [chapters, setChapters] = useState([]);
    const [loadingCities, setLoadingCities] = useState(false);
    const [loadingChapters, setLoadingChapters] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(true);
    const [error, setError] = useState('');
    const [createdAccount, setCreatedAccount] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        const loadCities = async () => {
            setLoadingCities(true);
            try {
                const list = await getAdminCities();
                if (!cancelled) {
                    const activeCities = (Array.isArray(list) ? list : []).filter(
                        (c) => c.isActive !== false
                    );
                    setCities(activeCities);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Failed to load cities.');
                }
            } finally {
                if (!cancelled) setLoadingCities(false);
            }
        };
        loadCities();
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !formData.cityId) {
            setChapters([]);
            return;
        }
        let cancelled = false;
        const loadChapters = async () => {
            setLoadingChapters(true);
            try {
                const list = await getAdminChapters(formData.cityId);
                if (!cancelled) {
                    const activeChapters = (Array.isArray(list) ? list : []).filter(
                        (ch) => ch.isActive !== false
                    );
                    setChapters(activeChapters);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Failed to load chapters for selected city.');
                }
            } finally {
                if (!cancelled) setLoadingChapters(false);
            }
        };
        loadChapters();
        return () => {
            cancelled = true;
        };
    }, [isOpen, formData.cityId]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setError('');
        setFormData((prev) => ({
            ...prev,
            [name]: value,
            ...(name === 'cityId' ? { chapterId: '' } : {}),
        }));
    };

    const handleGeneratePassword = () => {
        setError('');
        setShowPassword(true);
        setFormData((prev) => ({ ...prev, password: generateTempPassword() }));
    };

    const handleResetForAnother = () => {
        setCreatedAccount(null);
        setCopied(false);
        setError('');
        setFormData(INITIAL_FORM);
    };

    const handleClose = () => {
        setCreatedAccount(null);
        setCopied(false);
        setError('');
        setFormData(INITIAL_FORM);
        onClose();
    };

    const handleCopyCredentials = async () => {
        if (!createdAccount) return;
        const text = `MIB Login Credentials\nEmail: ${createdAccount.email}\nPassword: ${createdAccount.password}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Clipboard may be unavailable in non-HTTPS contexts
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const payload = {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            phone: formData.phone.trim(),
            cityId: formData.cityId,
            chapterId: formData.chapterId,
            transactionDetails: formData.transactionDetails.trim() || 'Manual admin creation',
            role: formData.role,
        };

        if (payload.name.length < 2) {
            setError('Name must be at least 2 characters.');
            return;
        }
        if (payload.password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }
        if (payload.phone.length < 10) {
            setError('Phone number must be at least 10 characters.');
            return;
        }
        if (!payload.cityId || !payload.chapterId) {
            setError('Please select both a City and a Chapter.');
            return;
        }

        setSubmitting(true);
        try {
            const result = await createDirectUser(payload);
            const selectedCity = cities.find((c) => c.id === payload.cityId);
            const selectedChapter = chapters.find((ch) => ch.id === payload.chapterId);

            setCreatedAccount({
                id: result?.data?.id || result?.id,
                name: payload.name,
                email: payload.email,
                password: payload.password,
                role: payload.role,
                cityName: selectedCity?.cityName || '',
                chapterName: selectedChapter?.chapterName || '',
            });

            if (onUserCreated) {
                onUserCreated();
            }
        } catch (err) {
            setError(err.message || 'Failed to create user.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay animate-fade-in" onClick={handleClose}>
            <div
                className="modal-content"
                style={{ maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <UserPlus size={20} style={{ color: 'var(--accent-primary)' }} />
                        <h2 className="modal-title">
                            {createdAccount ? 'User Account Created' : 'Add New User'}
                        </h2>
                    </div>
                    <button className="close-btn" onClick={handleClose} aria-label="Close">
                        <X size={22} />
                    </button>
                </div>

                {createdAccount ? (
                    <div className="control-form animate-fade-in" style={{ gap: 'var(--spacing-lg)' }}>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '14px 16px',
                                borderRadius: 'var(--radius-md)',
                                background: 'rgba(16, 185, 129, 0.12)',
                                border: '1px solid rgba(16, 185, 129, 0.35)',
                                color: '#10B981',
                            }}
                        >
                            <CheckCircle2 size={22} />
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '14px' }}>
                                    User saved to database!
                                </div>
                                <div style={{ fontSize: '12px', opacity: 0.9 }}>
                                    Share the credentials below with {createdAccount.name} when they are ready to log in.
                                </div>
                            </div>
                        </div>

                        <div
                            style={{
                                background: 'rgba(255, 255, 255, 0.03)',
                                border: '1px solid var(--border-color)',
                                borderRadius: 'var(--radius-md)',
                                padding: '16px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Name</span>
                                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{createdAccount.name}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>City / Chapter</span>
                                <span style={{ color: 'var(--text-primary)' }}>
                                    {createdAccount.cityName} / {createdAccount.chapterName}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Email</span>
                                <code style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{createdAccount.email}</code>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Password</span>
                                <code style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{createdAccount.password}</code>
                            </div>
                        </div>

                        <div className="modal-footer" style={{ marginTop: 0, paddingTop: '16px' }}>
                            <button
                                type="button"
                                className="outline-btn"
                                onClick={handleCopyCredentials}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    color: 'var(--text-primary)',
                                }}
                            >
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? 'Copied!' : 'Copy Credentials'}
                            </button>
                            <button
                                type="button"
                                className="outline-btn"
                                onClick={handleResetForAnother}
                                style={{ color: 'var(--text-primary)' }}
                            >
                                Add Another
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: 'var(--accent-gradient)',
                                    color: 'white',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="control-form" style={{ gap: 'var(--spacing-md)' }}>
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

                        <div className="field-group">
                            <div className="field-item">
                                <label className="field-label">Full Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Rahul Sharma"
                                    className="control-input"
                                    required
                                />
                            </div>
                            <div className="field-item">
                                <label className="field-label">Phone Number *</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="e.g. 9876543210"
                                    className="control-input"
                                    required
                                />
                            </div>
                        </div>

                        <div className="field-item">
                            <label className="field-label">Email Address *</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="user@example.com"
                                className="control-input"
                                required
                            />
                        </div>

                        <div className="field-item">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                <label className="field-label" style={{ marginBottom: 0 }}>Password * (min 8 chars)</label>
                                <button
                                    type="button"
                                    onClick={handleGeneratePassword}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--accent-primary)',
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                    }}
                                >
                                    <RefreshCw size={12} /> Generate
                                </button>
                            </div>
                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Minimum 8 characters"
                                    className="control-input"
                                    style={{ width: '100%', paddingRight: '42px' }}
                                    required
                                    minLength={8}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--text-muted)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                    }}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="field-group">
                            <div className="field-item">
                                <label className="field-label">City *</label>
                                <select
                                    name="cityId"
                                    value={formData.cityId}
                                    onChange={handleChange}
                                    className="control-input"
                                    disabled={loadingCities}
                                    required
                                >
                                    <option value="">
                                        {loadingCities ? 'Loading cities...' : 'Select City'}
                                    </option>
                                    {cities.map((city) => (
                                        <option key={city.id} value={city.id}>
                                            {city.cityName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="field-item">
                                <label className="field-label">Chapter *</label>
                                <select
                                    name="chapterId"
                                    value={formData.chapterId}
                                    onChange={handleChange}
                                    className="control-input"
                                    disabled={!formData.cityId || loadingChapters}
                                    required
                                >
                                    <option value="">
                                        {!formData.cityId
                                            ? 'Select a city first'
                                            : loadingChapters
                                                ? 'Loading chapters...'
                                                : 'Select Chapter'}
                                    </option>
                                    {chapters.map((ch) => (
                                        <option key={ch.id} value={ch.id}>
                                            {ch.chapterName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="field-group">
                            <div className="field-item">
                                <label className="field-label">Transaction / Reference *</label>
                                <input
                                    type="text"
                                    name="transactionDetails"
                                    value={formData.transactionDetails}
                                    onChange={handleChange}
                                    placeholder="e.g. Manual admin creation"
                                    className="control-input"
                                    required
                                />
                            </div>
                            <div className="field-item">
                                <label className="field-label">Role</label>
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleChange}
                                    className="control-input"
                                >
                                    <option value="Member">Member</option>
                                    <option value="Super_Admin">Super Admin</option>
                                </select>
                            </div>
                        </div>

                        <div className="modal-footer" style={{ marginTop: '8px', paddingTop: '16px' }}>
                            <button
                                type="button"
                                className="outline-btn"
                                onClick={handleClose}
                                disabled={submitting}
                                style={{ color: 'var(--text-primary)' }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: 'var(--accent-gradient)',
                                    color: 'white',
                                    fontWeight: 600,
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    opacity: submitting ? 0.7 : 1,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: 'var(--shadow-glow)',
                                }}
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 size={16} className="spin" /> Creating...
                                    </>
                                ) : (
                                    <>
                                        <UserPlus size={16} /> Create User
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
