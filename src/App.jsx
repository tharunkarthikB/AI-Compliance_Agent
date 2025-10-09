import React, { useState, useEffect, useMemo } from 'react';
// The import for './App.css' is removed to prevent file resolution errors.
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, Pencil, Trash2, Loader, CheckCircle, XCircle, LogIn, UserPlus, Eye, EyeOff, LogOut } from 'lucide-react';

// --- Firebase Setup ---
import { initializeApp } from "firebase/app";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    onAuthStateChanged,
    signOut
} from 'firebase/auth';
import { 
    getFirestore, 
    collection, 
    addDoc, 
    query, 
    onSnapshot,
    deleteDoc,
    doc,
    updateDoc
} from 'firebase/firestore';

// --- Styles Component ---
// All CSS is now embedded here. This makes the component self-contained
// and permanently fixes the "Could not resolve ./App.css" error.
const AppStyles = () => (
  <style>{`
    :root {
      --slate-100: #f1f5f9; --slate-200: #e2e8f0; --slate-300: #cbd5e1; --slate-400: #94a3b8;
      --slate-500: #64748b; --slate-600: #475569; --slate-700: #334155; --slate-800: #1e293b;
      --slate-900: #0f172a; --indigo-400: #818cf8; --indigo-500: #6366f1; --indigo-600: #4f46e5;
      --indigo-500-alpha: rgba(99, 102, 241, 0.25); --slate-700-alpha: rgba(51, 65, 85, 0.6);
      --green-400: #4ade80; --red-400: #f87171; --blue-400: #60a5fa;
      --green-400-alpha: rgba(74, 222, 128, 0.1); --red-400-alpha: rgba(248, 113, 113, 0.1);
      --blue-400-alpha: rgba(96, 165, 250, 0.1);
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #root { height: 100%; }
    body {
      font-family: 'Inter', sans-serif; background-color: var(--slate-900);
      color: var(--slate-200); -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
    }
    .loading-screen, .auth-container {
      display: grid; place-items: center; min-height: 100vh; width: 100%; padding: 2rem;
    }
    .auth-form-container {
      width: 100%; max-width: 400px; background-color: var(--slate-800); padding: 2.5rem;
      border-radius: 0.75rem; border: 1px solid var(--slate-700);
      box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
    }
    .auth-title { font-size: 1.5rem; font-weight: 600; color: var(--slate-100); text-align: center; margin-bottom: 0.5rem; }
    .auth-subtitle { color: var(--slate-400); text-align: center; margin-bottom: 2rem; }
    .auth-error {
      background-color: var(--red-400-alpha); color: var(--red-400); padding: 0.75rem;
      border-radius: 0.5rem; text-align: center; margin-bottom: 1rem; font-size: 0.875rem;
    }
    .auth-form { display: flex; flex-direction: column; gap: 1.25rem; }
    .form-group { display: flex; flex-direction: column; text-align: left; }
    .form-group label { color: var(--slate-300); font-size: 0.875rem; margin-bottom: 0.5rem; }
    .form-group input {
      background-color: var(--slate-700); border: 1px solid var(--slate-600); color: var(--slate-200);
      padding: 0.75rem 1rem; border-radius: 0.5rem; font-size: 1rem;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .form-group input:focus { outline: none; border-color: var(--indigo-500); box-shadow: 0 0 0 3px var(--indigo-500-alpha); }
    .password-wrapper { position: relative; display: flex; align-items: center; }
    .password-wrapper input { width: 100%; padding-right: 3rem; }
    .password-toggle-btn {
      position: absolute; right: 0.5rem; background: none; border: none;
      color: var(--slate-400); cursor: pointer; padding: 0.5rem;
    }
    .auth-footer-text { color: var(--slate-400); text-align: center; margin-top: 1.5rem; font-size: 0.875rem; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 0.625rem 1.25rem; border-radius: 0.5rem; font-weight: 600;
      border: 1px solid transparent; cursor: pointer; transition: background-color 0.2s;
    }
    .btn-primary { background-color: var(--indigo-600); color: white; }
    .btn-primary:hover { background-color: var(--indigo-500); }
    .btn-primary:disabled { background-color: var(--slate-500); opacity: 0.7; cursor: not-allowed; }
    .btn-secondary { background-color: var(--slate-600); color: var(--slate-100); }
    .btn-secondary:hover { background-color: var(--slate-500); }
    .btn-link { background: none; border: none; color: var(--indigo-400); font-weight: 600; margin-left: 0.5rem; cursor: pointer; }
    .btn-link:hover { text-decoration: underline; }
    .dashboard-container { padding: 1rem 2rem; max-width: 1400px; margin: 0 auto; }
    .dashboard-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--slate-700);
    }
    .dashboard-header h1 { font-size: 2.25rem; font-weight: 700; }
    .header-actions { display: flex; gap: 1rem; }
    .btn-export { background-color: transparent; border: 1px solid var(--slate-600); color: var(--slate-200); }
    .btn-export:hover { background-color: var(--slate-700); }
    .analytics-summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 1.5rem;
        margin-bottom: 2rem;
    }
    .stat-card {
        background-color: var(--slate-800);
        padding: 1.5rem;
        border-radius: 0.75rem;
        border: 1px solid var(--slate-700);
    }
    .stat-title {
        font-size: 0.875rem;
        color: var(--slate-400);
        margin-bottom: 0.5rem;
        font-weight: 500;
    }
    .stat-value {
        font-size: 2.25rem;
        font-weight: 700;
        color: var(--slate-100);
    }
    .table-wrapper { background-color: var(--slate-800); border: 1px solid var(--slate-700); border-radius: 0.75rem; overflow-x: auto; }
    .invoice-table { width: 100%; border-collapse: collapse; }
    .invoice-table th, .invoice-table td { padding: 1rem 1.5rem; text-align: left; white-space: nowrap; }
    .invoice-table thead { border-bottom: 2px solid var(--slate-700); }
    .invoice-table th { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; color: var(--slate-400); }
    .invoice-table tbody tr { border-bottom: 1px solid var(--slate-700); }
    .invoice-table tbody tr:last-child { border-bottom: none; }
    .invoice-table tbody tr:hover { background-color: var(--slate-700-alpha); }
    .status-pill {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.75rem;
      border-radius: 9999px; font-size: 0.875rem; font-weight: 500;
    }
    .status-completed { background-color: var(--green-400-alpha); color: var(--green-400); }
    .status-error { background-color: var(--red-400-alpha); color: var(--red-400); }
    .status-processing { background-color: var(--blue-400-alpha); color: var(--blue-400); }
    .spinner { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .action-buttons { display: flex; gap: 0.5rem; align-items: center; }
    .action-buttons button { background: none; border: none; color: var(--slate-400); cursor: pointer; padding: 0.25rem; display: flex; align-items: center;}
    .action-buttons button:hover { color: var(--indigo-400); }
    .action-buttons svg { width: 1.125rem; height: 1.125rem; }
    .modal-backdrop {
      position: fixed; inset: 0; background-color: rgba(0, 0, 0, 0.8);
      display: grid; place-items: center; z-index: 50; padding: 1rem;
    }
    .modal-content {
      background-color: var(--slate-800); border: 1px solid var(--slate-700);
      border-radius: 0.75rem; width: 100%; max-width: 600px;
    }
    .modal-header {
      padding: 1.5rem; border-bottom: 1px solid var(--slate-700);
      display: flex; justify-content: space-between; align-items: center;
    }
    .modal-header h2 { font-size: 1.25rem; font-weight: 600; }
    .modal-close-btn { background: none; border: none; color: var(--slate-400); cursor: pointer; }
    .modal-close-btn:hover { color: var(--slate-200); }
    .modal-body { padding: 1.5rem; }
    .modal-footer {
      padding: 1.5rem; border-top: 1px solid var(--slate-700);
      display: flex; justify-content: flex-end; gap: 0.75rem;
    }
    .upload-area {
      border: 2px dashed var(--slate-600); border-radius: 0.5rem; padding: 2rem;
      text-align: center; color: var(--slate-400); cursor: pointer; transition: border-color 0.2s;
    }
    .upload-area:hover { border-color: var(--indigo-500); }
    .file-list { margin-top: 1.5rem; text-align: left; font-size: 0.875rem; }
    .file-list ul { list-style: none; padding: 0; margin-top: 0.5rem; }
    .file-list li { padding: 0.5rem; background-color: var(--slate-700); border-radius: 0.25rem; margin-bottom: 0.25rem; }
    .edit-form .form-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 1.5rem;
    }
  `}</style>
);


// --- Environment-Specific API URL ---
// --- Environment-Specific API URL ---
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://ai-compliance-backend-final.onrender.com';


const firebaseConfig = {
  apiKey: "AIzaSyBWjXtIpre4cQKFxRHQkrvgbxbsOb-JPbA",
  authDomain: "ai-compliance-agent-4a247.firebaseapp.com",
  projectId: "ai-compliance-agent-4a247",
  storageBucket: "ai-compliance-agent-4a247.appspot.com",
  messagingSenderId: "325780725385",
  appId: "1:325780725385:web:f2a0faa83c4d3097bdb058",
  measurementId: "G-2WFNRKH8X3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Main App Component ---
const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
        <div className="loading-screen">
            <AppStyles />
            <Loader className="spinner" />
        </div>
    );
  }

  return (
      <>
        <AppStyles />
        {!user ? <AuthScreen /> : <Dashboard user={user} />}
      </>
  );
};

// --- Authentication Components ---
// ... (AuthScreen, AuthFormContainer, LoginForm, SignUpForm components are unchanged)

const AuthScreen = () => {
    const [authScreen, setAuthScreen] = useState('login');
    return (
        <div className="auth-container">
            <AnimatePresence mode="wait">
                {authScreen === 'login' ? (
                    <LoginForm key="login" setAuthScreen={setAuthScreen} />
                ) : (
                    <SignUpForm key="signup" setAuthScreen={setAuthScreen} />
                )}
            </AnimatePresence>
        </div>
    )
}

const AuthFormContainer = ({ title, children, motionKey }) => (
    <motion.div
        key={motionKey}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        className="auth-form-container"
    >
        <h1 className="auth-title">AI Compliance Assistant</h1>
        <p className="auth-subtitle">{title}</p>
        {children}
    </motion.div>
);

const LoginForm = ({ setAuthScreen }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError('Failed to log in. Please check your credentials.');
            console.error(err);
        }
    };

    return (
        <AuthFormContainer title="Welcome back. Please log in." motionKey="login-form">
            <form className="auth-form" onSubmit={handleLogin}>
                {error && <p className="auth-error">{error}</p>}
                <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <div className="password-wrapper">
                        <input type={showPassword ? "text" : "password"} id="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="password-toggle-btn">
                            {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                    </div>
                </div>
                <button type="submit" className="btn btn-primary">
                    <LogIn />
                    <span>Log In</span>
                </button>
            </form>
            <p className="auth-footer-text">
                Don't have an account?
                <button onClick={() => setAuthScreen('signup')} className="btn-link">Sign Up</button>
            </p>
        </AuthFormContainer>
    );
};

const SignUpForm = ({ setAuthScreen }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSignUp = async (e) => {
        e.preventDefault();
        setError('');
        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        try {
            await createUserWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError('Failed to create an account. The email may already be in use.');
            console.error(err);
        }
    };

    return (
    <AuthFormContainer title="Create your new account." motionKey="signup-form">
        <form className="auth-form" onSubmit={handleSignUp}>
            {error && <p className="auth-error">{error}</p>}
            <div className="form-group">
                <label htmlFor="signup-email">Email Address</label>
                <input type="email" id="signup-email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
                <label htmlFor="signup-password">Password</label>
                <input type="password" id="signup-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">
                <UserPlus />
                <span>Sign Up</span>
            </button>
        </form>
        <p className="auth-footer-text">
            Already have an account?
            <button onClick={() => setAuthScreen('login')} className="btn-link">Log In</button>
        </p>
    </AuthFormContainer>
    );
};


// --- Dashboard Components ---
const Dashboard = ({ user }) => {
    const [invoices, setInvoices] = useState([]);
    const [isUploadModalOpen, setUploadModalOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState(null); // State for the invoice being edited

    useEffect(() => {
        if (user) {
            const invoicesRef = collection(db, "users", user.uid, "invoices");
            const q = query(invoicesRef);
            const unsubscribe = onSnapshot(q, (querySnapshot) => {
                const invoicesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setInvoices(invoicesData);
            });
            return () => unsubscribe();
        }
    }, [user]);

    const handleFileUpload = async (files) => {
        for (const file of files) {
            const formData = new FormData();
            formData.append('invoice_file', file);
            
            const newInvoiceRef = await addDoc(collection(db, "users", user.uid, "invoices"), {
                name: file.name,
                status: 'Processing',
                createdAt: new Date(),
            });

            try {
                const response = await fetch(`${API_BASE_URL}/api/upload-invoice/`, {
    method: 'POST',
    body: formData,
    headers: {
        Accept: 'application/json'
    },
    mode: 'cors', // explicitly enable cross-origin
});

                if (!response.ok) throw new Error('Network response was not ok');
                
                const result = await response.json();
                
                await updateDoc(doc(db, "users", user.uid, "invoices", newInvoiceRef.id), {
                    status: result.status,
                    ...result.data,
                    error: result.error || null
                });

            } catch (error) {
                console.error('Upload failed:', error);
                await updateDoc(doc(db, "users", user.uid, "invoices", newInvoiceRef.id), {
                    status: 'Error',
                    error: 'Upload and processing failed.'
                });
            }
        }
    };
    
    const handleLogout = async () => {
        await signOut(auth);
    };

    const handleExportCSV = () => {
        const headers = ["Invoice #", "Date", "GSTIN", "Total Amount", "GST Amount", "File Name"];
        const completedInvoices = invoices.filter(inv => inv.status === 'Completed');
        const rows = completedInvoices.map(inv => [
            `"${inv.invoiceNumber || 'N/A'}"`, `"${inv.date || 'N/A'}"`, `"${inv.gstin || 'N/A'}"`,
            `"${inv.totalAmount || 'N/A'}"`, `"${inv.gstAmount || 'N/A'}"`, `"${inv.name || 'N/A'}"`,
        ]);
        const csvContent = [ headers.join(','), ...rows.map(row => row.join(',')) ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        const now = new Date();
        const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const time = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}`;
        const timestamp = `${date}_${time}`;
        link.setAttribute("download", `gst_report_${timestamp}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDeleteInvoice = async (id) => {
       await deleteDoc(doc(db, "users", user.uid, "invoices", id));
    };

    const handleUpdateInvoice = async (id, updatedData) => {
        const invoiceRef = doc(db, "users", user.uid, "invoices", id);
        await updateDoc(invoiceRef, {
            ...updatedData,
            status: 'Completed', // Mark as completed after manual edit
            error: null
        });
        setEditingInvoice(null); // Close the modal
    };

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <h1>Dashboard</h1>
                <div className="header-actions">
                     <button className="btn-export" onClick={handleExportCSV}>Export CSV</button>
                    <button className="btn btn-primary" onClick={() => setUploadModalOpen(true)}>
                        <FileUp />
                        <span>Upload Invoices</span>
                    </button>
                    <button className="btn btn-secondary" onClick={handleLogout}>
                        <LogOut />
                        <span>Log Out</span>
                    </button>
                </div>
            </header>
            
            <AnalyticsSummary invoices={invoices} />

            <main className="dashboard-main">
                <InvoiceTable invoices={invoices} onDelete={handleDeleteInvoice} onEdit={setEditingInvoice} />
            </main>
            <AnimatePresence>
                {isUploadModalOpen && <UploadModal onClose={() => setUploadModalOpen(false)} onUpload={handleFileUpload} />}
                {editingInvoice && <EditInvoiceModal invoice={editingInvoice} onClose={() => setEditingInvoice(null)} onSave={handleUpdateInvoice} />}
            </AnimatePresence>
        </div>
    );
};

const AnalyticsSummary = ({ invoices }) => {
    const stats = useMemo(() => {
        const completed = invoices.filter(inv => inv.status === 'Completed');
        
        const totalPurchases = completed.reduce((sum, inv) => sum + (parseFloat(inv.totalAmount) || 0), 0);
        const totalITC = completed.reduce((sum, inv) => sum + (parseFloat(inv.gstAmount) || 0), 0);
        const invoicesProcessed = completed.length;

        return { totalPurchases, totalITC, invoicesProcessed };
    }, [invoices]);

    return (
        <div className="analytics-summary">
            <div className="stat-card">
                <h3 className="stat-title">Total Purchases</h3>
                <p className="stat-value">₹{stats.totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="stat-card">
                <h3 className="stat-title">Input Tax Credit (ITC) Available</h3>
                <p className="stat-value">₹{stats.totalITC.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
            <div className="stat-card">
                <h3 className="stat-title">Invoices Processed</h3>
                <p className="stat-value">{stats.invoicesProcessed}</p>
            </div>
        </div>
    );
};


const InvoiceTable = ({ invoices, onDelete, onEdit }) => (
    <div className="table-wrapper">
        <table className="invoice-table">
            <thead>
                <tr>
                    <th>File Name</th>
                    <th>Status</th>
                    <th>Invoice #</th>
                    <th>Date</th>
                    <th>GSTIN</th>
                    <th>Total Amount</th>
                    <th>GST Amount</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                <AnimatePresence>
                    {invoices.map(invoice => (
                        <motion.tr key={invoice.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }}>
                            <td>{invoice.name}</td>
                            <td><StatusPill status={invoice.status} error={invoice.error} /></td>
                            <td>{invoice.invoiceNumber || 'N/A'}</td>
                            <td>{invoice.date || 'N/A'}</td>
                            <td>{invoice.gstin || 'N/A'}</td>
                            <td>{invoice.totalAmount || 'N/A'}</td>
                            <td>{invoice.gstAmount || 'N/A'}</td>
                            <td>
                                <div className="action-buttons">
                                    <button onClick={() => onEdit(invoice)} title="Edit">
                                        <Pencil />
                                    </button>
                                    <button onClick={() => onDelete(invoice.id)} title="Delete">
                                        <Trash2 />
                                    </button>
                                </div>
                            </td>
                        </motion.tr>
                    ))}
                </AnimatePresence>
            </tbody>
        </table>
    </div>
);

const StatusPill = ({ status, error }) => {
    const getStatusClass = () => {
        switch (status) {
            case 'Completed': return 'status-completed';
            case 'Processing': return 'status-processing';
            case 'Error': return 'status-error';
            default: return 'status-default';
        }
    };
    return (
        <div className={`status-pill ${getStatusClass()}`} title={status === 'Error' ? error : status}>
            {status === 'Completed' && <CheckCircle />}
            {status === 'Processing' && <Loader className="spinner" />}
            {status === 'Error' && <XCircle />}
            <span>{status}</span>
        </div>
    );
};

const Modal = ({ children, onClose, title }) => (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
        <motion.div className="modal-content" initial={{ scale: 0.9, y: -20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: -20 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
                <h2>{title}</h2>
                <button onClick={onClose} className="modal-close-btn"><XCircle /></button>
            </div>
            <div className="modal-body">{children}</div>
        </motion.div>
    </motion.div>
);

const UploadModal = ({ onClose, onUpload }) => {
    const [files, setFiles] = useState([]);
    const handleFileChange = (e) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };
    const handleSubmit = () => {
        onUpload(files);
        onClose();
    };
    return (
        <Modal onClose={onClose} title="Upload Invoices">
            <div className="upload-area">
                <FileUp size={48} />
                <p>Drag & drop files here, or click to select files</p>
                <input type="file" multiple onChange={handleFileChange} />
                {files.length > 0 && (
                    <div className="file-list">
                        <h4>Selected files:</h4>
                        <ul>
                            {files.map(file => <li key={file.name}>{file.name}</li>)}
                        </ul>
                    </div>
                )}
            </div>
            <div className="modal-footer">
                <button onClick={onClose} className="btn btn-secondary">Cancel</button>
                <button onClick={handleSubmit} className="btn btn-primary" disabled={files.length === 0}>
                    Upload {files.length > 0 ? files.length : ''} file(s)
                </button>
            </div>
        </Modal>
    );
};

const EditInvoiceModal = ({ invoice, onClose, onSave }) => {
    const [formData, setFormData] = useState({
        invoiceNumber: invoice.invoiceNumber || '',
        date: invoice.date || '',
        gstin: invoice.gstin || '',
        totalAmount: invoice.totalAmount || '',
        gstAmount: invoice.gstAmount || '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleSubmit = () => {
        onSave(invoice.id, formData);
    };

    return (
        <Modal onClose={onClose} title={`Edit Invoice: ${invoice.name}`}>
            <form className="edit-form">
                <div className="form-grid">
                    <div className="form-group">
                        <label>Invoice Number</label>
                        <input type="text" name="invoiceNumber" value={formData.invoiceNumber} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>Date</label>
                        <input type="date" name="date" value={formData.date} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>GSTIN</label>
                        <input type="text" name="gstin" value={formData.gstin} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>Total Amount</label>
                        <input type="number" step="0.01" name="totalAmount" value={formData.totalAmount} onChange={handleChange} />
                    </div>
                     <div className="form-group">
                        <label>GST Amount</label>
                        <input type="number" step="0.01" name="gstAmount" value={formData.gstAmount} onChange={handleChange} />
                    </div>
                </div>
            </form>
            <div className="modal-footer">
                <button onClick={onClose} className="btn btn-secondary">Cancel</button>
                <button onClick={handleSubmit} className="btn btn-primary">Save Changes</button>
            </div>
        </Modal>
    );
};

export default App;

