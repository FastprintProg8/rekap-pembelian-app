import React, { useRef, useState } from 'react';
import { X, Printer, Download, Calendar, DollarSign, CheckCircle2, Clock, Image as ImageIcon, FileCheck, Loader2 } from 'lucide-react';
import { formatRupiah, formatTanggal, resolveImageUrl } from '../utils/formatters';

export default function LaporanPdfModal({
  isOpen,
  onClose,
  items = [],
  filterInfo = {}
}) {
  const printAreaRef = useRef(null);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  // Urutkan transaksi: belum lunas di atas, lalu tanggal
  const sortedItems = [...items].sort((a, b) => {
    const getPriority = (st) => (st === 'belum' ? 1 : st === 'diproses' ? 2 : 3);
    const prioA = getPriority(a.status || 'belum');
    const prioB = getPriority(b.status || 'belum');
    if (prioA !== prioB) return prioA - prioB;
    const tA = a.tanggal || '';
    const tB = b.tanggal || '';
    if (tA !== tB) return tB.localeCompare(tA);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  // Hitung total keseluruhan
  let grandTotal = 0;
  let totalBelumLunas = 0;
  let totalLunas = 0;

  // Pengelompokan Rentang 7 Hari yang Jelas (Senin - Minggu atau Tanggal Nyata)
  // Menghitung rentang tanggal presisi: Tgl Mulai s/d Tgl Selesai
  const getWeekRange = (dateStr) => {
    if (!dateStr) return { key: '9999-99-99', label: 'Tanggal Tidak Tertera', start: 0 };
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return { key: '9999-99-99', label: 'Tanggal Tidak Tertera', start: 0 };
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isNaN(d.getTime())) return { key: '9999-99-99', label: 'Tanggal Tidak Tertera', start: 0 };

      // Cari hari Senin di minggu tersebut (Day 0 = Minggu, 1 = Senin, ...)
      const dayOfWeek = d.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(d);
      monday.setDate(d.getDate() + diffToMonday);

      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      const opt = { day: 'numeric', month: 'short' };
      const optWithYear = { day: 'numeric', month: 'short', year: 'numeric' };

      const formatSameYear = monday.getFullYear() === sunday.getFullYear();
      const mondayStr = monday.toLocaleDateString('id-ID', formatSameYear ? opt : optWithYear);
      const sundayStr = sunday.toLocaleDateString('id-ID', optWithYear);

      const key = monday.toISOString().split('T')[0];
      const label = `${mondayStr} - ${sundayStr}`;
      return { key, label, start: monday.getTime() };
    } catch {
      return { key: '9999-99-99', label: 'Tanggal Tidak Tertera', start: 0 };
    }
  };

  const weeklySummary = {};

  sortedItems.forEach(item => {
    const amt = Number(item.totalNota ?? item.totalHitungan ?? 0);
    grandTotal += amt;
    const isLunas = item.status === 'dibayar';
    if (isLunas) {
      totalLunas += amt;
    } else {
      totalBelumLunas += amt;
    }

    const weekInfo = getWeekRange(item.tanggal);
    if (!weeklySummary[weekInfo.key]) {
      weeklySummary[weekInfo.key] = {
        key: weekInfo.key,
        label: weekInfo.label,
        start: weekInfo.start,
        total: 0,
        harusDibayar: 0, // Belum lunas / pending
        sudahDibayar: 0,
        count: 0
      };
    }
    weeklySummary[weekInfo.key].total += amt;
    weeklySummary[weekInfo.key].count += 1;
    if (isLunas) {
      weeklySummary[weekInfo.key].sudahDibayar += amt;
    } else {
      weeklySummary[weekInfo.key].harusDibayar += amt;
    }
  });

  // Urutkan minggu dari yang paling baru / terkini ke minggu lampau
  const weeklyList = Object.values(weeklySummary).sort((a, b) => b.start - a.start);

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current || isGenerating) return;

    try {
      setIsGenerating(true);

      // Generate timestamp unik: YYYYMMDD-HHmmss
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const year = now.getFullYear();
      const month = pad(now.getMonth() + 1);
      const day = pad(now.getDate());
      const hours = pad(now.getHours());
      const minutes = pad(now.getMinutes());
      const seconds = pad(now.getSeconds());
      const timestamp = `${year}${month}${day}-${hours}${minutes}${seconds}`;
      const filename = `laporan-rekap-g23-${timestamp}.pdf`;

      const element = printAreaRef.current;

      const opt = {
        margin: [8, 8, 10, 8], // mm [top, left, bottom, right]
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          scrollY: 0,
          scrollX: 0,
          backgroundColor: '#ffffff',
          onclone: (clonedDoc) => {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const hasUnsupportedColor = (val) => val && /(?:oklch|oklab|lab|lch)\(/.test(val);
            const convertColor = (val) => {
              if (!hasUnsupportedColor(val)) return val;
              return val.replace(/(?:oklch|oklab|lab|lch)\([^)]+\)/g, (match) => {
                ctx.clearRect(0, 0, 1, 1);
                ctx.fillStyle = '#000000';
                ctx.fillStyle = match;
                ctx.fillRect(0, 0, 1, 1);
                const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
                return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
              });
            };

            // Bersihkan aturan oklch/oklab secara rekursif di stylesheet (termasuk @layer / @media / CSS variables)
            const processRules = (rules) => {
              if (!rules) return;
              Array.from(rules).forEach((rule) => {
                if (rule.cssRules) processRules(rule.cssRules);
                if (rule.style) {
                  for (let i = 0; i < rule.style.length; i++) {
                    const prop = rule.style[i];
                    const val = rule.style.getPropertyValue(prop);
                    if (hasUnsupportedColor(val)) {
                      rule.style.setProperty(prop, convertColor(val), rule.style.getPropertyPriority(prop));
                    }
                  }
                }
              });
            };

            Array.from(clonedDoc.styleSheets || []).forEach((sheet) => {
              try {
                processRules(sheet.cssRules || sheet.rules);
              } catch (e) {}
            });

            clonedDoc.documentElement.style.setProperty('background-color', '#ffffff', 'important');
            clonedDoc.body?.style.setProperty('background-color', '#ffffff', 'important');

            const elements = clonedDoc.querySelectorAll('*');
            elements.forEach((el) => {
              const cs = clonedDoc.defaultView.getComputedStyle(el);
              for (let i = 0; i < cs.length; i++) {
                const prop = cs[i];
                const val = cs.getPropertyValue(prop);
                if (hasUnsupportedColor(val)) {
                  el.style.setProperty(prop, convertColor(val), 'important');
                }
              }
            });
          }
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        },
        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy']
        }
      };

      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error('Gagal men-generate PDF:', error);
      alert('Terjadi kesalahan saat membuat file PDF: ' + (error?.message || error));
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      {/* CSS khusus cetak A4 dan Pengulangan Header Tabel */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 10mm 12mm 10mm;
          }
          /* Sembunyikan semua elemen di luar area modal */
          body > *:not(#root) {
            display: none !important;
          }
          /* Hanya tampilkan modal dan hilangkan backdrop */
          .fixed {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
          }
          .shadow-2xl, .border {
            box-shadow: none !important;
            border: none !important;
          }
          /* Sembunyikan elemen utama web app */
          header, main, [role="dialog"] ~ * {
            display: none !important;
          }
          body {
            background-color: #fff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          thead {
            display: table-header-group !important;
          }
          tfoot {
            display: table-footer-group !important;
          }
          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .avoid-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .page-break-before {
            page-break-before: always !important;
            break-before: page !important;
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden print:max-h-none print:shadow-none print:border-none print:w-full print:rounded-none print:overflow-visible">
        
        {/* Header Modal (Hidden saat print) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-100 text-teal-800 rounded-xl">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">Cetak & Ekspor Laporan PDF</h2>
              <p className="text-xs text-slate-500">Laporan terperinci termasuk rekapitulasi yang harus dibayar per minggu</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              title="Download file PDF langsung ke HP/Komputer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Membuat PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
            <button
              onClick={handlePrint}
              disabled={isGenerating}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer border border-slate-300"
              title="Buka dialog print browser untuk cetak ke mesin printer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak (Ctrl+P)</span>
            </button>
            <button
              onClick={onClose}
              disabled={isGenerating}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div ref={printAreaRef} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 print:p-0 print:overflow-visible text-slate-800">
          
          {/* Kop Dokumen */}
          <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">SISTEM REKAP KOST G23</h1>
              <p className="text-xs text-slate-600 font-medium">Laporan Rekapitulasi Pembelian & Pengeluaran Upah/Gaji</p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-800">Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              {filterInfo.startDate && filterInfo.endDate ? (
                <p>Periode: <b>{formatTanggal(filterInfo.startDate)} s/d {formatTanggal(filterInfo.endDate)}</b></p>
              ) : filterInfo.startDate ? (
                <p>Tanggal: <b>{formatTanggal(filterInfo.startDate)}</b></p>
              ) : filterInfo.endDate ? (
                <p>Sampai: <b>{formatTanggal(filterInfo.endDate)}</b></p>
              ) : filterInfo.bulan ? (
                <p>Periode: <b>{filterInfo.bulan}</b></p>
              ) : null}
              {filterInfo.peruntukan && <p>Peruntukan: <b>{filterInfo.peruntukan}</b></p>}
              {filterInfo.kategori && <p>Tipe: <b>{filterInfo.kategori === 'gaji' ? 'Gaji Karyawan' : 'Pembelian Barang'}</b></p>}
            </div>
          </div>

          {/* KOTAK RINGKASAN: TOTAL KESELURUHAN PERIODE */}
          <div className="avoid-break mb-6 flex justify-end">
            <div className="w-full sm:w-72 bg-slate-100 border border-slate-200 p-3.5 rounded-xl">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Total Keseluruhan Periode
              </span>
              <span className="text-xl font-black text-slate-900 block">
                {formatRupiah(grandTotal)}
              </span>
              <span className="text-[10px] text-slate-600">{sortedItems.length} transaksi tercatat</span>
            </div>
          </div>

          {/* TABEL RINCIAN TRANSAKSI */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">
              Rincian Lengkap Transaksi
            </h3>
            
            <table className="w-full text-left text-xs border-collapse border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2 px-2.5 border-r border-slate-200">Tgl</th>
                  <th className="py-2 px-2.5 border-r border-slate-200">Toko / Penerima</th>
                  <th className="py-2 px-2.5 border-r border-slate-200">Peruntukan</th>
                  <th className="py-2 px-2.5 border-r border-slate-200">Rincian Barang / Upah</th>
                  <th className="py-2 px-2.5 text-right border-r border-slate-200">Total Nota</th>
                  <th className="py-2 px-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedItems.map((item, idx) => {
                  const isPending = item.status !== 'dibayar';
                  const total = Number(item.totalNota ?? item.totalHitungan ?? 0);
                  const itemsStr = (item.items || []).map(it => `${it.nama} (${it.qty} ${it.satuan || ''})`).join(', ');

                  return (
                    <tr key={item.id || idx} className={isPending ? 'bg-amber-50/20' : ''}>
                      <td className="py-2 px-2.5 whitespace-nowrap border-r border-slate-200 font-medium">
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td className="py-2 px-2.5 border-r border-slate-200">
                        <span className="font-semibold text-slate-900 block">{item.toko || '-'}</span>
                        <span className="text-[10px] text-slate-500">
                          {item.kategori === 'gaji' ? '[Gaji/Upah]' : '[Barang]'} {item.platform ? `• ${item.platform}` : ''}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 border-r border-slate-200 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                          {item.peruntukan || '-'}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 border-r border-slate-200">
                        <div className="text-[11px] text-slate-800 line-clamp-2">
                          {itemsStr || '-'}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right border-r border-slate-200 font-bold whitespace-nowrap">
                        {formatRupiah(total)}
                      </td>
                      <td className="py-2 px-2.5 text-center whitespace-nowrap">
                        {item.status === 'dibayar' ? (
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Lunas
                          </span>
                        ) : item.status === 'diproses' ? (
                          <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                            Diproses
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300">
                <tr>
                  <td colSpan={4} className="py-2.5 px-3 text-right uppercase text-[11px]">
                    Total Keseluruhan:
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-teal-800 font-black text-xs whitespace-nowrap">
                    {formatRupiah(grandTotal)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* SECTION LAMPIRAN BUKTI TRANSAKSI & NOTA */}
          {(() => {
            const itemsWithImages = sortedItems.filter(it => it.fotoNota || it.buktiBayar);
            if (itemsWithImages.length === 0) return null;

            return (
              <div className="page-break-before pt-6 border-t border-slate-300">
                <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-slate-900">
                  <div>
                    <h2 className="text-base font-black text-slate-900 tracking-tight uppercase">
                      Lampiran Bukti Transaksi & Nota
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      Dokumentasi foto nota fisik dan bukti transfer pelunasan ({itemsWithImages.length} transaksi berlampiran)
                    </p>
                  </div>
                  <div className="text-right text-[10px] text-slate-500 font-semibold">
                    Lampiran Laporan Kost G23
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {itemsWithImages.map((item, idx) => {
                    const total = Number(item.totalNota ?? item.totalHitungan ?? 0);
                    return (
                      <div
                        key={item.id || idx}
                        className="avoid-break bg-slate-50/50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between"
                      >
                        {/* Info Ringkas Transaksi */}
                        <div className="border-b border-slate-200 pb-2 mb-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-slate-900 line-clamp-1">
                              [{formatTanggal(item.tanggal)}] {item.toko || 'Transaksi'}
                            </span>
                            <span className="text-xs font-black text-teal-800 shrink-0">
                              {formatRupiah(total)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5">
                            <span>
                              Peruntukan: <b className="text-slate-700">{item.peruntukan || '-'}</b>
                              {item.platform ? ` • ${item.platform}` : ''}
                            </span>
                            <span className={`font-bold px-1.5 py-0.2 rounded ${
                              item.status === 'dibayar' ? 'bg-emerald-100 text-emerald-800' :
                              item.status === 'diproses' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {item.status === 'dibayar' ? 'Lunas' : item.status === 'diproses' ? 'Diproses' : 'Pending'}
                            </span>
                          </div>
                        </div>

                        {/* Foto Nota & Bukti Bayar */}
                        <div className={`grid ${item.fotoNota && item.buktiBayar ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
                          {item.fotoNota && (
                            <div className="flex flex-col items-center">
                              <span className="text-[10px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                                <ImageIcon className="w-3 h-3 text-teal-600" /> Foto Nota
                              </span>
                              <div className="w-full h-56 bg-white border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center p-1">
                                <img
                                  src={resolveImageUrl(item.fotoNota)}
                                  alt={`Nota ${item.toko}`}
                                  className="w-full h-full object-contain"
                                  loading="lazy"
                                />
                              </div>
                            </div>
                          )}

                          {item.buktiBayar && (
                            <div className="flex flex-col items-center">
                              <span className="text-[10px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                                <FileCheck className="w-3 h-3 text-blue-600" /> Bukti Pelunasan / Transfer
                              </span>
                              <div className="w-full h-56 bg-white border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center p-1">
                                <img
                                  src={resolveImageUrl(item.buktiBayar)}
                                  alt={`Bukti Bayar ${item.toko}`}
                                  className="w-full h-full object-contain"
                                  loading="lazy"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        </div>

      </div>
    </div>
  );
}
