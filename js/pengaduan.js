// ==================== MODUL PENGADUAN WARGA (js/pengaduan.js) ====================

function togglePengaduanForm() {
    const card = document.getElementById('pengaduan-form-card');
    if (card) card.classList.toggle('hidden');
}

function formatTanggalPengaduanISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function savePengaduan() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('pengaduan')) return;
    const pelapor = document.getElementById('pengaduan-pelapor').value.trim();
    const subjek = document.getElementById('pengaduan-subjek').value.trim();
    const isi = document.getElementById('pengaduan-isi').value.trim();

    if (!pelapor || !subjek || !isi) {
        alert("Mohon lengkapi semua isian pengaduan.");
        return;
    }

    const fotoLampiran = currentPengaduanFotoDataUrl || '';
    if (typeof dataPengaduan !== 'undefined') {
        dataPengaduan.unshift({
            id: Date.now(),
            pelapor,
            subjek,
            isi,
            foto: fotoLampiran,
            tanggapan: '',
            status: 'Baru',
            tanggal: formatTanggalPengaduanISO()
        });
    }
    const elPelapor = document.getElementById('pengaduan-pelapor');
    const elSubjek = document.getElementById('pengaduan-subjek');
    const elIsi = document.getElementById('pengaduan-isi');
    if (elPelapor) elPelapor.value = '';
    if (elSubjek) elSubjek.value = '';
    if (elIsi) elIsi.value = '';
    clearPengaduanFoto();

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Pengaduan Warga', `Laporan baru "${subjek}" dari ${pelapor}.`);
    }
    renderPengaduanList();
    renderDashboardPengaduanProses();
    togglePengaduanForm();
    if (typeof showToast === 'function') {
        showToast('Pengaduan baru berhasil dikirim!');
    }
}

function simpanTanggapanPengaduan(id) {
    const canManage = typeof canWritePage === 'function'
        ? (canWritePage('pengaduan') && currentUser && currentUser.role !== 'warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));
    if (!canManage) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya pengurus yang dapat memberi tanggapan.', 'error');
        return;
    }

    const inputEl = document.getElementById(`tanggapan-input-${id}`);
    if (!inputEl || typeof dataPengaduan === 'undefined') return;
    const p = dataPengaduan.find(item => item.id === id);
    if (!p) return;

    p.tanggapan = inputEl.value.trim();
    if (p.status === 'Baru' && p.tanggapan) {
        p.status = 'Proses';
    }

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Tanggapan Pengaduan', `Memperbarui tindak lanjut pengaduan "${p.subjek}".`);
    }
    renderPengaduanList();
    renderDashboardPengaduanProses();
    if (typeof showToast === 'function') showToast('Catatan tindak lanjut pengaduan disimpan.');
}

function updateStatusPengaduan(id, status) {
    const canManage = typeof canWritePage === 'function'
        ? (canWritePage('pengaduan') && currentUser && currentUser.role !== 'warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));
    if (!canManage) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Anda tidak memiliki izin mengubah status pengaduan.', 'error');
        return;
    }
    if (typeof dataPengaduan === 'undefined') return;
    const p = dataPengaduan.find(item => item.id === id);
    if (p) {
        p.status = status;
        if (typeof saveState === 'function') saveState();
        if (typeof logUserActivity === 'function') {
            logUserActivity('Status Pengaduan', `Status laporan "${p.subjek}" diubah menjadi ${status}.`);
        }
        renderPengaduanList();
        renderDashboardPengaduanProses();
        if (typeof showToast === 'function') {
            showToast(`Status pengaduan diubah menjadi: ${status}`);
        }
    }
}

function renderDashboardPengaduanProses() {
    const container = document.getElementById('dashboard-pengaduan-proses-container');
    if (!container) return;
    container.innerHTML = '';

    const listData = typeof dataPengaduan !== 'undefined' ? dataPengaduan : [];
    const listProses = listData.filter(p => p.status === 'Proses');

    if (listProses.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-6 text-slate-400 text-xs">Tidak ada laporan pengaduan warga yang sedang dalam proses.</div>`;
        return;
    }

    const canManagePengaduan = typeof canWritePage === 'function'
        ? (canWritePage('pengaduan') && currentUser && currentUser.role !== 'warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));

    listProses.forEach(p => {
        const card = document.createElement('div');
        card.className = "bg-amber-50/40 p-4 rounded-xl border border-amber-200/60 shadow-xs space-y-2 flex flex-col justify-between";
        card.innerHTML = `
            <div class="space-y-1.5">
                <div class="flex justify-between items-start">
                    <span class="text-xs text-slate-500 font-medium"><i class="fa-solid fa-user text-slate-400 mr-1"></i>${p.pelapor}</span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">${p.status}</span>
                </div>
                <h4 class="font-bold text-slate-800 text-xs">${p.subjek}</h4>
                <p class="text-xs text-slate-600 leading-relaxed">${p.isi}</p>
                ${p.foto ? `<div class="pt-1"><img src="${p.foto}" alt="Foto Pengaduan - ${p.subjek}" class="w-full h-auto rounded-xl border border-amber-200/70 block"></div>` : ''}
                ${p.tanggapan ? `<p class="text-[11px] text-sky-800 bg-sky-50 border border-sky-100 rounded-lg px-2.5 py-1.5"><strong>Tindak Lanjut:</strong> ${p.tanggapan}</p>` : ''}
            </div>

            <div class="pt-2 border-t border-amber-100 flex items-center justify-between text-xs">
                <span class="text-[10px] text-slate-400">${p.tanggal}</span>
                ${canManagePengaduan ? `
                <button onclick="updateStatusPengaduan(${p.id}, 'Selesai')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition">Tandai Selesai</button>
                ` : '<span class="text-[10px] text-slate-400">Sedang Ditinjau</span>'}
            </div>
        `;
        container.appendChild(card);
    });
}


let currentPengaduanFotoDataUrl = '';

function clearPengaduanFoto() {
    currentPengaduanFotoDataUrl = '';
    const fileInput = document.getElementById('pengaduan-foto-input');
    const previewWrap = document.getElementById('pengaduan-foto-preview-wrap');
    const previewImg = document.getElementById('pengaduan-foto-preview');
    const clearBtn = document.getElementById('pengaduan-foto-clear-btn');
    if (fileInput) fileInput.value = '';
    if (previewImg) previewImg.src = '';
    if (previewWrap) previewWrap.classList.add('hidden');
    if (clearBtn) clearBtn.classList.add('hidden');
}

async function handlePengaduanFotoChange(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) {
        clearPengaduanFoto();
        return;
    }
    if (!file.type || !file.type.startsWith('image/')) {
        if (typeof showToast === 'function') showToast('Harap pilih file gambar (JPG, PNG, WEBP, dll.).', 'error');
        clearPengaduanFoto();
        return;
    }
    if (file.size > 6 * 1024 * 1024) {
        if (typeof showToast === 'function') showToast('Ukuran gambar maksimal 6 MB.', 'error');
        clearPengaduanFoto();
        return;
    }

    if (typeof showToast === 'function') {
        showToast('Mengunggah foto pengaduan...', 'info');
    }

    const result = typeof uploadImageToSupabaseStorage === 'function'
        ? await uploadImageToSupabaseStorage(file, 'pengaduan')
        : { url: '', viaStorage: false };

    if (!result || !result.url) {
        if (typeof showToast === 'function') showToast('Gagal memproses gambar pengaduan.', 'error');
        clearPengaduanFoto();
        return;
    }

    currentPengaduanFotoDataUrl = result.url;

    const previewWrap = document.getElementById('pengaduan-foto-preview-wrap');
    const previewImg = document.getElementById('pengaduan-foto-preview');
    const clearBtn = document.getElementById('pengaduan-foto-clear-btn');
    if (previewImg) previewImg.src = currentPengaduanFotoDataUrl;
    if (previewWrap) previewWrap.classList.remove('hidden');
    if (clearBtn) clearBtn.classList.remove('hidden');

    if (typeof showToast === 'function') {
        showToast(
            result.viaStorage
                ? 'Foto pengaduan berhasil diunggah ke Supabase Storage.'
                : 'Foto siap dilampirkan (mode lokal).'
        );
    }
}


function isPengaduanAdminUser() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin');
}

function _extractRtUploadPath(urlOrPath) {
    if (!urlOrPath || typeof urlOrPath !== 'string') return '';
    const match = urlOrPath.match(/\/rt-uploads\/([^?#]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

async function hapusPengaduan(id) {
    if (!isPengaduanAdminUser()) {
        if (typeof showToast === 'function') {
            showToast('Akses ditolak: Hanya Admin yang dapat menghapus pengaduan.', 'error');
        }
        return;
    }
    if (typeof dataPengaduan === 'undefined') return;
    const item = dataPengaduan.find(p => String(p.id) === String(id));
    if (!item) return;
    if (!confirm(`Hapus pengaduan "${item.subjek}" dari ${item.pelapor}?`)) return;

    const targetId = item.id;
    dataPengaduan = dataPengaduan.filter(p => String(p.id) !== String(targetId));
    localStorage.setItem('rt_pengaduan', JSON.stringify(dataPengaduan));

    let sbDeleted = true;
    if (typeof deleteRecordFromSupabase === 'function') {
        sbDeleted = await deleteRecordFromSupabase('pengaduan', targetId);
    }

    const storagePath = _extractRtUploadPath(item.foto);
    if (storagePath && typeof initSupabaseClient === 'function') {
        const client = initSupabaseClient();
        if (client && client.storage) {
            try {
                await client.storage.from('rt-uploads').remove([storagePath]);
            } catch (err) {
                console.warn('Gagal menghapus file lampiran pengaduan di Storage:', err);
            }
        }
    }

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Hapus Pengaduan', `Menghapus laporan "${item.subjek}" dari ${item.pelapor}.`);
    }
    renderPengaduanList();
    if (typeof renderDashboardPengaduanProses === 'function') {
        renderDashboardPengaduanProses();
    }
    if (typeof showToast === 'function') {
        if (sbDeleted) {
            showToast('Pengaduan berhasil dihapus.');
        } else {
            showToast('Pengaduan dihapus lokal, namun gagal menghapus di Supabase (cek koneksi/RLS).', 'warning');
        }
    }
}
