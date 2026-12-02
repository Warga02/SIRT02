// ==================== MODUL INFORMASI & PENGUMUMAN WARGA (js/informasi.js) ====================

let currentInformasiFotoDataUrl = '';

function getInformasiCutoffDate() {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    d.setHours(0, 0, 0, 0);
    return d;
}

function parseInformasiCreatedDate(item) {
    if (!item) return null;
    if (item.createdAt) {
        const dt = new Date(item.createdAt);
        if (!isNaN(dt.getTime())) return dt;
    }
    if (item.tanggal) {
        const str = String(item.tanggal).trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            const [y, m, d] = str.split('-').map(Number);
            const dt = new Date(y, m - 1, d);
            if (!isNaN(dt.getTime())) return dt;
        }
        const mIndo = str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
        if (mIndo) {
            const bulanMap = {
                jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2,
                apr: 3, april: 3, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6,
                agu: 7, agustus: 7, sep: 8, september: 8, okt: 9, oktober: 9,
                nov: 10, november: 10, des: 11, desember: 11
            };
            const bIdx = bulanMap[mIndo[2].toLowerCase()];
            if (bIdx !== undefined) {
                const dt = new Date(parseInt(mIndo[3], 10), bIdx, parseInt(mIndo[1], 10));
                if (!isNaN(dt.getTime())) return dt;
            }
        }
    }
    if (typeof item.id === 'number' && item.id > 1000000000000) {
        const dt = new Date(item.id);
        if (!isNaN(dt.getTime())) return dt;
    }
    return null;
}

function getInformasiExpiryDate(item) {
    const created = parseInformasiCreatedDate(item);
    if (!created) return null;
    const exp = new Date(created.getTime());
    exp.setMonth(exp.getMonth() + 1);
    return exp;
}

function isInformasiActiveForDashboard(item) {
    const created = parseInformasiCreatedDate(item);
    if (!created) return false;
    const exp = getInformasiExpiryDate(item);
    if (!exp) return false;
    const now = new Date();
    return now.getTime() <= exp.getTime();
}

function formatTanggalInformasi(dateObj) {
    if (!dateObj || isNaN(dateObj.getTime())) return '-';
    return dateObj.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function toggleInformasiForm() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('informasi')) return;
    const card = document.getElementById('informasi-form-card');
    if (card) card.classList.toggle('hidden');
}

function clearInformasiFoto() {
    currentInformasiFotoDataUrl = '';
    const fileInput = document.getElementById('informasi-foto-input');
    const previewWrap = document.getElementById('informasi-foto-preview-wrap');
    const previewImg = document.getElementById('informasi-foto-preview');
    const clearBtn = document.getElementById('informasi-foto-clear-btn');
    if (fileInput) fileInput.value = '';
    if (previewImg) previewImg.src = '';
    if (previewWrap) previewWrap.classList.add('hidden');
    if (clearBtn) clearBtn.classList.add('hidden');
}

async function handleInformasiFotoChange(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) {
        clearInformasiFoto();
        return;
    }
    if (!file.type || !file.type.startsWith('image/')) {
        if (typeof showToast === 'function') showToast('Harap pilih file gambar (JPG, PNG, WEBP, dll.).', 'error');
        clearInformasiFoto();
        return;
    }
    if (file.size > 6 * 1024 * 1024) {
        if (typeof showToast === 'function') showToast('Ukuran gambar maksimal 6 MB.', 'error');
        clearInformasiFoto();
        return;
    }

    if (typeof showToast === 'function') {
        showToast('Mengunggah foto informasi...', 'info');
    }

    const result = typeof uploadImageToSupabaseStorage === 'function'
        ? await uploadImageToSupabaseStorage(file, 'informasi')
        : { url: '', viaStorage: false };

    if (!result || !result.url) {
        if (typeof showToast === 'function') showToast('Gagal memproses gambar informasi.', 'error');
        clearInformasiFoto();
        return;
    }

    currentInformasiFotoDataUrl = result.url;

    const previewWrap = document.getElementById('informasi-foto-preview-wrap');
    const previewImg = document.getElementById('informasi-foto-preview');
    const clearBtn = document.getElementById('informasi-foto-clear-btn');
    if (previewImg) previewImg.src = currentInformasiFotoDataUrl;
    if (previewWrap) previewWrap.classList.remove('hidden');
    if (clearBtn) clearBtn.classList.remove('hidden');

    if (typeof showToast === 'function') {
        showToast(
            result.viaStorage
                ? 'Foto informasi berhasil diunggah ke Supabase Storage.'
                : 'Foto siap dilampirkan (mode lokal).'
        );
    }
}

function saveInformasi() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('informasi')) return;
    const judulEl = document.getElementById('informasi-judul');
    const isiEl = document.getElementById('informasi-isi');
    const kategoriEl = document.getElementById('informasi-kategori');

    const judul = judulEl ? judulEl.value.trim() : '';
    const isi = isiEl ? isiEl.value.trim() : '';
    const kategori = kategoriEl ? kategoriEl.value : 'Pengumuman';

    if (!judul || !isi) {
        alert('Mohon lengkapi judul dan isi informasi.');
        return;
    }

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const penulis = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : 'Pengurus RT';

    if (typeof dataInformasi !== 'undefined') {
        dataInformasi.unshift({
            id: Date.now(),
            judul,
            kategori,
            isi,
            foto: currentInformasiFotoDataUrl || '',
            penulis,
            tanggal: `${yyyy}-${mm}-${dd}`,
            createdAt: now.toISOString()
        });
    }

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Informasi Warga', `Menambahkan informasi "${judul}".`);
    }

    if (judulEl) judulEl.value = '';
    if (isiEl) isiEl.value = '';
    if (kategoriEl) kategoriEl.value = 'Pengumuman';
    clearInformasiFoto();

    renderInformasiList();
    renderDashboardInformasiList();
    toggleInformasiForm();
    if (typeof showToast === 'function') {
        showToast('Informasi baru berhasil dipublikasikan dan akan tampil di Dashboard selama 1 bulan!');
    }
}

function isInformasiAdminUser() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin');
}

function _extractInformasiUploadPath(urlOrPath) {
    if (!urlOrPath || typeof urlOrPath !== 'string') return '';
    const match = urlOrPath.match(/\/rt-uploads\/([^?#]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

async function hapusInformasi(id) {
    if (!isInformasiAdminUser()) {
        if (typeof showToast === 'function') {
            showToast('Akses ditolak: Hanya Admin yang dapat menghapus informasi.', 'error');
        }
        return;
    }
    if (typeof dataInformasi === 'undefined') return;
    const item = dataInformasi.find(info => String(info.id) === String(id));
    if (!item) return;
    if (!confirm(`Hapus informasi "${item.judul}"?`)) return;

    const targetId = item.id;
    dataInformasi = dataInformasi.filter(info => String(info.id) !== String(targetId));
    localStorage.setItem('rt_informasi', JSON.stringify(dataInformasi));

    let sbDeleted = true;
    if (typeof deleteRecordFromSupabase === 'function') {
        sbDeleted = await deleteRecordFromSupabase('informasi', targetId);
    }

    const storagePath = _extractInformasiUploadPath(item.foto);
    if (storagePath && typeof initSupabaseClient === 'function') {
        const client = initSupabaseClient();
        if (client && client.storage) {
            try {
                await client.storage.from('rt-uploads').remove([storagePath]);
            } catch (err) {
                console.warn('Gagal menghapus file lampiran informasi di Storage:', err);
            }
        }
    }

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Hapus Informasi', `Menghapus informasi "${item.judul}".`);
    }
    renderInformasiList();
    renderDashboardInformasiList();
    if (typeof showToast === 'function') {
        if (sbDeleted) {
            showToast('Informasi berhasil dihapus.');
        } else {
            showToast('Informasi dihapus lokal, namun gagal menghapus di Supabase (cek koneksi/RLS).', 'warning');
        }
    }
}


function getInformasiTimestamp(item) {
    const dt = parseInformasiCreatedDate(item);
    if (dt && !isNaN(dt.getTime())) return dt.getTime();
    if (typeof item?.id === 'number') return item.id;
    return 0;
}

function getSortedInformasiList(listData) {
    return [...(Array.isArray(listData) ? listData : [])].sort((a, b) => {
        const diff = getInformasiTimestamp(b) - getInformasiTimestamp(a);
        if (diff !== 0) return diff;
        return (Number(b?.id) || 0) - (Number(a?.id) || 0);
    });
}

function renderInformasiList() {
    const container = document.getElementById('informasi-list-container');
    if (!container) return;
    container.innerHTML = '';

    const rawList = typeof dataInformasi !== 'undefined' ? dataInformasi : [];
    const listData = getSortedInformasiList(rawList);
    const isAdmin = isInformasiAdminUser();

    if (listData.length === 0) {
        container.innerHTML = `<div class="col-span-full bg-white p-8 rounded-2xl border border-slate-100 text-center text-slate-400 text-xs">Belum ada informasi atau pengumuman warga.</div>`;
        return;
    }

    listData.forEach(item => {
        const aktif = isInformasiActiveForDashboard(item);
        const createdDt = parseInformasiCreatedDate(item);
        const expiryDt = getInformasiExpiryDate(item);
        const tglBuatStr = createdDt ? formatTanggalInformasi(createdDt) : (item.tanggal || '-');
        const tglExpStr = expiryDt ? formatTanggalInformasi(expiryDt) : '-';

        const card = document.createElement('div');
        card.className = "bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 flex flex-col justify-between";
        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex justify-between items-start gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">${item.kategori || 'Pengumuman'}</span>
                    <div class="flex items-center gap-1.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${aktif ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}">
                            ${aktif ? 'Aktif di Dashboard' : 'Berakhir (> 1 Bulan)'}
                        </span>
                        ${isAdmin ? `
                        <button type="button" onclick="hapusInformasi(${item.id})" title="Hapus Informasi (Khusus Admin)" class="w-6 h-6 inline-flex items-center justify-center rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition">
                            <i class="fa-solid fa-xmark text-xs"></i>
                        </button>` : ''}
                    </div>
                </div>
                <h4 class="font-bold text-slate-800 text-sm">${item.judul}</h4>
                <p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${item.isi}</p>
                ${item.foto ? `<div class="pt-1"><img src="${item.foto}" alt="Foto Informasi - ${item.judul}" class="w-full h-auto rounded-xl border border-slate-200 block"></div>` : ''}
            </div>

            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <span><i class="fa-solid fa-user text-slate-300 mr-1"></i>${item.penulis || 'Pengurus RT'} • Dibuat: ${tglBuatStr}</span>
                <span>Tampil s/d: <strong class="text-slate-600">${tglExpStr}</strong></span>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderDashboardInformasiList() {
    const container = document.getElementById('dashboard-informasi-container');
    const badge = document.getElementById('dashboard-informasi-badge');
    if (!container) return;
    container.innerHTML = '';

    const rawList = typeof dataInformasi !== 'undefined' ? dataInformasi : [];
    const activeList = getSortedInformasiList(rawList).filter(item => isInformasiActiveForDashboard(item));

    if (badge) {
        badge.innerText = `${activeList.length} Informasi Aktif`;
    }

    if (activeList.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-6 text-slate-400 text-xs">Tidak ada informasi aktif dalam 1 bulan terakhir.</div>`;
        return;
    }

    activeList.forEach(item => {
        const createdDt = parseInformasiCreatedDate(item);
        const expiryDt = getInformasiExpiryDate(item);
        const tglBuatStr = createdDt ? formatTanggalInformasi(createdDt) : (item.tanggal || '-');
        const tglExpStr = expiryDt ? formatTanggalInformasi(expiryDt) : '-';

        const card = document.createElement('div');
        card.className = "bg-sky-50/40 p-4 rounded-xl border border-sky-200/70 shadow-xs space-y-2 flex flex-col justify-between";
        card.innerHTML = `
            <div class="space-y-1.5">
                <div class="flex justify-between items-start gap-2">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">${item.kategori || 'Pengumuman'}</span>
                    <span class="text-[10px] text-slate-400">s/d ${tglExpStr}</span>
                </div>
                <h4 class="font-bold text-slate-800 text-xs">${item.judul}</h4>
                <p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${item.isi}</p>
                ${item.foto ? `<div class="pt-1"><img src="${item.foto}" alt="Foto Informasi - ${item.judul}" class="w-full h-auto rounded-xl border border-sky-200/70 block"></div>` : ''}
            </div>

            <div class="pt-2 border-t border-sky-100 flex items-center justify-between text-[10px] text-slate-400">
                <span><i class="fa-solid fa-user text-slate-300 mr-1"></i>${item.penulis || 'Pengurus RT'}</span>
                <span>Dibuat: ${tglBuatStr}</span>
            </div>
        `;
        container.appendChild(card);
    });
}
