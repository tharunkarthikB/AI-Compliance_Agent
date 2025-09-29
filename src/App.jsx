import React, { useState, useEffect, useMemo } from 'react';
import './App.css'; // All styles are now imported from this file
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
            <Loader className="spinner" />
        </div>
    );
  }

  return (
      <>
        {!user ? <AuthScreen /> : <Dashboard user={user} />}
      </>
  );
};

// --- Authentication Components ---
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
    const [editingInvoice, setEditingInvoice] = useState(null);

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
                const response = await fetch('https://ai-compliance-agent-backend.onrender.com/api/upload-invoice/', {
                    method: 'POST',
                    body: formData,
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
            `"${inv.invoiceNumber || 'N/A'}"`,
            `"${inv.date || 'N/A'}"`,
            `"${inv.gstin || 'N/A'}"`,
            `"${inv.totalAmount || 'N/A'}"`,
            `"${inv.gstAmount || 'N/A'}"`,
            `"${inv.name || 'N/A'}"`,
        ]);
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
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
            status: 'Completed',
            error: null
        });
        setEditingInvoice(null);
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

