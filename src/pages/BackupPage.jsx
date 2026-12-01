import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Database, Download, Upload, RefreshCw, CheckCircle2, ShieldAlert, HardDrive, Trash2, Clock, FileCheck 
} from 'lucide-react';

export default function BackupPage() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  // Fetch Backups List
  const fetchBackups = () => {
    setLoading(true);
    setErrorMsg('');

    API.get('/backup/list')
      .then(res => {
        if (res.data && res.data.success) {
          setBackups(res.data.data || []);
        } else if (Array.isArray(res.data)) {
          setBackups(res.data);
        }
      })
      .catch(err => {
        console.error('Error fetching backups:', err);
        setBackups([]);
        setErrorMsg('Failed to load backup files from server storage.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  // 1. Generate New Backup File in Server Folder
  const handleGenerateBackup = () => {
    setActionLoading(true);
    setErrorMsg('');

    API.post('/backup/generate')
      .then(res => {
        setActionLoading(false);
        setSuccessMsg(res.data?.message || 'New database backup snapshot created successfully!');
        fetchBackups();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setActionLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to generate backup.');
      });
  };

  // 2. Direct Download File
  const handleDownloadFile = (filename) => {
    window.open(`http://127.0.0.1:8000/api/backup/download/${filename}`, '_blank');
  };

  // 3. Restore from Server Folder Backup File
  const handleRestoreServerFile = (filename) => {
    if (window.confirm(`Are you sure you want to restore the system to "${filename}"? Current data will be replaced.`)) {
      setActionLoading(true);
      setErrorMsg('');

      API.post('/backup/restore', { filename })
        .then(res => {
          setActionLoading(false);
          setSuccessMsg(res.data?.message || 'Database restored successfully!');
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => {
          setActionLoading(false);
          setErrorMsg(err.response?.data?.message || 'Failed to restore database.');
        });
    }
  };

  // 4. Restore from Uploaded Local File
  const handleUploadRestore = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Please select a .sqlite or .json file to restore.');
      return;
    }

    if (window.confirm('Are you sure you want to upload and restore this backup file? Existing data will be overwritten.')) {
      setActionLoading(true);
      setErrorMsg('');

      const formData = new FormData();
      formData.append('backup_file', selectedFile);

      API.post('/backup/restore', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
        .then(res => {
          setActionLoading(false);
          setSuccessMsg(res.data?.message || 'File uploaded and database restored successfully!');
          fetchBackups();
          setSelectedFile(null);
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => {
          setActionLoading(false);
          setErrorMsg(err.response?.data?.message || 'Failed to restore database from file.');
        });
    }
  };

  // 5. Delete Backup File
  const handleDeleteBackup = (filename) => {
    if (window.confirm(`Delete backup file "${filename}" permanently?`)) {
      API.delete(`/backup/file/${filename}`)
        .then(() => {
          setSuccessMsg('Backup file deleted successfully.');
          fetchBackups();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to delete file.'));
    }
  };

  return (
    <div className="space-y-6 pb-8 max-w-5xl font-sans">
      
      {/* Alert Banners */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <ShieldAlert size={16} /> {errorMsg}
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <Database size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Database Backup & Automated Recovery
            </h2>
            <p className="text-[11px] text-slate-400">
              Automated periodic snapshots stored in server folder & 1-click restore engine
            </p>
          </div>
        </div>

        <button 
          onClick={fetchBackups}
          className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
          title="Refresh Backups List">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Create Manual Backup Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="bg-emerald-50 text-emerald-600 dark:bg-slate-700 dark:text-emerald-400 p-3 rounded-xl inline-block mb-3">
              <Download size={24} />
            </div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Create Instant Backup
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Generates a complete SQLite/JSON snapshot of products, sales, purchases, customers khata, and expenses directly into server storage folder.
            </p>
          </div>

          <button 
            onClick={handleGenerateBackup}
            disabled={actionLoading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50">
            <Download size={16} /> {actionLoading ? 'Creating Backup...' : 'Generate Backup Snapshot'}
          </button>
        </div>

        {/* Upload & Restore Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="bg-blue-50 text-blue-600 dark:bg-slate-700 dark:text-blue-400 p-3 rounded-xl inline-block mb-3">
              <Upload size={24} />
            </div>
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Upload & Restore File
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Upload a previously downloaded `.sqlite` or `.json` file from your local computer to restore database records.
            </p>
          </div>

          <form onSubmit={handleUploadRestore} className="space-y-3">
            <input 
              type="file" 
              accept=".sqlite,.db,.json"
              onChange={e => setSelectedFile(e.target.files[0])}
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-100 dark:file:bg-slate-700 file:text-slate-700 dark:file:text-slate-300 hover:file:bg-slate-200 cursor-pointer" 
            />
            <button 
              type="submit" 
              disabled={actionLoading || !selectedFile}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50">
              <Upload size={16} /> Restore Uploaded File
            </button>
          </form>
        </div>

      </div>

      {/* Stored Server Folder Backups Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <HardDrive size={16} className="text-emerald-600" /> Auto & Stored Backups Folder (`storage/app/backups`)
          </h3>
          <span className="text-[10px] bg-emerald-50 dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-lg">
            Auto Backup: Active (Every 6 hrs)
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Backup File Name</th>
              <th className="p-3.5">File Size</th>
              <th className="p-3.5">Date & Time Created</th>
              <th className="p-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {backups.length === 0 ? (
              <tr>
                <td colSpan="4" className="text-center py-16 text-slate-400">
                  <Clock size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No stored backup files found in folder</p>
                  <p className="text-[10px] mt-1">Click "Generate Backup Snapshot" to create the first backup entry.</p>
                </td>
              </tr>
            ) : (
              backups.map((bk, idx) => (
                <tr key={bk.name || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                  <td className="p-3.5 font-bold font-mono text-emerald-600 flex items-center gap-2">
                    <FileCheck size={15} className="text-slate-400" /> {bk.name}
                  </td>
                  <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 font-mono text-[11px]">{bk.size}</td>
                  <td className="p-3.5 text-slate-500 font-mono text-[11px]">{bk.created_at}</td>
                  <td className="p-3.5 text-center space-x-2">
                    <button 
                      onClick={() => handleDownloadFile(bk.name)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-bold transition cursor-pointer">
                      Download
                    </button>
                    <button 
                      onClick={() => handleRestoreServerFile(bk.name)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white dark:bg-slate-700 dark:text-emerald-400 rounded-lg text-[10px] font-bold transition cursor-pointer">
                      Restore
                    </button>
                    <button 
                      onClick={() => handleDeleteBackup(bk.name)}
                      className="p-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition cursor-pointer inline-block align-middle">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}