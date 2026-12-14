import React, { useState, useEffect } from 'react';
import { X, Plus, Settings, ShieldCheck, Pencil, Check, AlertCircle } from 'lucide-react';

const MASTER_CATEGORIES = [
  {
    key: 'peruntukan',
    title: 'Peruntukan (Cabang / Divisi)',
    desc: 'Cabang atau divisi yang memakai barang (misal: G22, G23, Dapur, Operasional).'
  },
  {
    key: 'akun',
    title: 'Sumber Dana / Rekening Bayar',
    desc: 'Rekening bank atau kartu kredit untuk pembayaran (misal: DBS ****4648, BCA Operasional).'
  },
  {
    key: 'platform',
    title: 'Tempat Pembelian / Platform',
    desc: 'Platform toko pembelian (misal: Tokopedia, Shopee, Toko Offline).'
  },
  {
    key: 'metode',
    title: 'Metode Pembayaran',
    desc: 'Cara pembayaran yang digunakan (misal: Transfer Bank, Kartu Kredit, QRIS).'
  }
];

export default function MasterDataModal({ isOpen, onClose, master, onSaveMaster }) {
  const [data, setData] = useState(master || {});
  const [inputs, setInputs] = useState({});
  const [editing, setEditing] = useState(null); // { key, index, value }
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setData(master || {});
    if (isOpen) {
      setEditing(null);
      setSaveError('');
    }
  }, [master, isOpen]);

  if (!isOpen) return null;

  const persistUpdate = async (updated, prevData) => {
    setData(updated);
    setSaveError('');
    setSaving(true);
    try {
      await onSaveMaster(updated);
    } catch (err) {
      setData(prevData);
      setSaveError(err?.message || 'Gagal menyimpan ke server');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (key) => {
    const val = (inputs[key] || '').trim();
    if (!val) return;
    const currentList = data[key] || [];
    if (currentList.some(item => item.toLowerCase() === val.toLowerCase())) {
      alert('Isian tersebut sudah ada!');
      return;
    }
    const prevData = data;
    const updated = { ...data, [key]: [...currentList, val] };
    setInputs(prev => ({ ...prev, [key]: '' }));
    await persistUpdate(updated, prevData);
  };

  const handleStartEdit = (key, index, currentVal) => {
    setEditing({ key, index, value: currentVal });
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const { key, index, value } = editing;
    const trimmed = value.trim();
    if (!trimmed) {
      alert('Isian tidak boleh kosong!');
      return;
    }
    const currentList = data[key] || [];
    if (currentList.some((item, i) => i !== index && item.toLowerCase() === trimmed.toLowerCase())) {
      alert('Isian tersebut sudah ada!');
      return;
    }
    if (currentList[index] === trimmed) {
      setEditing(null);
      return;
    }
    const prevData = data;
    const updatedList = currentList.map((item, i) => (i === index ? trimmed : item));
    const updated = { ...data, [key]: updatedList };
    setEditing(null);
    await persistUpdate(updated, prevData);
  };

  const handleRemove = async (key, index) => {
    const currentList = data[key] || [];
    const prevData = data;
    const updatedList = currentList.filter((_, i) => i !== index);
    const updated = { ...data, [key]: updatedList };
    if (editing && editing.key === key && editing.index === index) {
      setEditing(null);
    }
    await persistUpdate(updated, prevData);
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col my-auto border border-slate-200">
        
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Kelola Data Master</h2>
              <p className="text-xs text-slate-500">Atur peruntukan cabang, rekening sumber dana, dan platform belanja.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {MASTER_CATEGORIES.map(cat => {
            const list = data[cat.key] || [];
            return (
              <div key={cat.key} className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                <div className="mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">{cat.title}</h3>
                  <p className="text-[11px] text-slate-500">{cat.desc}</p>
                </div>

                {/* Chips Item */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {list.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">Belum ada data</span>
                  ) : (
                    list.map((item, idx) => {
                      const isEditing = editing && editing.key === cat.key && editing.index === idx;
                      if (isEditing) {
                        return (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 bg-white border border-teal-500 text-slate-700 text-xs px-2 py-0.5 rounded-lg font-medium shadow-2xs ring-2 ring-teal-500/20"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editing.value}
                              onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveEdit();
                                } else if (e.key === 'Escape') {
                                  setEditing(null);
                                }
                              }}
                              className="text-xs text-slate-800 bg-transparent focus:outline-none w-32 sm:w-40"
                            />
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="text-teal-600 hover:text-teal-800 p-0.5 rounded transition"
                              title="Simpan perubahan"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
                              className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition"
                              title="Batal edit"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      }
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 text-xs px-2.5 py-1 rounded-lg font-medium shadow-2xs"
                        >
                          <span
                            onDoubleClick={() => handleStartEdit(cat.key, idx, item)}
                            title="Klik ikon pensil untuk edit"
                          >
                            {item}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(cat.key, idx, item)}
                            className="text-slate-400 hover:text-teal-700 p-0.5 rounded transition"
                            title={`Edit ${item}`}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(cat.key, idx)}
                            className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition"
                            title={`Hapus ${item}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>

                {/* Form Tambah */}
                <form
                  onSubmit={(e) => { e.preventDefault(); handleAdd(cat.key); }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder={`Tambah ${cat.title.toLowerCase()}...`}
                    value={inputs[cat.key] || ''}
                    onChange={(e) => setInputs({ ...inputs, [cat.key]: e.target.value })}
                    className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah
                  </button>
                </form>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex items-center justify-between gap-3">
          {saveError ? (
            <span className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {saveError}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              {saving ? 'Menyimpan ke database...' : 'Tersimpan otomatis ke database'}
            </span>
          )}
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition cursor-pointer"
          >
            Selesai
          </button>
        </div>

      </div>
    </div>
  );
}
